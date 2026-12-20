// src/utils/game.js

/**
 * Generates a shuffled deck using a seeded RNG.
 * @param {function} rng - A seeded random number generator.
 * @param {boolean} redGreenOnly - Exclude purple cards when true.
 */
export function generateDeck(rng, redGreenOnly = false) {
  const deck = [];
  // Colors are encoded as 0 (purple), 1 (green), and 2 (red).
  for (let i = redGreenOnly ? 1 : 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 3; k++) {
        for (let l = 0; l < 3; l++) {
          deck.push(`${i}${j}${k}${l}`);
        }
      }
    }
  }
  // Fisher-Yates shuffle using the provided RNG
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * Checks if three cards form a valid set.
 * @param {string} a Card string
 * @param {string} b Card string
 * @param {string} c Card string
 * @returns {boolean}
 */
export function checkSet(a, b, c) {
  for (let i = 0; i < 4; i++) {
    if ((a.charCodeAt(i) + b.charCodeAt(i) + c.charCodeAt(i)) % 3 !== 0)
      return false;
  }
  return true;
}

/** Returns the unique card c such that {a, b, c} form a set. */
function conjugateCard(a, b) {
  const zeroCode = "0".charCodeAt(0);
  let c = "";
  for (let i = 0; i < 4; i++) {
    const sum = a.charCodeAt(i) - zeroCode + b.charCodeAt(i) - zeroCode;
    const lastNum = (3 - (sum % 3)) % 3;
    c += String.fromCharCode(zeroCode + lastNum);
  }
  return c;
}

/**
 * Counts the number of sets within a given array of cards.
 * @param {string[]} cards Array of card strings.
 * @returns {number} The total number of sets found.
 */
function countSets(cards) {
  let count = 0;
  const cardSet = new Set(cards);
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const thirdCard = conjugateCard(cards[i], cards[j]);
      // Ensure the third card exists and we haven't counted this set before.
      if (cardSet.has(thirdCard) && cards.indexOf(thirdCard) > j) {
        count++;
      }
    }
  }
  return count;
}

/**
 * Generates a board of 12 cards that contains exactly 6 sets.
 * This can be computationally intensive, so it has a limit on attempts.
 * @param {function} rng - A seeded random number generator.
 * @param {string} puzzleDate - Sydney date in yyyy-MM-dd format.
 * @returns {{board: string[], sets: string[][]}}
 */
export function generateBoard(rng, puzzleDate = '') {
  const isChristmas = puzzleDate.endsWith('-12-25');
  const TARGET_SET_COUNT = 6;
  // Christmas boards take more attempts because green cards must all be usable.
  const MAX_ATTEMPTS = isChristmas ? 20000 : 5000;

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const deck = generateDeck(rng, isChristmas);
    const board = deck.slice(0, 12);
    const setCount = countSets(board);

    if (setCount === TARGET_SET_COUNT) {
      const sets = [];
      const cardSet = new Set(board);
      for (let i = 0; i < board.length; i++) {
        for (let j = i + 1; j < board.length; j++) {
          const thirdCard = conjugateCard(board[i], board[j]);
          if (cardSet.has(thirdCard) && board.indexOf(thirdCard) > j) {
            sets.push([board[i], board[j], thirdCard].sort());
          }
        }
      }
      if (isChristmas) {
        const cardsInSets = new Set(sets.flat());
        const hasGreenSet = sets.some(set => set[0][0] === '1');
        const hasRedSet = sets.some(set => set[0][0] === '2');
        const allGreenCardsUsed = board.every(card => card[0] !== '1' || cardsInSets.has(card));
        if (!hasGreenSet || !hasRedSet || !allGreenCardsUsed) {
          continue;
        }
      }
      // Sort sets to ensure consistent order for comparison
      const sortedSets = sets.map(s => s.join('|')).sort();
      return { board, sets: sortedSets.map(s => s.split('|')) };
    }
  }

  console.warn(
    `Could not generate a board meeting the puzzle requirements after ${MAX_ATTEMPTS} attempts. Using a fallback board.`
  );
  if (isChristmas) {
    return {
      board: ["1120", "2002", "2022", "2212", "1001", "2112", "2122", "1112", "2102", "1212", "1012", "1020"],
      sets: [
        ["1001", "1012", "1020"],
        ["1001", "1120", "1212"],
        ["1012", "1112", "1212"],
        ["2002", "2122", "2212"],
        ["2022", "2102", "2212"],
        ["2102", "2112", "2122"],
      ],
    };
  }
  // Fallback to a known good board if generation fails
  const fallbackBoard = {
    board: ["0000", "0011", "0022", "0101", "0112", "0120", "0202", "0210", "0221", "1002", "1010", "1021"],
    sets: [
        ["0000", "0112", "0221"],
        ["0000", "0120", "0210"],
        ["0011", "0101", "0221"],
        ["0011", "0120", "0202"],
        ["0022", "0101", "0210"],
        ["0022", "0112", "0202"],
    ]
  };
  return fallbackBoard;
}
