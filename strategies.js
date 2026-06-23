/**
 * Стратегії з першого турніру Аксельрода (1984).
 *
 * Джерело: бібліотека Axelrod-Python
 * (https://github.com/Axelrod-Python/Axelrod)
 *
 * 12 оригінальних стратегій + 3 базові = 15 стратегій.
 *
 * Кожна стратегія — функція (myHistory, opponentHistory) => 'C' | 'D'
 * myHistory, opponentHistory — масиви ходів ['C' | 'D', ...]
 */

// ========== 3 базові стратегії ==========

function titForTat(myHistory, opponentHistory) {
  if (opponentHistory.length === 0) return 'C';
  return opponentHistory[opponentHistory.length - 1];
}

function alwaysCooperate() { return 'C'; }

function alwaysDefect() { return 'D'; }

// ========== 12 оригінальних стратегій турніру ==========

// ---- 1. Davis ----
// Перші 10 раундів — C. Після цього: якщо суперник хоч раз зрадив — D.
// Інакше — C. (Grudger)
function davis(myHistory, opponentHistory) {
  if (opponentHistory.length < 10) return 'C';
  for (var i = 0; i < opponentHistory.length; i++) {
    if (opponentHistory[i] === 'D') return 'D';
  }
  return 'C';
}

// ---- 2. Downing ----
// R1=D, R2=D (розвідка). R1 запам'ятовується як "фантомна" відповідь на C.
// R3+: alpha = C_після_мого_C / (всі_мої_C + 1)
//      beta  = C_після_мого_D / max(всі_мої_D, 2)
//      evC = alpha*3, evD = beta*5 + (1-beta)*1
function downing(myHistory, opponentHistory) {
  var round = myHistory.length + 1;

  // R1: D (безумовно)
  if (round === 1) return 'D';

  // R2: D (безумовно), але запам'ятовуємо відповідь на "фантомну C"
  if (round === 2) {
    return 'D';
  }

  // R3+: підрахунок
  var coopRespC = 0; // C опонента після нашого C
  var coopRespD = 0; // C опонента після нашого D

  // R1 опонента вважається відповіддю на фантомну C
  if (opponentHistory[0] === 'C') coopRespC++;

  // R2+ опонента
  for (var i = 2; i < myHistory.length; i++) {
    if (myHistory[i - 1] === 'C' && opponentHistory[i] === 'C') coopRespC++;
    if (myHistory[i - 1] === 'D' && opponentHistory[i] === 'C') coopRespD++;
  }

  var myC = 0, myD = 0;
  for (var j = 0; j < myHistory.length; j++) {
    if (myHistory[j] === 'C') myC++; else myD++;
  }

  var alpha = coopRespC / (myC + 1);
  var beta = coopRespD / Math.max(myD, 2);

  var evC = 3 * alpha;             // alpha*R + (1-alpha)*S, де R=3, S=0
  var evD = 5 * beta + (1 - beta); // beta*T + (1-beta)*P, де T=5, P=1

  if (evC > evD) return 'C';
  if (evC < evD) return 'D';
  return myHistory[myHistory.length - 1] === 'C' ? 'D' : 'C';
}

// ---- 3. Feld ----
// Суперник зробив D → D. Суперник зробив C → C з імовірністю,
// що спадає від 1.0 до 0.5 за 200 раундів.
function feld(myHistory, opponentHistory) {
  if (opponentHistory.length === 0) return 'C';
  if (opponentHistory[opponentHistory.length - 1] === 'D') return 'D';
  var round = myHistory.length;
  var slope = (0.5 - 1.0) / 200;
  var probC = Math.max(1.0 + slope * round, 0.5);
  return Math.random() < probC ? 'C' : 'D';
}

// ---- 4. Graaskamp ----
// Перші 55 раундів: TFT + зрада на 50-му.
// Після 55: chi-square тест на Random (→ D), детектор TFT (→ TFT),
// інакше — випадкові тестові зради з інтервалом 5-15 раундів.
function graaskamp(myHistory, opponentHistory) {
  var round = myHistory.length + 1;
  if (round === 1) return 'C';

  if (round <= 55) {
    if (round === 50) return 'D';
    if (opponentHistory[opponentHistory.length - 1] === 'D') return 'D';
    return opponentHistory[opponentHistory.length - 1];
  }

  // Після 55: Random детектор через chi-square наближення
  var cCount = 0, dCount = 0;
  for (var i = 0; i < opponentHistory.length; i++) {
    if (opponentHistory[i] === 'C') cCount++; else dCount++;
  }
  var total = cCount + dCount;
  var expected = total / 2;
  var chi = (cCount - expected) * (cCount - expected) / expected + (dCount - expected) * (dCount - expected) / expected;
  var seemsRandom = chi < 3.84; // p=0.05, df=1

  if (seemsRandom) return 'D';

  // TFT детектор: суперник завжди копіює наш попередній хід
  var tftLike = true;
  for (var k = 1; k < myHistory.length; k++) {
    if (opponentHistory[k] !== myHistory[k - 1]) { tftLike = false; break; }
  }
  if (tftLike) {
    if (opponentHistory[opponentHistory.length - 1] === 'D') return 'D';
    return 'C';
  }

  // Тестові зради з випадковим інтервалом 5-15
  // Використовуємо простий hash від round для детермінованого інтервалу
  if (round >= 60) {
    var interval = 5 + ((round * 7 + 3) % 11); // 5..15
    if ((round - 55) % interval === 0) return 'D';
  }
  return 'C';
}

// ---- 5. Grofman ----
// Перший хід — C. Минулий раунд однаковий → C. Різний → C з 2/7.
function grofman(myHistory, opponentHistory) {
  if (myHistory.length === 0) return 'C';
  var ml = myHistory[myHistory.length - 1];
  var ol = opponentHistory[opponentHistory.length - 1];
  if (ml === ol) return 'C';
  return Math.random() < (2 / 7) ? 'C' : 'D';
}

// ---- 6. Joss ----
// Memory-One (0.9, 0, 0.9, 0).
// (C,C) або (D,C) → C з 0.9, D з 0.1.
// (C,D) або (D,D) → завжди D.
function joss(myHistory, opponentHistory) {
  if (myHistory.length === 0) return 'C';
  var oppLast = opponentHistory[opponentHistory.length - 1];
  if (oppLast === 'D') return 'D';
  return Math.random() < 0.9 ? 'C' : 'D';
}

// ---- 7. Nydegger ----
// 3 місце в оригінальному турнірі.
// Раунди 1-2: TFT (але спец-правило для (C,D)-(D,C) → D на 3-му).
// Раунди 3+: зважена оцінка історії з 3 останніх раундів,
// порівнюється з таблицею "As" (19 значень).
function nydegger(myHistory, opponentHistory) {
  var As = [1, 6, 7, 17, 22, 23, 26, 29, 30, 31, 33, 38, 39, 45, 49, 54, 55, 58, 61];
  var scoreMap = { 'CC': 0, 'CD': 2, 'DC': 1, 'DD': 3 };

  if (myHistory.length === 0) return 'C';
  if (myHistory.length === 1) return opponentHistory[0] === 'D' ? 'D' : 'C';
  if (myHistory.length === 2) {
    if (opponentHistory[0] === 'D' && opponentHistory[1] === 'C') return 'D';
    return opponentHistory[1] === 'D' ? 'D' : 'C';
  }
  // Раунди 3+
  var weights = [16, 4, 1];
  var score = 0;
  for (var i = 0; i < 3; i++) {
    var idx = myHistory.length - 3 + i;
    var key = myHistory[idx] + opponentHistory[idx];
    score += weights[i] * scoreMap[key];
  }
  for (var j = 0; j < As.length; j++) {
    if (score === As[j]) return 'D';
  }
  return 'C';
}

// ---- 8. Shubik ----
// C. Прогресивна помста: коли суперник зраджує наш C,
// довжина помсти збільшується на 1 кожного разу.
// Перша помста = 1D, друга = 2D, третя = 3D і т.д.
function shubik(myHistory, opponentHistory) {
  if (opponentHistory.length === 0) return 'C';

  var retaliating = false;
  var retLen = 0;
  var retRem = 0;

  // Відтворюємо стан після кожного попереднього раунду
  for (var r = 0; r < myHistory.length; r++) {
    // Спочатку перевіряємо, чи треба почати нову помсту
    if (!retaliating && opponentHistory[r] === 'D' && myHistory[r] === 'C') {
      retLen++;
      retaliating = true;
      retRem = retLen;
    }
    // Виконуємо дію цього раунду (зменшуємо лічильник якщо мстимось)
    if (retaliating) {
      retRem--;
      if (retRem === 0) retaliating = false;
    }
  }

  // Перевіряємо, чи починається помста зараз
  if (!retaliating && opponentHistory[opponentHistory.length - 1] === 'D' && myHistory[myHistory.length - 1] === 'C') {
    return 'D';
  }

  // Якщо мстимось
  if (retaliating) return 'D';

  return 'C';
}

// ---- 9. Tullock ----
// Перші 11 раундів — C. Далі C з імовірністю max(0, coopRate - 0.1)
// де coopRate — частка C суперника за останні 10 раундів.
function tullock(myHistory, opponentHistory) {
  var ROUNDS = 11;
  if (opponentHistory.length < ROUNDS) return 'C';
  var window = ROUNDS - 1; // 10
  var last10 = opponentHistory.slice(-window);
  var cCount = 0;
  for (var i = 0; i < last10.length; i++) {
    if (last10[i] === 'C') cCount++;
  }
  var probC = Math.max(0, (cCount / window) - 0.10);
  return Math.random() < probC ? 'C' : 'D';
}

// ---- 10. Anonymous ----
// Ймовірність C — випадкове число від 0.3 до 0.7,
// яке оновлюється КОЖНОГО раунду (кожен раунд нова P).
function anonymous() {
  var p = Math.random() * 0.4 + 0.3; // 0.3..0.7
  return Math.random() < p ? 'C' : 'D';
}

// ---- 11. SteinAndRapoport ----
// Перші 4 раунди — C. Далі TFT.
// Кожні 15 раундів: тест на Random (хи-квадрат) → якщо так — D.
// ОСТАННІ 2 РАУНДИ турніру — D, D (FinalTransformer).
// (Останні 2 раунди обробляються через зовнішню логіку, тут — просто TFT+Random check).
function steinAndRapoport(myHistory, opponentHistory) {
  var round = myHistory.length + 1;
  if (round < 5) return 'C';
  if (round < 15) return opponentHistory[opponentHistory.length - 1];
  // Кожні 15 раундів — перевірка на Random
  var cCount = 0;
  for (var i = 0; i < opponentHistory.length; i++) {
    if (opponentHistory[i] === 'C') cCount++;
  }
  var rate = cCount / opponentHistory.length;
  var seemsRandom = (rate > 0.35 && rate < 0.65);
  if (seemsRandom && round % 15 === 0) return 'D';
  return opponentHistory[opponentHistory.length - 1];
}

// ---- 12. TidemanAndChieruzzi ----
// 2 місце в оригінальному турнірі.
// TFT з прогресивною помстою + "fresh start":
// Якщо ведемо на ≥10 очок, лишилось ≥10 раундів, суперник C,
// І дефекції суперника статистично відрізняються від 50% (Random) —
// прощаємо все і починаємо заново з C.
function tidemanAndChieruzzi(myHistory, opponentHistory) {
  if (opponentHistory.length === 0) return 'C';

  // Стан: чи був нещодавно fresh start
  var didFreshStart = false;

  // Відстежуємо стан помсти через історію
  var retaliating = false;
  var retLen = 0;
  var retRem = 0;
  var lastFreshRound = -1;
  var rememberedDefections = 0;

  // Рахуємо очки
  var myScore = 0, oppScore = 0;

  for (var r = 0; r < myHistory.length; r++) {
    // Очки
    if (myHistory[r] === 'C' && opponentHistory[r] === 'C') { myScore += 3; oppScore += 3; }
    else if (myHistory[r] === 'D' && opponentHistory[r] === 'D') { myScore += 1; oppScore += 1; }
    else if (myHistory[r] === 'C' && opponentHistory[r] === 'D') { myScore += 0; oppScore += 5; }
    else { myScore += 5; oppScore += 0; }

    if (opponentHistory[r] === 'D') rememberedDefections++;

    // Fresh start перевірка
    var currentRound = r + 1;
    var roundsLeft = 200 - currentRound; // за замовчуванням 200
    if (lastFreshRound < 0 || currentRound - lastFreshRound >= 20) {
      if (myScore - oppScore >= 10 && roundsLeft >= 10 && opponentHistory[r] === 'C') {
        var N = currentRound;
        var stdDev = Math.sqrt(N) / 2;
        var lower = N / 2 - 3 * stdDev;
        var upper = N / 2 + 3 * stdDev;
        if (rememberedDefections <= lower || rememberedDefections >= upper) {
          // Fresh start!
          lastFreshRound = currentRound;
          didFreshStart = true;
          retaliating = false;
          retLen = 0;
          retRem = 0;
          rememberedDefections = 0;
          continue; // цей раунд оброблено як fresh_start
        }
      }
    }

    if (didFreshStart) {
      didFreshStart = false;
      continue; // fresh start цього раунду — вже C, пропускаємо
    }

    // Помста
    if (!retaliating && opponentHistory[r] === 'D' && myHistory[r] === 'C') {
      retLen++;
      retaliating = true;
      retRem = retLen;
    }
    if (retaliating) {
      retRem--;
      if (retRem === 0) retaliating = false;
    }
  }

  // Визначаємо дію на поточний раунд
  // Fresh start зараз?
  var currentRound = myHistory.length + 1;
  var roundsLeft = 200 - currentRound;
  if (lastFreshRound < 0 || currentRound - lastFreshRound >= 20) {
    if (myScore - oppScore >= 10 && roundsLeft >= 10 &&
        opponentHistory[opponentHistory.length - 1] === 'C') {
      var N2 = currentRound;
      var stdDev2 = Math.sqrt(N2) / 2;
      var lower2 = N2 / 2 - 3 * stdDev2;
      var upper2 = N2 / 2 + 3 * stdDev2;
      if (rememberedDefections <= lower2 || rememberedDefections >= upper2) {
        return 'C'; // fresh start
      }
    }
  }

  // Помста
  if (!retaliating && opponentHistory[opponentHistory.length - 1] === 'D' && myHistory[myHistory.length - 1] === 'C') {
    return 'D';
  }
  if (retaliating) return 'D';

  // TFT
  if (opponentHistory[opponentHistory.length - 1] === 'D') return 'D';
  return 'C';
}

// ========== Повний список (15 стратегій) ==========

var STRATEGIES = [
  // ---- 3 базові ----
  { id:'tft',           name:'Tit-for-Tat',              nameUa:'Tit-for-Tat',                    shortDescUa:'Копіює хід суперника',                 descUa:'Починає зі співпраці. Далі копіює попередній хід суперника. Добре, мстиве, відхідливе, зрозуміле. Переможець обох турнірів Аксельрода.', fn:titForTat },
  { id:'always-coop',   name:'Always Cooperate',         nameUa:'Always Cooperate',          shortDescUa:'Завжди C',                              descUa:'Завжди співпрацює. Добра, але надто вразлива — AD експлуатує її (5 очок/раунд).', fn:alwaysCooperate },
  { id:'always-defect', name:'Always Defect',            nameUa:'Always Defect',             shortDescUa:'Завжди D',                              descUa:'Завжди зраджує. Виграє в одноразовій грі, програє в повторюваній (обидва отримують по 1).', fn:alwaysDefect },

  // ---- 12 оригінальних ----
  { id:'davis',            name:'Davis',                 nameUa:'Davis',                          shortDescUa:'10 C, далі Grudger',                   descUa:'Перші 10 раундів C. Після цього: якщо суперник хоч раз зрадив — D назважди. 8-ме місце в турнірі Аксельрода.', fn:davis },
  { id:'downing',          name:'Downing',               nameUa:'Downing',                        shortDescUa:'EV(C) vs EV(D)',                        descUa:'Обчислює очікувану цінність співпраці vs зради на основі минулих відповідей суперника.', fn:downing },
  { id:'feld',             name:'Feld',                  nameUa:'Feld',                          shortDescUa:'Карає D, прощає C (спад)',             descUa:'Суперник D → D. Суперник C → C з імовірністю від 1.0 до 0.5.', fn:feld },
  { id:'graaskamp',        name:'Graaskamp',             nameUa:'Graaskamp',                      shortDescUa:'TFT + тест 50 + Random детектор',      descUa:'Перші 55 раундів TFT+тест. Після — детектує Random і TFT, адаптується. Найскладніша стратегія.', fn:graaskamp },
  { id:'grofman',          name:'Grofman',               nameUa:'Grofman',                        shortDescUa:'Симетрія → C, інакше 2/7',            descUa:'Однакові ходи → C. Різні → C з імовірністю 2/7 (~29%).', fn:grofman },
  { id:'joss',             name:'Joss',                  nameUa:'Joss',                          shortDescUa:'Memory-One (0.9, 0, 0.9, 0)',          descUa:'Суперник D → D. Суперник C → C з 0.9, D з 0.1.', fn:joss },
  { id:'nydegger',         name:'Nydegger',              nameUa:'Nydegger',                      shortDescUa:'Зважена історія 3 раундів',           descUa:'TFT перші 2 раунди. Далі зважена оцінка історії з таблицею A. 3-тє місце в турнірі Аксельрода!', fn:nydegger },
  { id:'shubik',           name:'Shubik',                nameUa:'Shubik',                          shortDescUa:'Прогресивна помста',                   descUa:'C. Коли суперник зраджує наш C — мстить дедалі довше.', fn:shubik },
  { id:'tullock',          name:'Tullock',               nameUa:'Tullock',                         shortDescUa:'11 C, далі max(0, rate-0.1)',          descUa:'Перші 11 раундів C. Далі C з імовірністю max(0, coopRate-0.1).', fn:tullock },
  { id:'anonymous',        name:'Anonymous',             nameUa:'Anonymous',                         shortDescUa:'P(C) = 0.3..0.7 щораунду',            descUa:'Ймовірність C оновлюється кожного раунду випадково від 30% до 70%.', fn:anonymous },
  { id:'stein-rapoport',   name:'Stein & Rapoport',      nameUa:'Stein & Rapoport',              shortDescUa:'4C + TFT + Random test',               descUa:'Перші 4 C, далі TFT. Кожні 15 раундів перевіряє суперника на Random. 6-те місце.', fn:steinAndRapoport },
  { id:'tideman-chieruzzi',name:'Tideman & Chieruzzi',   nameUa:'Tideman & Chieruzzi',          shortDescUa:'TFT + Fresh Start',                    descUa:'TFT з прогресивною помстою + fresh start: якщо веде на ≥10 очок — аналізує і прощає. 2-ге місце в турнірі Аксельрода!', fn:tidemanAndChieruzzi },
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { STRATEGIES: STRATEGIES };
}
