import {
  FORMATION_NAMES,
  createPlayers,
  movePlayer,
  analyzeFormation,
  compareFormations
} from "./domain/formations.js";

const STORAGE_KEY = "formationlab:v1";
const state = {
  homeFormation: "4-3-3",
  awayFormation: "3-5-2",
  homeName: "Sua equipe",
  awayName: "Adversário",
  homePlayers: createPlayers("4-3-3", "home"),
  awayPlayers: createPlayers("3-5-2", "away"),
  selected: null,
  dragging: null
};

const elements = {
  homeName: document.querySelector("#home-name"),
  awayName: document.querySelector("#away-name"),
  homeFormation: document.querySelector("#home-formation"),
  awayFormation: document.querySelector("#away-formation"),
  homeNameLabel: document.querySelector("#home-name-label"),
  awayNameLabel: document.querySelector("#away-name-label"),
  homeAnalysisTitle: document.querySelector("#home-analysis-title"),
  awayAnalysisTitle: document.querySelector("#away-analysis-title"),
  homeMetrics: document.querySelector("#home-metrics"),
  awayMetrics: document.querySelector("#away-metrics"),
  homeObservations: document.querySelector("#home-observations"),
  awayObservations: document.querySelector("#away-observations"),
  homeRecommendations: document.querySelector("#home-recommendations"),
  awayRecommendations: document.querySelector("#away-recommendations"),
  comparison: document.querySelector("#comparison-insights"),
  playersLayer: document.querySelector("#players-layer"),
  pitch: document.querySelector("#pitch"),
  selectedPlayer: document.querySelector("#selected-player"),
  reset: document.querySelector("#reset-button"),
  install: document.querySelector("#install-button"),
  connection: document.querySelector("#connection-status")
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function saveState() {
  const snapshot = {
    homeFormation: state.homeFormation,
    awayFormation: state.awayFormation,
    homeName: state.homeName,
    awayName: state.awayName,
    homePlayers: state.homePlayers,
    awayPlayers: state.awayPlayers
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    elements.connection.innerHTML = "<i></i> Salvamento indisponível";
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.homeFormation && FORMATION_NAMES.includes(saved.homeFormation)) {
      state.homeFormation = saved.homeFormation;
    }
    if (saved.awayFormation && FORMATION_NAMES.includes(saved.awayFormation)) {
      state.awayFormation = saved.awayFormation;
    }
    if (typeof saved.homeName === "string") state.homeName = saved.homeName.slice(0, 28);
    if (typeof saved.awayName === "string") state.awayName = saved.awayName.slice(0, 28);
    if (Array.isArray(saved.homePlayers) && saved.homePlayers.length === 11) state.homePlayers = saved.homePlayers;
    else state.homePlayers = createPlayers(state.homeFormation, "home");
    if (Array.isArray(saved.awayPlayers) && saved.awayPlayers.length === 11) state.awayPlayers = saved.awayPlayers;
    else state.awayPlayers = createPlayers(state.awayFormation, "away");
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function createFormationOptions(select) {
  select.innerHTML = FORMATION_NAMES.map((name) =>
    '<option value="' + escapeHtml(name) + '">' + escapeHtml(name) + "</option>"
  ).join("");
}

function metricCard(value, label, suffix = "") {
  return '<div class="metric-card"><strong>' + escapeHtml(value) + escapeHtml(suffix) +
    '</strong><span>' + escapeHtml(label) + "</span></div>";
}

function renderMetrics(target, metrics) {
  target.innerHTML = [
    metricCard(metrics.total, "jogadores"),
    metricCard(metrics.width, "largura", "%"),
    metricCard(metrics.length, "profundidade", "%"),
    metricCard(metrics.sectors.meio, "na faixa central")
  ].join("");
}

function renderList(target, items, emptyText) {
  const content = items.length ? items : [emptyText];
  target.innerHTML = content.map((item) => "<li>" + escapeHtml(item) + "</li>").join("");
}

function renderPitch() {
  const renderTeam = (players, team) => players.map((player, index) => {
    const mirrored = team === "away";
    const x = mirrored ? 930 - player.x * 4 : 70 + player.x * 4;
    const y = 50 + player.y * 5;
    const selected = state.selected && state.selected.team === team && state.selected.index === index;
    const teamName = team === "home" ? state.homeName : state.awayName;
    const markerClass = team === "home" ? "player home-player" : "player away-player";
    return '<g class="' + markerClass + (selected ? " selected" : "") +
      '" data-team="' + team + '" data-index="' + index + '" transform="translate(' + x + " " + y +
      ')" tabindex="0" role="button" aria-label="' + escapeHtml(player.role + " da " + teamName) + '">' +
      '<circle class="player-halo" r="22"></circle><circle class="player-core" r="16"></circle>' +
      '<text class="player-label" text-anchor="middle" dominant-baseline="central">' + escapeHtml(player.label) + "</text></g>";
  }).join("");

  elements.playersLayer.innerHTML =
    renderTeam(state.homePlayers, "home") + renderTeam(state.awayPlayers, "away");
  updateSelectedPlayerLabel();
}

function updateSelectedPlayerLabel() {
  if (!state.selected) {
    elements.selectedPlayer.textContent = "Nenhum jogador selecionado";
    return;
  }
  const players = state.selected.team === "home" ? state.homePlayers : state.awayPlayers;
  const player = players[state.selected.index];
  const teamName = state.selected.team === "home" ? state.homeName : state.awayName;
  elements.selectedPlayer.textContent = player
    ? player.role + " · " + teamName + " · " + Math.round(player.x) + "% / " + Math.round(player.y) + "%"
    : "Nenhum jogador selecionado";
}

function renderAnalysis() {
  const home = analyzeFormation(state.homePlayers, state.homeFormation);
  const away = analyzeFormation(state.awayPlayers, state.awayFormation);
  renderMetrics(elements.homeMetrics, home.metrics);
  renderMetrics(elements.awayMetrics, away.metrics);
  renderList(elements.homeObservations, home.observations, "Sem observações adicionais.");
  renderList(elements.awayObservations, away.observations, "Sem observações adicionais.");
  renderList(elements.homeRecommendations, home.recommendations, "Nenhum alerta estrutural identificado.");
  renderList(elements.awayRecommendations, away.recommendations, "Nenhum alerta estrutural identificado.");

  const comparison = compareFormations(state.homePlayers, state.awayPlayers);
  renderList(elements.comparison, comparison.insights, "Não há dados suficientes para comparar.");
}

function render() {
  elements.homeName.value = state.homeName;
  elements.awayName.value = state.awayName;
  elements.homeFormation.value = state.homeFormation;
  elements.awayFormation.value = state.awayFormation;
  elements.homeNameLabel.textContent = state.homeName || "Sua equipe";
  elements.awayNameLabel.textContent = state.awayName || "Adversário";
  elements.homeAnalysisTitle.textContent = state.homeName || "Sua equipe";
  elements.awayAnalysisTitle.textContent = state.awayName || "Adversário";
  renderPitch();
  renderAnalysis();
}

function updateTeamFromPointer(team, index, event) {
  const point = elements.pitch.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const transformed = point.matrixTransform(elements.pitch.getScreenCTM().inverse());
  const x = team === "home" ? (transformed.x - 70) / 4 : (930 - transformed.x) / 4;
  const y = (transformed.y - 50) / 5;
  if (team === "home") state.homePlayers = movePlayer(state.homePlayers, index, x, y);
  else state.awayPlayers = movePlayer(state.awayPlayers, index, x, y);
  renderPitch();
  renderAnalysis();
}

function selectPlayer(team, index) {
  state.selected = { team, index };
  renderPitch();
}

elements.homeFormation.addEventListener("change", () => {
  state.homeFormation = elements.homeFormation.value;
  state.homePlayers = createPlayers(state.homeFormation, "home");
  state.selected = null;
  saveState();
  render();
});

elements.awayFormation.addEventListener("change", () => {
  state.awayFormation = elements.awayFormation.value;
  state.awayPlayers = createPlayers(state.awayFormation, "away");
  state.selected = null;
  saveState();
  render();
});

elements.homeName.addEventListener("change", () => {
  state.homeName = elements.homeName.value.trim() || "Sua equipe";
  saveState();
  render();
});

elements.awayName.addEventListener("change", () => {
  state.awayName = elements.awayName.value.trim() || "Adversário";
  saveState();
  render();
});

elements.reset.addEventListener("click", () => {
  state.homePlayers = createPlayers(state.homeFormation, "home");
  state.awayPlayers = createPlayers(state.awayFormation, "away");
  state.selected = null;
  saveState();
  render();
});

elements.pitch.addEventListener("pointerdown", (event) => {
  const marker = event.target.closest(".player");
  if (!marker) {
    state.selected = null;
    renderPitch();
    return;
  }
  const team = marker.dataset.team;
  const index = Number(marker.dataset.index);
  selectPlayer(team, index);
  state.dragging = { team, index, pointerId: event.pointerId };
  elements.pitch.setPointerCapture(event.pointerId);
});

elements.pitch.addEventListener("pointermove", (event) => {
  if (!state.dragging || state.dragging.pointerId !== event.pointerId) return;
  updateTeamFromPointer(state.dragging.team, state.dragging.index, event);
});

function stopDragging(event) {
  if (!state.dragging || state.dragging.pointerId !== event.pointerId) return;
  state.dragging = null;
  saveState();
}
elements.pitch.addEventListener("pointerup", stopDragging);
elements.pitch.addEventListener("pointercancel", stopDragging);

elements.pitch.addEventListener("keydown", (event) => {
  const marker = event.target.closest(".player");
  if (!marker || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const team = marker.dataset.team;
  const index = Number(marker.dataset.index);
  const players = team === "home" ? state.homePlayers : state.awayPlayers;
  const current = players[index];
  const delta = event.shiftKey ? 5 : 1;
  const dx = event.key === "ArrowRight" ? delta : event.key === "ArrowLeft" ? -delta : 0;
  const dy = event.key === "ArrowDown" ? delta : event.key === "ArrowUp" ? -delta : 0;
  if (team === "home") state.homePlayers = movePlayer(players, index, current.x + dx, current.y + dy);
  else state.awayPlayers = movePlayer(players, index, current.x + dx, current.y + dy);
  state.selected = { team, index };
  saveState();
  render();
  const updatedMarker = elements.playersLayer.querySelector('[data-team="' + team + '"][data-index="' + index + '"]');
  if (updatedMarker) updatedMarker.focus();
});

let installPrompt = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  elements.install.hidden = false;
});
elements.install.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  elements.install.hidden = true;
});

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("./sw.js");
    elements.connection.innerHTML = "<i></i> Pronto para usar";
  } catch {
    elements.connection.innerHTML = "<i></i> Modo navegador";
  }
}

createFormationOptions(elements.homeFormation);
createFormationOptions(elements.awayFormation);
loadState();
render();
registerServiceWorker();
