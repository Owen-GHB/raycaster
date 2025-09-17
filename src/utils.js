// Utility functions for direction/angle conversion

// Convert direction to angle
export function directionToAngle(direction) {
  // This matches the original player.js direction mapping
  switch (direction) {
    case 0: return 3 * Math.PI / 2; // NORTH
    case 1: return 0; // EAST
    case 2: return Math.PI / 2; // SOUTH
    case 3: return Math.PI; // WEST
    default: return 0;
  }
}

// Convert angle to direction
export function angleToDirection(angle) {
  // Normalize angle to [0, 2π)
  angle = angle % (2 * Math.PI);
  if (angle < 0) angle += 2 * Math.PI;
  
  // Convert to direction based on angle ranges (matching original player.js)
  if (angle >= 7 * Math.PI / 4 || angle < Math.PI / 4) return 1; // EAST
  if (angle >= Math.PI / 4 && angle < 3 * Math.PI / 4) return 2; // SOUTH
  if (angle >= 3 * Math.PI / 4 && angle < 5 * Math.PI / 4) return 3; // WEST
  return 0; // NORTH
}