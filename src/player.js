// Player state and physics

import { grid, horizontalWalls, verticalWalls } from './map.js';
import { GAME_CONSTANTS } from './constants.js';

// Use the explosion factor from constants
const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;

class Player {
  constructor() {
    // Player position (grid-based) - now in exploded grid coordinates
    this.x = 1 * EXPLOSION_FACTOR;
    this.y = 1 * EXPLOSION_FACTOR;
    this.angle = 0; // 0 = east, Math.PI/2 = south, Math.PI = west, 3*Math.PI/2 = north
    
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
    return x >= 0 && x < grid.length && y >= 0 && y < grid[0].length;
  }
  
  // Check if a position with margin is valid (not inside a wall)
  isPositionValidWithMargin(x, y) {
    // Check the four corners of the margin box
    const halfMargin = (GAME_CONSTANTS.COLLISION_MARGIN * EXPLOSION_FACTOR) / 2;
    const corners = [
      { x: x - halfMargin, y: y - halfMargin },  // top-left
      { x: x + halfMargin, y: y - halfMargin },  // top-right
      { x: x - halfMargin, y: y + halfMargin },  // bottom-left
      { x: x + halfMargin, y: y + halfMargin }   // bottom-right
    ];
    
    // Check if any corner is inside a wall or out of bounds
    for (const corner of corners) {
      const mapX = Math.floor(corner.x);
      const mapY = Math.floor(corner.y);
      // Treat out of bounds as walls
      if (!this.isInBounds(mapX, mapY) || grid[mapX][mapY] > 0) {
        return false;
      }
    }
    
    return true;
  }
  
  // Queue move forward command
  queueMoveForward() {
    this.commandBuffer.push({
      type: 'move',
      dx: Math.round(Math.cos(this.angle)) * EXPLOSION_FACTOR,
      dy: Math.round(Math.sin(this.angle)) * EXPLOSION_FACTOR,
      direction: 'forward'
    });
  }
  
  // Queue move backward command
  queueMoveBackward() {
    this.commandBuffer.push({
      type: 'move',
      dx: -Math.round(Math.cos(this.angle)) * EXPLOSION_FACTOR,
      dy: -Math.round(Math.sin(this.angle)) * EXPLOSION_FACTOR,
      direction: 'backward'
    });
  }
  
  // Queue turn left command
  queueTurnLeft() {
    this.commandBuffer.push({
      type: 'rotate',
      startAngle: this.angle,
      endAngle: this.angle - GAME_CONSTANTS.ROTATION_ANGLE,
      deltaAngle: -GAME_CONSTANTS.ROTATION_ANGLE
    });
  }
  
  // Queue turn right command
  queueTurnRight() {
    this.commandBuffer.push({
      type: 'rotate',
      startAngle: this.angle,
      endAngle: this.angle + GAME_CONSTANTS.ROTATION_ANGLE,
      deltaAngle: GAME_CONSTANTS.ROTATION_ANGLE
    });
  }
  
  // Queue turn around command
  queueTurnAround() {
    // 50/50 chance of turning clockwise or counter-clockwise
    const delta = Math.random() < 0.5 ? Math.PI : -Math.PI;
    
    this.commandBuffer.push({
      type: 'rotate',
      startAngle: this.angle,
      endAngle: this.angle + delta,
      deltaAngle: delta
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
      // Calculate new position based on current position and angle
      let dx, dy;
      if (command.direction === 'forward') {
        dx = Math.round(Math.cos(this.angle)) * EXPLOSION_FACTOR;
        dy = Math.round(Math.sin(this.angle)) * EXPLOSION_FACTOR;
      } else { // backward
        dx = -Math.round(Math.cos(this.angle)) * EXPLOSION_FACTOR;
        dy = -Math.round(Math.sin(this.angle)) * EXPLOSION_FACTOR;
      }
      
      const newX = this.x + dx;
      const newY = this.y + dy;
      
      // Check if move is valid (considering walls)
      // Center the player within the exploded cell
      const currentCenterX = this.x + (EXPLOSION_FACTOR / 2);
      const currentCenterY = this.y + (EXPLOSION_FACTOR / 2);
      const newCenterX = newX + (EXPLOSION_FACTOR / 2);
      const newCenterY = newY + (EXPLOSION_FACTOR / 2);
      
      if (this.isPositionValidWithMargin(newCenterX, newCenterY)) {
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
          this.angle = this.currentMove.endAngle;
          // Normalize angle
          this.angle = this.angle % (2 * Math.PI);
          if (this.angle < 0) this.angle += 2 * Math.PI;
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