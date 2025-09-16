// Map data for the raycaster with thin walls support

import { GAME_CONSTANTS } from './constants.js';

// Grid cells (8x8) - represents open spaces (0) or blockages (1)
const originalGrid = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 1, 1, 0],
  [0, 0, 0, 0, 0, 1, 1, 0],
  [0, 0, 0, 0, 0, 0, 0, 0]
];

// Horizontal walls (between rows, so 9x8)
// Index [y][x] represents a horizontal wall above grid cell [y][x]
const originalHorizontalWalls = [
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 0
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 1
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 2
  [0, 0, 1, 1, 0, 0, 0, 0], // top of row 3
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 4
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 5
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 6
  [0, 0, 0, 0, 0, 0, 0, 0], // top of row 7
  [0, 0, 0, 0, 0, 0, 0, 0]  // bottom of row 7
];

// Vertical walls (between columns, so 8x9)
// Index [y][x] represents a vertical wall to the left of grid cell [y][x]
const originalVerticalWalls = [
  [0, 0, 0, 0, 1, 0, 0, 0, 0], // left of col 0
  [0, 0, 0, 0, 1, 0, 0, 0, 0], // left of col 1
  [0, 0, 0, 0, 1, 0, 0, 0, 0], // left of col 2
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // left of col 3
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // left of col 4
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // left of col 5
  [0, 0, 0, 0, 0, 0, 0, 0, 0], // left of col 6
  [0, 0, 0, 0, 0, 0, 0, 0, 0]  // left of col 7
];

// Function to explode a grid by the explosion factor
function explodeGrid(originalGrid) {
  const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;
  const originalRows = originalGrid.length;
  const originalCols = originalGrid[0].length;
  const explodedRows = originalRows * EXPLOSION_FACTOR;
  const explodedCols = originalCols * EXPLOSION_FACTOR;
  
  // Create new exploded grid filled with zeros
  const explodedGrid = Array(explodedRows).fill().map(() => Array(explodedCols).fill(0));
  
  // Fill in the exploded grid based on the original grid
  for (let y = 0; y < originalRows; y++) {
    for (let x = 0; x < originalCols; x++) {
      if (originalGrid[y][x] === 1) {
        // Fill the entire exploded cell with 1s
        for (let ey = y * EXPLOSION_FACTOR; ey < (y + 1) * EXPLOSION_FACTOR; ey++) {
          for (let ex = x * EXPLOSION_FACTOR; ex < (x + 1) * EXPLOSION_FACTOR; ex++) {
            explodedGrid[ey][ex] = 1;
          }
        }
      }
    }
  }
  
  return explodedGrid;
}

// Function to explode walls horizontally
function explodeHorizontalWalls(originalWalls) {
  const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;
  const originalRows = originalWalls.length;
  const originalCols = originalWalls[0].length;
  const explodedRows = originalRows * EXPLOSION_FACTOR;
  const explodedCols = originalCols * EXPLOSION_FACTOR;
  
  // Create new exploded walls array filled with zeros
  const explodedWalls = Array(explodedRows).fill().map(() => Array(explodedCols).fill(0));
  
  // Fill in the exploded walls based on the original walls
  for (let y = 0; y < originalRows; y++) {
    for (let x = 0; x < originalCols; x++) {
      if (originalWalls[y][x] === 1) {
        // Fill the entire exploded wall segment with 1s
        // Horizontal walls are 16x2 (16 wide, 2 high)
        for (let ey = y * EXPLOSION_FACTOR; ey < y * EXPLOSION_FACTOR + 2; ey++) {
          for (let ex = x * EXPLOSION_FACTOR; ex < (x + 1) * EXPLOSION_FACTOR; ex++) {
            if (ey < explodedRows && ex < explodedCols) {
              explodedWalls[ey][ex] = 1;
            }
          }
        }
      }
    }
  }
  
  return explodedWalls;
}

// Function to explode walls vertically
function explodeVerticalWalls(originalWalls) {
  const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;
  const originalRows = originalWalls.length;
  const originalCols = originalWalls[0].length;
  const explodedRows = originalRows * EXPLOSION_FACTOR;
  const explodedCols = originalCols * EXPLOSION_FACTOR;
  
  // Create new exploded walls array filled with zeros
  const explodedWalls = Array(explodedRows).fill().map(() => Array(explodedCols).fill(0));
  
  // Fill in the exploded walls based on the original walls
  for (let y = 0; y < originalRows; y++) {
    for (let x = 0; x < originalCols; x++) {
      if (originalWalls[y][x] === 1) {
        // Fill the entire exploded wall segment with 1s
        // Vertical walls are 2x16 (2 wide, 16 high)
        for (let ey = y * EXPLOSION_FACTOR; ey < (y + 1) * EXPLOSION_FACTOR; ey++) {
          for (let ex = x * EXPLOSION_FACTOR; ex < x * EXPLOSION_FACTOR + 2; ex++) {
            if (ey < explodedRows && ex < explodedCols) {
              explodedWalls[ey][ex] = 1;
            }
          }
        }
      }
    }
  }
  
  return explodedWalls;
}

// Export the exploded grids
export const grid = explodeGrid(originalGrid);
export const horizontalWalls = explodeHorizontalWalls(originalHorizontalWalls);
export const verticalWalls = explodeVerticalWalls(originalVerticalWalls);

// Utility function to convert exploded grid coordinates back to original grid coordinates
export function unexplodeCoordinate(explodedCoord) {
  return Math.floor(explodedCoord / GAME_CONSTANTS.EXPLOSION_FACTOR);
}