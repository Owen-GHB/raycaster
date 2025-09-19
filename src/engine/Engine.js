// Engine class that encapsulates all game logic
import Player from './player.js';
import { originalGrid, originalHorizontalWalls, originalVerticalWalls } from './map.js';
import { GAME_CONSTANTS } from '../constants.js';

export class Engine {
  constructor() {
    // Initialize player
    this.player = new Player();
    
    // Store map data for collision detection
    this.map = {
      grid: originalGrid,
      horizontalWalls: originalHorizontalWalls,
      verticalWalls: originalVerticalWalls
    };
  }
  
  // Process a command and return state information
  processCommand(command) {
    // Validate command format
    if (!command || !command.command) {
      return { error: 'Invalid command format' };
    }
    
    // Process command based on type
    switch (command.command) {
      case 'move':
        return this.processMoveCommand(command.args);
      case 'turn':
        return this.processTurnCommand(command.args);
      default:
        return { error: `Unknown command: ${command.command}` };
    }
  }
  
  // Process move command
  processMoveCommand(direction) {
    // Store current position for comparison
    const oldX = this.player.x;
    const oldY = this.player.y;
    const oldDirection = this.player.direction;
    
    // Execute the move command directly
    let success = false;
    switch (direction) {
      case 'forward':
        success = this.player.moveForward();
        break;
      case 'backward':
        success = this.player.moveBackward();
        break;
      case 'left':
        success = this.player.moveLeft();
        break;
      case 'right':
        success = this.player.moveRight();
        break;
      default:
        return { error: `Invalid move direction: ${direction}` };
    }
    
    // Check if position actually changed
    const positionChanged = (this.player.x !== oldX) || (this.player.y !== oldY);
    
    // Return state information
    return {
      stateUpdate: {
        player: {
          x: oldX, // Return OLD position for animation start
          y: oldY,
          direction: oldDirection
        }
      },
      animations: success ? 
        [{ type: 'move', direction: direction, targetX: this.player.x, targetY: this.player.y }] : 
        [],
      validMove: success
    };
  }
  
  // Process turn command
  processTurnCommand(direction) {
    // Store current direction for comparison
    const oldDirection = this.player.direction;
    
    // Execute the turn command directly
    let success = false;
    switch (direction) {
      case 'left':
        success = this.player.turnLeft();
        break;
      case 'right':
        success = this.player.turnRight();
        break;
      case 'around':
        success = this.player.turnAround();
        break;
      default:
        return { error: `Invalid turn direction: ${direction}` };
    }
    
    // Check if direction actually changed
    const directionChanged = this.player.direction !== oldDirection;
    
    // Return state information
    return {
      stateUpdate: {
        player: {
          x: this.player.x,
          y: this.player.y,
          direction: oldDirection // Return OLD direction for animation start
        }
      },
      animations: success ? 
        [{ type: 'turn', direction: direction, targetDirection: this.player.direction }] : 
        [],
      validMove: success
    };
  }
  
  // Get current player position (for initial UI setup)
  getPlayerPosition() {
    return {
      x: this.player.x,
      y: this.player.y,
      direction: this.player.direction
    };
  }
}