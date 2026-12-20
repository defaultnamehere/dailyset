// src/utils/game.js

const MAX_ATTEMPTS = 5000;

function shuffleCards(cards, rng) {
  // Fisher-Yates shuffle using the provided RNG
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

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
  return shuffleCards(deck, rng);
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
 * Finds all sets within a given array of cards.
 * @param {string[]} cards Array of card strings.
 * @returns {string[][]} The sets in consistent sorted order.
 */
function findSets(cards) {
  const sets = [];
  const cardSet = new Set(cards);
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const thirdCard = conjugateCard(cards[i], cards[j]);
      // Ensure the third card exists and we haven't counted this set before.
      if (cardSet.has(thirdCard) && cards.indexOf(thirdCard) > j) {
        sets.push([cards[i], cards[j], thirdCard].sort().join('|'));
      }
    }
  }
  return sets.sort().map(set => set.split('|'));
}

function generateChristmasBoard(rng) {
  const deck = generateDeck(rng, true);
  // With two colors, every valid set must use a single color.
  // Generate three sets on six cards for each color using identical rules.
  const hands = ['1', '2'].map(color => {
    const colorDeck = deck.filter(card => card[0] === color);
    for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
      const hand = shuffleCards(colorDeck, rng).slice(0, 6);
      const sets = findSets(hand);
      if (sets.length === 3 && new Set(sets.flat()).size === 6) {
        return hand;
      }
    }
    return null;
  });

  if (hands.every(hand => hand !== null)) {
    const board = shuffleCards(hands.flat(), rng);
    return { board, sets: findSets(board) };
  }

  console.warn('Could not generate a balanced Christmas board. Using a fallback board.');
  const board = ["1120", "2002", "2022", "2212", "1001", "2112", "2122", "1112", "2102", "1212", "1012", "1020"];
  return { board, sets: findSets(board) };
}

/**
 * Generates a board of 12 cards that contains exactly 6 sets.
 * This can be computationally intensive, so it has a limit on attempts.
 * @param {function} rng - A seeded random number generator.
 * @param {string} puzzleDate - Sydney date in yyyy-MM-dd format.
 * @returns {{board: string[], sets: string[][]}}
 */
export function generateBoard(rng, puzzleDate = '') {
  if (puzzleDate.endsWith('-12-25')) {
    return generateChristmasBoard(rng);
  }
  const TARGET_SET_COUNT = 6;

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const deck = generateDeck(rng);
    const board = deck.slice(0, 12);
    const sets = findSets(board);
    if (sets.length === TARGET_SET_COUNT) {
      return { board, sets };
    }
  }

  console.warn(
    `Could not generate a board with exactly ${TARGET_SET_COUNT} sets after ${MAX_ATTEMPTS} attempts. Using a fallback board.`
  );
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
