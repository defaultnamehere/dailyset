import assert from 'node:assert/strict';
import test from 'node:test';
import { formatInTimeZone } from 'date-fns-tz';
import seedrandom from 'seedrandom';
import { checkSet, generateBoard, generateDeck } from './game.js';

function assertChristmasBoard({ board, sets }) {
  assert.equal(board.length, 12);
  assert.equal(new Set(board).size, 12);
  assert.ok(board.every(card => /^[12][012]{3}$/.test(card)));

  const actualSets = [];
  for (let i = 0; i < board.length; i++) {
    for (let j = i + 1; j < board.length; j++) {
      for (let k = j + 1; k < board.length; k++) {
        if (checkSet(board[i], board[j], board[k])) {
          actualSets.push([board[i], board[j], board[k]].sort().join('|'));
        }
      }
    }
  }
  assert.equal(actualSets.length, 6);
  assert.deepEqual(sets.map(set => set.join('|')), actualSets.sort());
  assert.ok(sets.some(set => set.every(card => card[0] === '1')), 'at least one green set');
  assert.ok(sets.some(set => set.every(card => card[0] === '2')), 'at least one red set');
  const cardsInSets = new Set(sets.flat());
  for (const card of board.filter(card => card[0] === '1')) {
    assert.ok(cardsInSets.has(card), `green card ${card} belongs to a set`);
  }
}

test('the Christmas deck contains all 54 red and green cards', () => {
  const deck = generateDeck(seedrandom('deck'), true);
  assert.equal(new Set(deck).size, 54);
  assert.equal(deck.length, 54);
  assert.ok(deck.every(card => /^[12][012]{3}$/.test(card)));
});

test('daily and random-seed Christmas boards contain six sets and no green decoys', () => {
  for (const date of ['2026-12-25', '2027-12-25']) {
    for (const seed of [date, 'new-puzzle-1', 'new-puzzle-2']) {
      const puzzle = generateBoard(seedrandom(seed), date);
      assertChristmasBoard(puzzle);
      assert.deepEqual(puzzle, generateBoard(seedrandom(seed), date));
    }
  }
});

test('the Christmas restriction follows Sydney midnight', () => {
  const cases = [
    ['2026-12-24T12:59:59.999Z', false],
    ['2026-12-24T13:00:00.000Z', true],
    ['2026-12-25T12:59:59.999Z', true],
    ['2026-12-25T13:00:00.000Z', false],
  ];
  for (const [timestamp, christmas] of cases) {
    const date = formatInTimeZone(new Date(timestamp), 'Australia/Sydney', 'yyyy-MM-dd');
    for (const seed of [date, 'new-puzzle']) {
      const puzzle = generateBoard(seedrandom(seed), date);
      if (christmas) {
        assertChristmasBoard(puzzle);
      } else {
        assert.deepEqual(puzzle, generateBoard(seedrandom(seed)));
      }
    }
  }
});

test('the Christmas fallback has six red or green sets and no green decoys', t => {
  const warn = t.mock.method(console, 'warn', () => {});
  assertChristmasBoard(generateBoard(() => 0, '2026-12-25'));
  assert.equal(warn.mock.callCount(), 1);
});
