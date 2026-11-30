# rubiks-cube-solver

Entry for make.fun's `rubiks-cube-solver-01` competition: a 3x3x3 solver in
`main.ts` (Node 22, no dependencies), solving 10 scrambled cubes in under 60
seconds of wall time.

## Approach

Herbert Kociemba's two-phase algorithm, as cubejs 1.3.2 implements it
(`cube.mjs`, `twophase.mjs`, MIT — see `LICENSE` and `NOTICE`). The house
baseline takes the *first* solution of at most 22 moves. This entry does two
things differently:

1. **It keeps searching for shorter solutions** within a fixed node budget
   (10M nodes per variant), instead of stopping at the first one.
2. **It searches each cube from four angles** and keeps the shortest
   verified solution:
   - the cube as given, and its inverse (an inverse solution, reversed with
     each move inverted, solves the original cube);
   - two DFS move orders (the default face order and one permuted order).

Every candidate solution is verified to solve the original cube before it is
kept. A cube that yields nothing from any variant falls back to the
baseline's unbounded first-solution search, and still gets a well-formed
(empty) solution file, so one hard cube can never break the other nine.

## Determinism

Every search is capped by a node count, never by the clock, so two runs on
the same inputs write byte-identical outputs. Nothing is read from the
network, the clock, or the environment during the search (only
`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR`, defaulting to `/input` and
`/output`).

## Practice-set score

On the kit's practice set (10 cubes, 16–18 move scrambles), scored with the
kit's own checker:

| solver | mean moves | score (of 1,000,000) |
|---|---|---|
| house baseline (first ≤ 22) | 21.8 | 564,967 |
| this entry | 19.1 | **681,949** |

Local run time for a group of ten: ~21 s (limit 60 s).

## Layout

- `main.ts` — the entry point (reads `$MAKEFUN_INPUT_DIR/<id>/cube.txt`,
  writes `$MAKEFUN_OUTPUT_DIR/<id>/solution.txt`)
- `cube.mjs` — the cubie model (facelet strings, moves)
- `twophase.mjs` — the two-phase search (tables built once at startup)
- `LICENSE`, `NOTICE` — MIT attribution for the cubejs-derived code
