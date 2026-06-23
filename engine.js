/**
 * Турнірний рушій для повторюваної дилеми в'язня.
 *
 * Матриця очок:
 *         C     D
 *   C   (3,3) (0,5)
 *   D   (5,0) (1,1)
 */

const SCORE_MATRIX = {
  'C': { 'C': [3, 3], 'D': [0, 5] },
  'D': { 'C': [5, 0], 'D': [1, 1] },
};

/**
 * Гра однієї пари стратегій на задану кількість раундів.
 * Повертає масив ходів + очки за кожен раунд.
 */
function playMatch(strategyA, strategyB, rounds) {
  const historyA = [];
  const historyB = [];
  const roundsData = [];

  for (let r = 0; r < rounds; r++) {
    const moveA = strategyA(historyA, historyB);
    const moveB = strategyB(historyB, historyA);
    const scores = SCORE_MATRIX[moveA][moveB];

    roundsData.push({
      round: r + 1,
      moveA,
      moveB,
      scoreA: scores[0],
      scoreB: scores[1],
    });

    historyA.push(moveA);
    historyB.push(moveB);
  }

  const totalA = roundsData.reduce((s, rd) => s + rd.scoreA, 0);
  const totalB = roundsData.reduce((s, rd) => s + rd.scoreB, 0);

  return {
    roundsData,
    totalA,
    totalB,
    avgA: totalA / rounds,
    avgB: totalB / rounds,
  };
}

/**
 * Круговий турнір: кожна стратегія грає з кожною (включно з собою).
 *
 * @param {Array} strategies - масив { id, name, nameUa, fn }
 * @param {number} rounds - кількість раундів на пару
 * @returns {Object} { results, pairs }
 *   results: масив { strategy, totalScore, avgScore, opponents }
 *   pairs:   масив { idA, idB, match }
 */
function runTournament(strategies, rounds) {
  const n = strategies.length;
  const scoreMap = {}; // id -> { totalScore, opponents: { id -> score } }
  const allPairs = [];

  // Ініціалізація
  strategies.forEach(s => {
    scoreMap[s.id] = { totalScore: 0, opponents: {} };
  });

  // Усі пари i <= j (гра з собою теж)
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const a = strategies[i];
      const b = strategies[j];

      const match = playMatch(a.fn, b.fn, rounds);

      allPairs.push({
        idA: a.id, nameA: a.name, nameUaA: a.nameUa,
        idB: b.id, nameB: b.name, nameUaB: b.nameUa,
        match,
      });

      scoreMap[a.id].totalScore += match.totalA;
      scoreMap[a.id].opponents[b.id] = (scoreMap[a.id].opponents[b.id] || 0) + match.totalA;

      if (i !== j) {
        scoreMap[b.id].totalScore += match.totalB;
        scoreMap[b.id].opponents[a.id] = (scoreMap[b.id].opponents[a.id] || 0) + match.totalB;
      } else {
        // Гра з собою — очки однакові для обох (i === j)
        scoreMap[b.id].opponents[a.id] = (scoreMap[b.id].opponents[a.id] || 0) + match.totalB;
      }
    }
  }

  // Формуємо результати
  const results = strategies.map((s, idx) => ({
    id: s.id,
    name: s.name,
    nameUa: s.nameUa,
    _index: idx,
    totalScore: scoreMap[s.id].totalScore,
    avgScore: scoreMap[s.id].totalScore / (n * rounds),
    opponents: scoreMap[s.id].opponents,
  }));

  // Сортуємо за сумарними очками (спадання)
  results.sort((a, b) => b.totalScore - a.totalScore);

  return { results, pairs: allPairs };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SCORE_MATRIX, playMatch, runTournament };
}
