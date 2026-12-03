#!/usr/bin/env python3
"""Mirror a small, explicitly licensed OpenFootball JSON subset.

Uses only the Python standard library. Daily scheduled runs happen in GitHub
Actions, so the user's PC is not part of the ingestion path.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import tempfile
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

UPSTREAM_OWNER = "openfootball"
UPSTREAM_REPO = "football.json"
UPSTREAM_REF = "master"
LICENSE_ID = "CC0-1.0"
LICENSE_URL = "https://github.com/openfootball/football.json/blob/master/LICENSE.md"
USER_AGENT = "garrinchaps-openfootball-mirror/1.0"
MAX_FILES_PER_SEASON = 30
MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_TOTAL_BYTES = 50 * 1024 * 1024
FILE_RE = re.compile(r"^[a-z]{2,3}\\.\\d+\\.json$")

# Explicit allowlist checked against the upstream repository on 2026-12-03.
# Update this list deliberately when a new season directory is available.
SEASON_FILES = {
    "2026-27": (
        "de.1.json",
        "en.1.json",
        "en.2.json",
        "es.1.json",
        "fr.1.json",
        "it.1.json",
        "nl.1.json",
        "pt.1.json",
    ),
    "2026": ("br.1.json",),
}


class MirrorError(RuntimeError):
    """Raised when upstream content fails validation or safety limits."""


def current_seasons(today: date | None = None) -> tuple[str, str]:
    today = today or datetime.now(timezone.utc).date()
    season_start = today.year if today.month >= 7 else today.year - 1
    next_year = str(season_start + 1)[-2:]
    return (f"{season_start}-{next_year}", str(today.year))


SEASONS = current_seasons()


def _read_url(url: str, *, limit: int) -> bytes:
    request = Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json, text/plain",
        },
    )
    try:
        with urlopen(request, timeout=30) as response:
            payload = response.read(limit + 1)
    except HTTPError as exc:
        raise MirrorError(f"Upstream respondeu HTTP {exc.code}.") from exc
    except (URLError, TimeoutError) as exc:
        raise MirrorError(f"Falha de rede ao buscar upstream ({type(exc).__name__}).") from exc
    if len(payload) > limit:
        raise MirrorError(f"Resposta excede o limite seguro de {limit} bytes.")
    return payload


def safe_destination(root: Path, season: str, filename: str) -> Path:
    if season not in SEASONS or season not in SEASON_FILES:
        raise MirrorError(f"Temporada não permitida ou ainda não configurada: {season}")
    if not FILE_RE.fullmatch(filename) or filename not in SEASON_FILES[season]:
        raise MirrorError(f"Nome de arquivo não permitido: {filename}")
    return root / "public-data" / "openfootball" / season / filename


def validate_dataset(payload: object, source_path: str) -> dict:
    if not isinstance(payload, dict):
        raise MirrorError(f"{source_path}: JSON raiz precisa ser objeto.")
    name = payload.get("name")
    matches = payload.get("matches")
    if not isinstance(name, str) or not name.strip():
        raise MirrorError(f"{source_path}: nome da competição ausente.")
    if not isinstance(matches, list):
        raise MirrorError(f"{source_path}: campo matches precisa ser lista.")

    scored = 0
    for index, match in enumerate(matches):
        if not isinstance(match, dict):
            raise MirrorError(f"{source_path}: partida {index} não é objeto.")
        raw_date = match.get("date")
        if not isinstance(raw_date, str):
            raise MirrorError(f"{source_path}: partida {index} sem data textual.")
        try:
            date.fromisoformat(raw_date[:10])
        except ValueError as exc:
            raise MirrorError(f"{source_path}: data inválida na partida {index}.") from exc
        for field in ("team1", "team2"):
            if not isinstance(match.get(field), str) or not match[field].strip():
                raise MirrorError(f"{source_path}: partida {index} sem {field}.")

        score = match.get("score")
        if score is None:
            continue
        if isinstance(score, list):
            _validate_score_pair(score, source_path, index)
            scored += 1
        elif isinstance(score, dict):
            for key in ("ht", "ft", "aet", "pen"):
                pair = score.get(key)
                if pair is not None:
                    _validate_score_pair(pair, source_path, index)
                    if key == "ft":
                        scored += 1
        else:
            raise MirrorError(f"{source_path}: formato de placar inesperado na partida {index}.")

    return {
        "competition_name": name,
        "matches": len(matches),
        "matches_with_full_time_score": scored,
    }


def _validate_score_pair(pair: object, source_path: str, index: int) -> None:
    if not isinstance(pair, list) or len(pair) != 2:
        raise MirrorError(f"{source_path}: placar inválido na partida {index}.")
    for value in pair:
        if isinstance(value, bool) or not isinstance(value, int) or value < 0:
            raise MirrorError(f"{source_path}: valor de placar inválido na partida {index}.")


def _list_upstream_files(season: str) -> list[dict]:
    names = SEASON_FILES.get(season)
    if season not in SEASONS or not names:
        raise MirrorError(f"Temporada upstream ainda não configurada: {season}")
    if len(names) > MAX_FILES_PER_SEASON:
        raise MirrorError(f"Quantidade de arquivos excede o limite em {season}.")

    files = []
    for filename in names:
        if not FILE_RE.fullmatch(filename):
            raise MirrorError(f"Nome inválido na allowlist: {filename}")
        path = f"{season}/{filename}"
        files.append({
            "name": filename,
            "path": path,
            "download_url": (
                f"https://raw.githubusercontent.com/{UPSTREAM_OWNER}/{UPSTREAM_REPO}"
                f"/{UPSTREAM_REF}/{path}"
            ),
            "upstream_url": (
                f"https://github.com/{UPSTREAM_OWNER}/{UPSTREAM_REPO}/blob/{UPSTREAM_REF}/{path}"
            ),
        })
    return files


def _write_atomic(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        temporary = Path(handle.name)
        handle.write(data)
        handle.flush()
    temporary.replace(path)


def sync(root: Path, *, check_only: bool = False) -> dict:
    manifest_files = []
    total_bytes = 0
    for season in SEASONS:
        for upstream_item in _list_upstream_files(season):
            filename = upstream_item["name"]
            relative = upstream_item["path"]
            destination = safe_destination(root, season, filename)
            payload = _read_url(upstream_item["download_url"], limit=MAX_FILE_BYTES)

            total_bytes += len(payload)
            if total_bytes > MAX_TOTAL_BYTES:
                raise MirrorError("Tamanho total ultrapassa o limite seguro de 50 MB.")

            try:
                parsed = json.loads(payload)
            except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                raise MirrorError(f"JSON inválido em {relative}.") from exc

            metrics = validate_dataset(parsed, relative)
            digest = hashlib.sha256(payload).hexdigest()

            if not check_only:
                current_hash = (
                    hashlib.sha256(destination.read_bytes()).hexdigest()
                    if destination.exists()
                    else None
                )
                if current_hash != digest:
                    _write_atomic(destination, payload)

            manifest_files.append({
                "path": relative,
                "competition_name": metrics["competition_name"],
                "matches": metrics["matches"],
                "matches_with_full_time_score": metrics["matches_with_full_time_score"],
                "bytes": len(payload),
                "sha256": digest,
                "upstream_url": upstream_item["upstream_url"],
                "download_url": upstream_item["download_url"],
            })

    manifest = {
        "manifest_version": 1,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "source": f"{UPSTREAM_OWNER}/{UPSTREAM_REPO}",
        "source_ref": UPSTREAM_REF,
        "source_seasons": list(SEASONS),
        "license": LICENSE_ID,
        "license_url": LICENSE_URL,
        "scope_note": (
            "Fixtures e resultados. Não contém eventos, xG, escalações, estatísticas avançadas "
            "ou dados ao vivo."
        ),
        "total_matches": sum(item["matches"] for item in manifest_files),
        "files": manifest_files,
    }

    if not check_only:
        encoded = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\\n").encode("utf-8")
        _write_atomic(root / "public-data" / "openfootball" / "manifest.json", encoded)

    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--check-only", action="store_true", help="Baixa e valida, mas não grava arquivos.")
    args = parser.parse_args()

    try:
        result = sync(args.root.resolve(), check_only=args.check_only)
    except MirrorError as exc:
        print(f"ERRO: {exc}", file=sys.stderr)
        return 1

    print(
        f"OpenFootball: {len(result['files'])} arquivos, "
        f"{result['total_matches']} partidas, licença {result['license']}."
    )
    if args.check_only:
        print("Modo de validação: nenhum arquivo foi alterado.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
