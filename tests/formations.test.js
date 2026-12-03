import test from "node:test";
import assert from "node:assert/strict";
import {
  FORMATIONS,
  FORMATION_NAMES,
  createPlayers,
  movePlayer,
  getFormationMetrics,
  analyzeFormation,
  compareFormations
} from "../src/domain/formations.js";

test("todas as formações predefinidas possuem onze jogadores", () => {
  assert.ok(FORMATION_NAMES.length >= 5);
  for (const name of FORMATION_NAMES) {
    assert.equal(FORMATIONS[name].length, 11, name);
    assert.equal(createPlayers(name).length, 11, name);
  }
});

test("as métricas contam jogadores, não apenas tipos de posição", () => {
  const players = createPlayers("4-3-3");
  const metrics = getFormationMetrics(players);
  assert.equal(metrics.total, 11);
  assert.equal(metrics.goalkeepers, 1);
  assert.equal(metrics.outfield, 10);
  assert.equal(metrics.sectors.defesa + metrics.sectors.meio + metrics.sectors.ataque, 10);
});

test("movimentar um jogador não altera o array original e respeita os limites", () => {
  const players = createPlayers("4-3-3");
  const moved = movePlayer(players, 0, 150, -10);
  assert.notEqual(moved, players);
  assert.equal(players[0].x, 6);
  assert.equal(moved[0].x, 98);
  assert.equal(moved[0].y, 3);
});

test("movimentar jogador inexistente falha de forma explícita", () => {
  assert.throws(() => movePlayer([], 0, 20, 20), RangeError);
});

test("análise estrutural declara seu escopo e retorna observações", () => {
  const result = analyzeFormation(createPlayers("4-3-3"), "4-3-3");
  assert.equal(result.formationName, "4-3-3");
  assert.ok(result.observations.length > 0);
  assert.match(result.scope, /Não representa análise de desempenho real/);
});

test("comparação retorna métricas de ambas as equipes", () => {
  const result = compareFormations(createPlayers("4-3-3", "home"), createPlayers("3-5-2", "away"));
  assert.equal(result.home.total, 11);
  assert.equal(result.away.total, 11);
  assert.ok(result.insights.length >= 3);
});
