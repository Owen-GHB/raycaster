// Game coordinator

import Player from './player.js';
import Renderer from './renderer.js';
import { GAME_CONSTANTS } from './constants.js';

class Game {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Initialize player
    this.player = new Player();
    
    // Initialize renderer
    this.renderer = new Renderer(width, height);
    
    // Field of view
    this.FOV = GAME_CONSTANTS.FOV;
    
    // Raycasting settings
    this.precision = GAME_CONSTANTS.PRECISION;
  }
  
  // Delegate to player methods
  queueMoveForward() {
    this.player.queueMoveForward();
  }
  
  queueMoveBackward() {
    this.player.queueMoveBackward();
  }
  
  queueTurnLeft() {
    this.player.queueTurnLeft();
  }
  
  queueTurnRight() {
    this.player.queueTurnRight();
  }
  
  queueTurnAround() {
    this.player.queueTurnAround();
  }
  
  // Update movement animation
  update(deltaTime) {
    this.player.update(deltaTime);
  }
  
  // Render the scene
  render(ctx) {
    this.renderer.render(
      ctx,
      this.player.x,
      this.player.y,
      this.player.angle,
      this.player.isMoving,
      this.player.currentMove,
      this.player.moveProgress
    );
  }
  
  // Render minimap
  renderMinimap(ctx, x, y, width, height) {
    this.renderer.renderMinimap(
      ctx,
      this.player.x,
      this.player.y,
      this.player.angle,
      this.player.isMoving,
      this.player.currentMove,
      this.player.moveProgress,
      x, y, width, height
    );
  }
  
  // Get player position for external use if needed
  getPlayerPosition() {
    return {
      x: this.player.x,
      y: this.player.y,
      angle: this.player.angle
    };
  }
}

export default Game;