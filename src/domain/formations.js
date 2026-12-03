export const FORMATIONS = {
  "4-3-3": [
    ["GK","GOL",6,50],["LB","LE",24,12],["LCB","ZAG",24,38],["RCB","ZAG",24,62],["RB","LD",24,88],
    ["DM","VOL",43,50],["LCM","MC",52,32],["RCM","MC",52,68],["LW","PE",76,18],["CF","ATA",84,50],["RW","PD",76,82]
  ],
  "4-2-3-1": [
    ["GK","GOL",6,50],["LB","LE",23,12],["LCB","ZAG",23,38],["RCB","ZAG",23,62],["RB","LD",23,88],
    ["LDM","VOL",42,40],["RDM","VOL",42,60],["LW","PE",67,18],["AM","MEI",68,50],["RW","PD",67,82],["ST","ATA",85,50]
  ],
  "3-5-2": [
    ["GK","GOL",6,50],["LCB","ZAG",23,25],["CB","ZAG",23,50],["RCB","ZAG",23,75],
    ["LWB","ALA",43,9],["LDM","VOL",43,38],["CM","MC",54,50],["RDM","VOL",43,62],["RWB","ALA",43,91],
    ["LST","ATA",83,40],["RST","ATA",83,60]
  ],
  "4-4-2": [
    ["GK","GOL",6,50],["LB","LE",23,12],["LCB","ZAG",23,38],["RCB","ZAG",23,62],["RB","LD",23,88],
    ["LM","PE",49,12],["LCM","MC",49,38],["RCM","MC",49,62],["RM","PD",49,88],
    ["LST","ATA",82,40],["RST","ATA",82,60]
  ],
  "4-1-4-1": [
    ["GK","GOL",6,50],["LB","LE",23,12],["LCB","ZAG",23,38],["RCB","ZAG",23,62],["RB","LD",23,88],
    ["DM","VOL",42,50],["LM","PE",61,12],["LCM","MC",61,38],["RCM","MC",61,62],["RM","PD",61,88],["ST","ATA",85,50]
  ]
};

export const FORMATION_NAMES = Object.keys(FORMATIONS);

export function createPlayers(formationName, team = "home") {
  const template = FORMATIONS[formationName];
  if (!template) throw new Error(`Formação desconhecida: ${formationName}`);
  return template.map(([id, role, x, y], index) => ({
    id: `${team}-${id}-${index}`,
    role,
    label: role,
    x,
    y
  }));
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function movePlayer(players, index, x, y) {
  if (!Array.isArray(players) || !players[index]) {
    throw new RangeError("Jogador não encontrado.");
  }
  return players.map((player, i) =>
    i === index
      ? { ...player, x: clamp(Number(x), 2, 98), y: clamp(Number(y), 3, 97) }
      : player
  );
}

export function getFormationMetrics(players) {
  const safePlayers = Array.isArray(players) ? players : [];
  const outfield = safePlayers.filter((player) => player.role !== "GOL");
  const xs = outfield.map((player) => Number(player.x));
  const ys = outfield.map((player) => Number(player.y));
  const min = (values) => values.length ? Math.min(...values) : 0;
  const max = (values) => values.length ? Math.max(...values) : 0;

  const sectors = {
    defesa: outfield.filter((player) => player.x < 34).length,
    meio: outfield.filter((player) => player.x >= 34 && player.x < 68).length,
    ataque: outfield.filter((player) => player.x >= 68).length
  };

  const ordered = [...outfield].sort((a, b) => a.x - b.x);
  const lines = [];
  for (const player of ordered) {
    const current = lines[lines.length - 1];
    if (!current || player.x - current.center > 11) {
      lines.push({ center: player.x, players: [player] });
    } else {
      current.players.push(player);
      current.center = current.players.reduce((sum, item) => sum + item.x, 0) / current.players.length;
    }
  }

  const nearestDistances = outfield.map((player, index) => {
    let nearest = Infinity;
    outfield.forEach((other, otherIndex) => {
      if (index === otherIndex) return;
      const dx = player.x - other.x;
      const dy = player.y - other.y;
      nearest = Math.min(nearest, Math.hypot(dx, dy));
    });
    return Number.isFinite(nearest) ? nearest : 0;
  });

  return {
    total: safePlayers.length,
    goalkeepers: safePlayers.filter((player) => player.role === "GOL").length,
    outfield: outfield.length,
    sectors,
    width: Math.round(max(ys) - min(ys)),
    length: Math.round(max(xs) - min(xs)),
    lineCount: lines.length,
    lineSizes: lines.map((line) => line.players.length),
    averageNearestDistance: nearestDistances.length
      ? Math.round(nearestDistances.reduce((sum, value) => sum + value, 0) / nearestDistances.length)
      : 0
  };
}

export function analyzeFormation(players, formationName = "Formação personalizada") {
  const metrics = getFormationMetrics(players);
  const observations = [];
  const recommendations = [];

  if (metrics.total !== 11) {
    observations.push(`A estrutura tem ${metrics.total} jogadores; uma equipe completa normalmente utiliza 11.`);
  }
  if (metrics.goalkeepers !== 1) {
    observations.push(`Foram identificados ${metrics.goalkeepers} goleiros. Confira a composição.`);
  }
  if (metrics.width > 78) {
    observations.push("A equipe ocupa uma largura muito grande no desenho atual.");
    recommendations.push("Verifique se os jogadores dos corredores têm cobertura próxima para evitar isolamento.");
  } else if (metrics.width < 38) {
    observations.push("A equipe está concentrada em uma faixa estreita do campo.");
    recommendations.push("Considere ampliar a ocupação dos corredores para oferecer linhas de passe externas.");
  } else {
    observations.push("A largura está distribuída de maneira intermediária no desenho.");
  }

  if (metrics.length > 66) {
    observations.push("A distância entre o jogador de linha mais recuado e o mais avançado é elevada.");
    recommendations.push("Aproxime os setores ou confirme se a equipe pretende pressionar com profundidade.");
  } else if (metrics.length < 38) {
    observations.push("As linhas estão próximas no eixo longitudinal.");
    recommendations.push("Avalie se existe profundidade suficiente para progredir e ameaçar a última linha.");
  } else {
    observations.push("A profundidade está distribuída em uma faixa intermediária.");
  }

  if (metrics.sectors.meio <= 3) {
    observations.push("Há no máximo três jogadores posicionados na faixa central definida pelo modelo.");
    recommendations.push("Confira a proteção da zona central e as opções de passe por dentro.");
  }
  if (metrics.lineCount >= 5) {
    observations.push("O desenho forma muitas linhas longitudinais distintas.");
    recommendations.push("Verifique as distâncias entre linhas para evitar jogadores desconectados.");
  } else if (metrics.lineCount <= 2) {
    observations.push("O desenho concentra os jogadores de linha em poucas alturas.");
    recommendations.push("Considere distribuir melhor as alturas para criar opções de passe em diferentes profundidades.");
  }

  return {
    formationName,
    metrics,
    observations,
    recommendations,
    scope: "Leitura geométrica do posicionamento. Não representa análise de desempenho real nem previsão de resultado."
  };
}

export function compareFormations(homePlayers, awayPlayers) {
  const home = getFormationMetrics(homePlayers);
  const away = getFormationMetrics(awayPlayers);
  const insights = [];

  if (home.sectors.meio > away.sectors.meio) {
    insights.push("No desenho atual, sua equipe tem mais jogadores na faixa central.");
  } else if (away.sectors.meio > home.sectors.meio) {
    insights.push("No desenho atual, o adversário tem mais jogadores na faixa central.");
  } else {
    insights.push("As equipes têm a mesma quantidade de jogadores na faixa central.");
  }

  if (home.width > away.width + 14) {
    insights.push("Sua equipe ocupa maior largura no campo.");
  } else if (away.width > home.width + 14) {
    insights.push("O adversário ocupa maior largura no campo.");
  } else {
    insights.push("A largura das equipes é semelhante.");
  }

  if (home.length > away.length + 14) {
    insights.push("Sua equipe apresenta maior profundidade entre os jogadores de linha.");
  } else if (away.length > home.length + 14) {
    insights.push("O adversário apresenta maior profundidade entre os jogadores de linha.");
  } else {
    insights.push("A profundidade das equipes é semelhante.");
  }

  return {
    home,
    away,
    insights,
    scope: "Comparação da ocupação espacial desenhada. Não identifica automaticamente funções, movimentações ou comportamentos observados em partidas."
  };
}
