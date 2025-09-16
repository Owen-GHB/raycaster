import { originalGrid, originalHorizontalWalls, originalVerticalWalls } from './map.js';
import { GAME_CONSTANTS } from './constants.js';

// Direction constants
export const DIRECTIONS = {
  NORTH: 0,
  EAST: 1,
  SOUTH: 2,
  WEST: 3
};

// Utility function to convert direction to angle
export function directionToAngle(direction) {
  switch (direction) {
    case DIRECTIONS.NORTH: return 3 * Math.PI / 2;
    case DIRECTIONS.EAST: return 0;
    case DIRECTIONS.SOUTH: return Math.PI / 2;
    case DIRECTIONS.WEST: return Math.PI;
    default: return 0;
  }
}

// Utility function to convert angle to direction
export function angleToDirection(angle) {
  // Normalize angle to [0, 2π)
  angle = angle % (2 * Math.PI);
  if (angle < 0) angle += 2 * Math.PI;
  
  // Convert to direction based on angle ranges
  if (angle >= 7 * Math.PI / 4 || angle < Math.PI / 4) return DIRECTIONS.EAST;
  if (angle >= Math.PI / 4 && angle < 3 * Math.PI / 4) return DIRECTIONS.SOUTH;
  if (angle >= 3 * Math.PI / 4 && angle < 5 * Math.PI / 4) return DIRECTIONS.WEST;
  return DIRECTIONS.NORTH;
}

class Player {
  constructor() {
    // Player position (grid-based) - now in original grid coordinates
    this.x = 1;
    this.y = 1;
    this.direction = DIRECTIONS.EAST; // EAST = 0 degrees
    
    // Movement animation state
    this.isMoving = false;
    this.moveProgress = 0;
    
    // Current move details
    this.currentMove = null;
    
    // Command buffer
    this.commandBuffer = [];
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
    // First check if the target position is valid (not out of bounds or inside a thick wall)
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
  
  // Queue move forward command
  queueMoveForward() {
    const angle = directionToAngle(this.direction);
    this.commandBuffer.push({
      type: 'move',
      dx: Math.round(Math.cos(angle)),
      dy: Math.round(Math.sin(angle)),
      direction: 'forward'
    });
  }
  
  // Queue move backward command
  queueMoveBackward() {
    const angle = directionToAngle(this.direction);
    this.commandBuffer.push({
      type: 'move',
      dx: -Math.round(Math.cos(angle)),
      dy: -Math.round(Math.sin(angle)),
      direction: 'backward'
    });
  }
  
  // Queue turn left command
  queueTurnLeft() {
    this.commandBuffer.push({
      type: 'rotate',
      startDirection: this.direction,
      endDirection: (this.direction + 3) % 4, // Rotate counter-clockwise (N->W->S->E->N)
      deltaDirection: -1
    });
  }
  
  // Queue turn right command
  queueTurnRight() {
    this.commandBuffer.push({
      type: 'rotate',
      startDirection: this.direction,
      endDirection: (this.direction + 1) % 4, // Rotate clockwise (N->E->S->W->N)
      deltaDirection: 1
    });
  }
  
  // Queue move left (strafe left) command
  queueMoveLeft() {
    // Strafe left is 90 degrees counter-clockwise from current direction
    const strafeDirection = (this.direction + 3) % 4;
    const angle = directionToAngle(strafeDirection);
    this.commandBuffer.push({
      type: 'move',
      dx: Math.round(Math.cos(angle)),
      dy: Math.round(Math.sin(angle)),
      direction: 'left'
    });
  }
  
  // Queue move right (strafe right) command
  queueMoveRight() {
    // Strafe right is 90 degrees clockwise from current direction
    const strafeDirection = (this.direction + 1) % 4;
    const angle = directionToAngle(strafeDirection);
    this.commandBuffer.push({
      type: 'move',
      dx: Math.round(Math.cos(angle)),
      dy: Math.round(Math.sin(angle)),
      direction: 'right'
    });
  }
  
  // Queue turn around command
  queueTurnAround() {
    // 50/50 chance of turning clockwise or counter-clockwise
    const delta = Math.random() < 0.5 ? 2 : -2; // 180 degrees in either direction
    
    this.commandBuffer.push({
      type: 'rotate',
      startDirection: this.direction,
      endDirection: (this.direction + delta + 4) % 4, // Add 4 to handle negative values
      deltaDirection: delta
    });
  }
  
  // Update movement animation
  update(deltaTime) {
    if (!this.isMoving && this.commandBuffer.length > 0) {
      // Process commands with validation
      this.processCommandBuffer();
    }
    
    if (this.isMoving) {
      // Update move progress
      const frameTime = GAME_CONSTANTS.MOVE_DURATION / GAME_CONSTANTS.MOVE_FRAMES;
      this.moveProgress += deltaTime / frameTime;
      
      if (this.moveProgress >= GAME_CONSTANTS.MOVE_FRAMES) {
        // Finish move
        this.finishMove();
      }
    }
  }
  
  // Process command buffer with validation
  processCommandBuffer() {
    while (this.commandBuffer.length > 0 && !this.isMoving) {
      const command = this.commandBuffer[0]; // Peek at first command
      
      // Validate and execute command
      if (this.validateAndExecuteCommand(command)) {
        this.commandBuffer.shift(); // Remove validated command
      } else {
        // Command is invalid, remove it and continue
        this.commandBuffer.shift();
      }
    }
  }
  
  // Validate and execute a command
  validateAndExecuteCommand(command) {
    if (command.type === 'move') {
      // Calculate new position based on current position and direction
      let dx, dy;
      const angle = directionToAngle(this.direction);
      if (command.direction === 'forward') {
        dx = Math.round(Math.cos(angle));
        dy = Math.round(Math.sin(angle));
      } else if (command.direction === 'backward') {
        dx = -Math.round(Math.cos(angle));
        dy = -Math.round(Math.sin(angle));
      } else if (command.direction === 'left') {
        // Strafe left is 90 degrees counter-clockwise from current direction
        const strafeAngle = directionToAngle((this.direction + 3) % 4);
        dx = Math.round(Math.cos(strafeAngle));
        dy = Math.round(Math.sin(strafeAngle));
      } else if (command.direction === 'right') {
        // Strafe right is 90 degrees clockwise from current direction
        const strafeAngle = directionToAngle((this.direction + 1) % 4);
        dx = Math.round(Math.cos(strafeAngle));
        dy = Math.round(Math.sin(strafeAngle));
      }
      
      const newX = this.x + dx;
      const newY = this.y + dy;
      
      // Check if move is valid (not into a wall, thin wall, or out of bounds)
      if (this.isMoveValid(this.x, this.y, newX, newY)) {
        // Update command with validated dx/dy and start move
        const validatedCommand = {
          ...command,
          dx: dx,
          dy: dy
        };
        this.startMove(validatedCommand);
        return true;
      }
      return false; // Invalid move
    } else {
      // For rotation commands, just execute them
      this.startMove(command);
      return true;
    }
  }
  
  // Start a move
  startMove(command) {
    this.isMoving = true;
    this.moveProgress = 0;
    this.currentMove = command;
  }
  
  // Finish a move
  finishMove() {
    // Apply final position/rotation
    if (this.currentMove) {
      switch (this.currentMove.type) {
        case 'move':
          this.x += this.currentMove.dx;
          this.y += this.currentMove.dy;
          break;
        case 'rotate':
          this.direction = this.currentMove.endDirection;
          // Normalize direction
          this.direction = (this.direction + 4) % 4;
          break;
      }
    }
    
    // Reset move state
    this.isMoving = false;
    this.moveProgress = 0;
    this.currentMove = null;
  }
}

export default Player;