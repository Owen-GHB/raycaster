import { originalGrid, originalHorizontalWalls, originalVerticalWalls } from './map.js';
import { GAME_CONSTANTS } from '../constants.js';

// Direction constants
export const DIRECTIONS = {
  NORTH: 0,
  EAST: 1,
  SOUTH: 2,
  WEST: 3
};

// Helper function to get grid delta for a given direction
function getGridDeltaForDirection(direction) {
  switch (direction) {
    case DIRECTIONS.NORTH: return [0, -1]; // Up
    case DIRECTIONS.EAST: return [1, 0];   // Right
    case DIRECTIONS.SOUTH: return [0, 1];  // Down
    case DIRECTIONS.WEST: return [-1, 0];  // Left
    default: return [0, 0];
  }
}

class Player {
  constructor() {
    // Player position (grid-based) in original grid coordinates
    this.x = 0;
    this.y = 3;
    this.direction = DIRECTIONS.EAST; // EAST = 0 degrees
  }
  
  // Check if coordinates are within map bounds
  isInBounds(x, y) {
    return x >= 0 && x < originalGrid.length && y >= 0 && y < originalGrid[0].length;
  }
  
  // Check if a position is valid (not inside a wall or out of bounds)
  isPositionValid(x, y) {
    // Check if the position is out of bounds or inside a wall
    return this.isInBounds(x, y) && originalGrid[x][y] === 0;
  }
  
  // Check if a move is valid (not into a wall, thin wall, or out of bounds)
  isMoveValid(fromX, fromY, toX, toY) {
    // First check if the target position is valid (not out of bounds or inside a solid block)
    if (!this.isPositionValid(toX, toY)) {
      return false;
    }
    
    // Check for thin wall collisions
    // Horizontal wall check (moving vertically)
    if (this.isHorizontalWallBlocking(fromX, fromY, toX, toY)) {
      return false;
    }
    
    // Vertical wall check (moving horizontally)
    if (this.isVerticalWallBlocking(fromX, fromY, toX, toY)) {
      return false;
    }
    
    return true;
  }
  
  // Check for horizontal wall collision when moving between grid squares
  // Returns true if there's a wall blocking the movement
  isHorizontalWallBlocking(currentX, currentY, targetX, targetY) {
    // Only check if moving vertically (y coordinate changes)
    if (currentY === targetY) return false;
    
    // Determine which horizontal wall to check
    // If moving down (targetY > currentY), check the wall below current square
    // If moving up (targetY < currentY), check the wall above current square
    const wallRow = targetY > currentY ? currentY + 1 : currentY;
    
    // Check if the wall exists (within bounds and is a wall)
    if (wallRow >= 0 && wallRow < originalHorizontalWalls.length && 
        currentX >= 0 && currentX < originalHorizontalWalls[0].length) {
      return originalHorizontalWalls[wallRow][currentX] === 1;
    }
    
    return false; // No wall blocking (out of bounds)
  }
  
  // Check for vertical wall collision when moving between grid squares
  // Returns true if there's a wall blocking the movement
  isVerticalWallBlocking(currentX, currentY, targetX, targetY) {
    // Only check if moving horizontally (x coordinate changes)
    if (currentX === targetX) return false;
    
    // Determine which vertical wall to check
    // If moving right (targetX > currentX), check the wall to the right of current square
    // If moving left (targetX < currentX), check the wall to the left of current square
    const wallCol = targetX > currentX ? currentX + 1 : currentX;
    
    // Check if the wall exists (within bounds and is a wall)
    if (currentY >= 0 && currentY < originalVerticalWalls.length && 
        wallCol >= 0 && wallCol < originalVerticalWalls[0].length) {
      return originalVerticalWalls[currentY][wallCol] === 1;
    }
    
    return false; // No wall blocking (out of bounds)
  }
  
  // Execute move forward
  moveForward() {
    const [dx, dy] = getGridDeltaForDirection(this.direction);
    const newX = this.x + dx;
    const newY = this.y + dy;
    
    // Check if move is valid (not into a wall, thin wall, or out of bounds)
    if (this.isMoveValid(this.x, this.y, newX, newY)) {
      this.x = newX;
      this.y = newY;
      return true;
    }
    return false;
  }
  
  // Execute move backward
  moveBackward() {
    // Move in the opposite direction
    const oppositeDirection = (this.direction + 2) % 4;
    const [dx, dy] = getGridDeltaForDirection(oppositeDirection);
    const newX = this.x + dx;
    const newY = this.y + dy;
    
    // Check if move is valid (not into a wall, thin wall, or out of bounds)
    if (this.isMoveValid(this.x, this.y, newX, newY)) {
      this.x = newX;
      this.y = newY;
      return true;
    }
    return false;
  }
  
  // Execute turn left
  turnLeft() {
    this.direction = (this.direction + 3) % 4; // Rotate counter-clockwise (N->W->S->E->N)
    return true;
  }
  
  // Execute turn right
  turnRight() {
    this.direction = (this.direction + 1) % 4; // Rotate clockwise (N->E->S->W->N)
    return true;
  }
  
  // Execute move left (strafe)
  moveLeft() {
    // Strafe left is 90 degrees counter-clockwise from current direction
    const strafeDirection = (this.direction + 3) % 4;
    const [dx, dy] = getGridDeltaForDirection(strafeDirection);
    const newX = this.x + dx;
    const newY = this.y + dy;
    
    // Check if move is valid (not into a wall, thin wall, or out of bounds)
    if (this.isMoveValid(this.x, this.y, newX, newY)) {
      this.x = newX;
      this.y = newY;
      return true;
    }
    return false;
  }
  
  // Execute move right (strafe)
  moveRight() {
    // Strafe right is 90 degrees clockwise from current direction
    const strafeDirection = (this.direction + 1) % 4;
    const [dx, dy] = getGridDeltaForDirection(strafeDirection);
    const newX = this.x + dx;
    const newY = this.y + dy;
    
    // Check if move is valid (not into a wall, thin wall, or out of bounds)
    if (this.isMoveValid(this.x, this.y, newX, newY)) {
      this.x = newX;
      this.y = newY;
      return true;
    }
    return false;
  }
  
  // Execute turn around
  turnAround() {
    // 50/50 chance of turning clockwise or counter-clockwise
    const delta = Math.random() < 0.5 ? 2 : -2; // 180 degrees in either direction
    this.direction = (this.direction + delta + 4) % 4; // Add 4 to handle negative values
    return true;
  }
  
}

export default Player;