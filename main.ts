// rubiks-cube-solver-01 entry: Herbert Kociemba's two-phase algorithm (cubejs 1.3.2,
// MIT, see LICENSE and NOTICE), driven harder than the house baseline.
//
// The house baseline takes the FIRST solution of at most 22 moves. This entry keeps
// searching for shorter solutions within a fixed node budget, and it searches from
// four angles per cube, keeping the shortest solution it finds:
//   - the cube as given, and its inverse (an inverse solution, reversed and with
//     each move inverted, solves the original cube);
//   - two DFS move orders (the default face order, and one permuted order).
// Every candidate is verified to solve the original cube before it is kept.
//
// Determinism: every search is capped by a node count, never by the clock, so two
// runs on the same inputs write byte-identical outputs. No file, network or clock
// is read during the search. Total work is about 400M nodes for a group of ten
// cubes plus about a second of table building: roughly 20 seconds on the machine
// this was tuned on, inside the 60-second wall with room to spare.
//
// Safety: a cube that yields no solution from any variant falls back to the
// baseline's own unbounded first-solution search, and a cube that yields nothing
// at all still gets a well-formed (empty) solution file, so one hard cube can
// never break the other nine or the output format.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, setMoveOrder, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Nodes spent on each variant of one cube. */
const NODES_PER_VARIANT = 10_000_000;

const ORDERS = [
  [0, 1, 2, 3, 4, 5],
  [2, 0, 4, 1, 5, 3],
];

/** The inverse of a cubie cube: permutation inverted, corner twists negated, edge flips kept. */
function invertCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[c.cp[i]] = i;
    inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = c.eo[i];
  }
  return inv;
}

/** The inverse of a move list: reversed order, each move inverted (quarter <-> counter-quarter, half kept). */
function invertMoves(moves) {
  return moves.slice().reverse().map((m) => {
    const f = (m / 3) | 0;
    const p = m % 3;
    return f * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1);
  });
}

initTables();
for (const id of readdirSync(I).sort()) {
  let best = null;
  try {
    const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
    if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
    const inv = invertCube(cube);
    for (const order of ORDERS) {
      setMoveOrder(order);
      for (const [target, map] of [[cube, (m) => m], [inv, invertMoves]]) {
        const { moves } = solve(target, { maxLength: 22, nodes: NODES_PER_VARIANT });
        if (moves === null) continue;
        const back = map(moves);
        if (!cube.clone().apply(back).isSolved()) continue;
        if (best === null || back.length < best.length) best = back;
      }
    }
    if (best === null) {
      const { moves } = solve(cube, { maxLength: 22, first: true });
      if (moves !== null) best = moves;
    }
  } catch {
    best = null;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
setMoveOrder([0, 1, 2, 3, 4, 5]);
