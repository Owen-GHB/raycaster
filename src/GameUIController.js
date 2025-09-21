// Game coordinator

import { Engine } from './engine/index.js';
import Renderer from './renderer.js';
import PreRender from './prerender.js';
import TextureManager from './TextureManager.js';
import Minimap from './Minimap.js';
import CommandProcessor from './CommandProcessor.js';
import AnimationManager from './AnimationManager.js';
import { GAME_CONSTANTS } from './constants.js';
import { TrigTables } from './trigTables.js';

class GameUIController {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Initialize engine
    this.engine = new Engine();
    
    // Initialize prerender module
    this.prerender = new PreRender(width, height);
    
    // Store precomputed data as a property
    this.precomputedData = this.prerender.getPrecomputedData();
    
    // Initialize texture manager with callback to update renderer
    this.textureManager = new TextureManager(() => {
      this.renderer.updateTextureData(this.textureManager.getTextureData());
    });
    
    // Store initial texture data as a property
    this.textureData = this.textureManager.getTextureData();
    
    // Initialize renderer with precomputed data and initial texture data
    this.renderer = new Renderer(this.precomputedData, this.textureData);
    
    // Load textures
    this.textureManager.loadTextures();
    
    // Initialize minimap
    this.minimap = new Minimap(140, 140);
    
    // Initialize command processor
    this.commandProcessor = new CommandProcessor(this.engine, (response) => {
      // Handle response from command processing
      if (response.validMove && response.animations && response.animations.length > 0) {
        this.animationManager.startAnimation(response);
      }
    });
    
    // Initialize animation manager
    this.animationManager = new AnimationManager(this.engine);
  }
  
  // Queue move forward command
  queueMoveForward() {
    this.commandProcessor.queueMoveForward();
  }
  
  // Queue move backward command
  queueMoveBackward() {
    this.commandProcessor.queueMoveBackward();
  }
  
  // Queue turn left command
  queueTurnLeft() {
    this.commandProcessor.queueTurnLeft();
  }
  
  // Queue turn right command
  queueTurnRight() {
    this.commandProcessor.queueTurnRight();
  }
  
  // Queue turn around command
  queueTurnAround() {
    this.commandProcessor.queueTurnAround();
  }
  
  // Queue move left (strafe) command
  queueMoveLeft() {
    this.commandProcessor.queueMoveLeft();
  }
  
  // Queue move right (strafe) command
  queueMoveRight() {
    this.commandProcessor.queueMoveRight();
  }
  
  // Process the next command in the queue
  processNextCommand() {
    this.commandProcessor.processNextCommand();
  }
  
  // Start animation based on engine response
  startAnimation(response) {
    this.animationManager.startAnimation(response);
  }
  
  // Update animation state
  update(deltaTime) {
    return this.animationManager.update(deltaTime);
  }
  
  // Get interpolated player state for rendering
  getInterpolatedPlayerState() {
    return this.animationManager.getInterpolatedPlayerState();
  }
  
  // Finish animation and process next command
  finishAnimation() {
    this.animationManager.finishAnimation();
    this.processNextCommand();
  }
  
  // Render the scene
  render(ctx) {
    // Get player angle index from animation manager
    const playerAngleIndex = this.animationManager.getPlayerAngleIndex();
    
    // Get coordinates from animation manager
    const coords = this.animationManager.getFloorCoordinates();
    const { floorX, floorY, explodedPlayerX, explodedPlayerY } = coords;
    
    this.renderer.render(
      ctx,
      floorX,
      floorY,
      explodedPlayerX,
      explodedPlayerY,
      playerAngleIndex
    );
  }
  
  // Render minimap
  renderMinimap(ctx) {
    // Get the interpolated player state for rendering
    const playerState = this.animationManager.getInterpolatedPlayerState();
    const renderX = playerState.x;
    const renderY = playerState.y;
    const renderDirection = playerState.direction;
    
    // Get player angle index from animation manager
    const playerAngleIndex = this.animationManager.getPlayerAngleIndex();
    
    this.minimap.render(
      ctx,
      renderX,
      renderY,
      playerAngleIndex
    );
  }
  
  // Get player position for external use if needed
  getPlayerPosition() {
    return this.engine.getPlayerPosition();
  }
}

export default GameUIController;