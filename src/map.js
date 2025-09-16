// Map data for the raycaster with thin walls support

// Grid cells (8x8) - represents open spaces (0) or blockages (1)
export const grid = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 1, 1, 0, 0, 0],
  [0, 0, 0, 1, 1, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0]
];

// Horizontal walls (between rows, so 9x8)
// Index [y][x] represents a horizontal wall above grid cell [y][x]
export const horizontalWalls = [
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 0
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 1
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 2
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 3
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 4
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 5
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 6
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 7
  [0, 0, 0, 0, 0, 0, 0, 0]  // bottom of row 7
];

// Vertical walls (between columns, so 8x9)
// Index [y][x] represents a vertical wall to the left of grid cell [y][x]
export const verticalWalls = [
  [0, 0, 0, 0, 1, 0, 0, 0, 0], // left of col 0
  [0, 0, 0, 0, 1, 0, 0, 0, 0], // left of col 1
  [0, 0, 0, 0, 1, 0, 0, 0, 0], // left of col 2
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // left of col 3
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // left of col 4
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // left of col 5
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // left of col 6
  [0, 0, 0, 0, 0, 0, 0, 0, 0]  // left of col 7
];