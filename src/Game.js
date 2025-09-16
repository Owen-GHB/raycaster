// Game coordinator

import Player from './player.js';
import Renderer from './renderer.js';
import Minimap from './Minimap.js';
import { GAME_CONSTANTS } from './constants.js';

class Game {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Initialize player
    this.player = new Player();
    
    // Initialize renderer
    this.renderer = new Renderer(width, height);
    
    // Initialize minimap
    this.minimap = new Minimap(140, 140);
    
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
      this.player.direction,
      this.player.isMoving,
      this.player.currentMove,
      this.player.moveProgress
    );
  }
  
  // Render minimap
  renderMinimap(ctx) {
    this.minimap.render(
      ctx,
      this.player.x,
      this.player.y,
      this.player.direction,
      this.player.isMoving,
      this.player.currentMove,
      this.player.moveProgress
    );
  }
  
  // Get player position for external use if needed
  getPlayerPosition() {
    return {
      x: this.player.x,
      y: this.player.y,
      direction: this.player.direction
    };
  }
}

export default Game;