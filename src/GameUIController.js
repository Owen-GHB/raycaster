// Game coordinator

import { Engine } from './engine/index.js';
import Renderer from './renderer.js';
import PreRender from './prerender.js';
import TextureManager from './TextureManager.js';
import Minimap from './Minimap.js';
import { GAME_CONSTANTS } from './constants.js';
import { 
  directionToAngle, 
  angleToDirection,
  isAnimationComplete,
  getAnimationProgressFactor,
  getMoveProgress,
  getCurrentFrame,
  interpolateAngle
} from './utils.js';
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
      console.log("All textures loaded, updating renderer");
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
    
    // Field of view
    this.FOV = GAME_CONSTANTS.FOV;
    
    // Raycasting settings
    this.precision = GAME_CONSTANTS.PRECISION;
    
    // Command queue for sequential processing
    this.commandQueue = [];
    
    // Animation state
    this.isAnimating = false;
    this.currentAnimation = null;
    this.animationProgress = 0;
    
    // Store the current player state for animation interpolation
    const initialPlayerState = this.engine.getPlayerPosition();
    this.currentPlayerState = { ...initialPlayerState };
    this.targetPlayerState = { ...initialPlayerState };
    this.animationType = null;
    
    // Cached object for interpolated player state to avoid garbage collection
    this.cachedInterpolatedState = { x: 0, y: 0, direction: 0 };
  }
  
  // Queue move forward command
  queueMoveForward() {
    this.commandQueue.push({ command: 'move', args: 'forward' });
    this.processNextCommand();
  }
  
  // Queue move backward command
  queueMoveBackward() {
    this.commandQueue.push({ command: 'move', args: 'backward' });
    this.processNextCommand();
  }
  
  // Queue turn left command
  queueTurnLeft() {
    this.commandQueue.push({ command: 'turn', args: 'left' });
    this.processNextCommand();
  }
  
  // Queue turn right command
  queueTurnRight() {
    this.commandQueue.push({ command: 'turn', args: 'right' });
    this.processNextCommand();
  }
  
  // Queue turn around command
  queueTurnAround() {
    this.commandQueue.push({ command: 'turn', args: 'around' });
    this.processNextCommand();
  }
  
  // Queue move left (strafe) command
  queueMoveLeft() {
    this.commandQueue.push({ command: 'move', args: 'left' });
    this.processNextCommand();
  }
  
  // Queue move right (strafe) command
  queueMoveRight() {
    this.commandQueue.push({ command: 'move', args: 'right' });
    this.processNextCommand();
  }
  
  // Process the next command in the queue
  processNextCommand() {
    // If we're already animating or there are no commands, do nothing
    if (this.isAnimating || this.commandQueue.length === 0) {
      return;
    }
    
    // Get the next command
    const command = this.commandQueue.shift();
    
    // Send command to engine and get response
    const response = this.engine.processCommand(command);
    
    // Handle response
    if (response.error) {
      // Continue processing next command
      this.processNextCommand();
      return;
    }
    
    // If we have a valid move with animations, start them
    if (response.validMove && response.animations && response.animations.length > 0) {
      this.startAnimation(response);
    } else {
      // No animation needed, process next command immediately
      this.processNextCommand();
    }
  }
  
  // Start animation based on engine response
  startAnimation(response) {
    this.isAnimating = true;
    this.animationProgress = 0;
    
    // Create animation object that the renderer expects
    if (response.animations && response.animations.length > 0) {
      const anim = response.animations[0];
      if (anim.type === 'move') {
        // For movement, calculate dx/dy as the delta from start to target position
        const startX = response.stateUpdate.player.x;
        const startY = response.stateUpdate.player.y;
        const targetX = anim.targetX;
        const targetY = anim.targetY;
        const dx = targetX - startX;
        const dy = targetY - startY;
        
        this.currentAnimation = {
          type: 'move',
          dx: dx,
          dy: dy
        };
      } else if (anim.type === 'turn') {
        // For rotation, we need start and end directions
        // Also compute the final angle to avoid double interpolation
        const startAngle = directionToAngle(response.stateUpdate.player.direction);
        const endAngle = directionToAngle(anim.targetDirection);
        
        this.currentAnimation = {
          type: 'rotate',
          startDirection: response.stateUpdate.player.direction, // Use old direction
          endDirection: anim.targetDirection, // Direction after animation completes
          finalAngle: endAngle // Pass the final angle to avoid re-interpolation
        };
      }
    }
    
    // Store current and target states for interpolation
    this.currentPlayerState = response.stateUpdate.player; // Use old state from engine
    this.targetPlayerState = {
      x: this.engine.getPlayerPosition().x, // Get current state from engine
      y: this.engine.getPlayerPosition().y,
      direction: this.engine.getPlayerPosition().direction
    };
    this.animationType = response.animations && response.animations.length > 0 ? response.animations[0].type : null;
    
    this.processNextCommand();
  }
  
  // Update animation state
  update(deltaTime) {
    if (!this.isAnimating) {
      return;
    }
    
    // Update animation progress (deltaTime is in seconds)
    this.animationProgress += deltaTime;
    
    // Check if animation is complete
    if (isAnimationComplete(this.animationProgress, GAME_CONSTANTS.MOVE_DURATION)) {
      this.finishAnimation();
    }
  }
  
  // Get interpolated player state for rendering
  getInterpolatedPlayerState() {
    if (!this.isAnimating) {
      return this.targetPlayerState;
    }
    
    // Calculate interpolation factor (0 to 1)
    const progress = getAnimationProgressFactor(this.animationProgress, GAME_CONSTANTS.MOVE_DURATION);
    
    // For rotation, we need to handle angle interpolation correctly
    if (this.animationType === 'turn') {
      // Convert directions to angles
      const fromAngle = directionToAngle(this.currentPlayerState.direction);
      const toAngle = directionToAngle(this.targetPlayerState.direction);
      
      // Handle angle interpolation across the 0/2π boundary
      const interpolatedAngle = interpolateAngle(fromAngle, toAngle, progress);
      
      // Store the interpolated angle in the animation object for the renderer
      if (this.currentAnimation && this.currentAnimation.type === 'rotate') {
        this.currentAnimation.interpolatedAngle = interpolatedAngle;
      }

      // Also store the interpolated angle index for the renderer
      if (this.currentAnimation && this.currentAnimation.type === 'rotate') {
        this.currentAnimation.interpolatedAngleIndex = TrigTables.radiansToAngleIndex(interpolatedAngle);
      }
      
      // Convert back to direction for the player state (but the renderer will use the actual angle)
      // Update cached object with interpolated values
      this.cachedInterpolatedState.x = this.targetPlayerState.x;
      this.cachedInterpolatedState.y = this.targetPlayerState.y;
      this.cachedInterpolatedState.direction = angleToDirection(interpolatedAngle);
      
      return this.cachedInterpolatedState;
    }
    
    // For movement, interpolate position
    const interpolatedX = this.currentPlayerState.x + (this.targetPlayerState.x - this.currentPlayerState.x) * progress;
    const interpolatedY = this.currentPlayerState.y + (this.targetPlayerState.y - this.currentPlayerState.y) * progress;
    
    // Ensure coordinates stay within valid bounds
    // Update cached object with interpolated values
    this.cachedInterpolatedState.x = interpolatedX;
    this.cachedInterpolatedState.y = interpolatedY;
    this.cachedInterpolatedState.direction = this.currentPlayerState.direction;
    
    return this.cachedInterpolatedState;
  }
  
  // Finish animation and process next command
  finishAnimation() {
    this.isAnimating = false;
    this.currentAnimation = null;
    this.animationProgress = 0;
    this.animationType = null;
    
    // Update current player state to match target (get current state from engine)
    this.currentPlayerState = {
      x: this.engine.getPlayerPosition().x,
      y: this.engine.getPlayerPosition().y,
      direction: this.engine.getPlayerPosition().direction
    };
    this.targetPlayerState = { ...this.currentPlayerState };
    
    // Process next command
    this.processNextCommand();
  }
  
  // Render the scene
  render(ctx) {
    // For movement animations, pass the start position to the renderer
    // For rotation animations or when not animating, pass the interpolated position
    let renderX, renderY, renderDirection;
    
    if (this.isAnimating && this.animationType === 'move') {
      // For movement animations, pass the start position
      renderX = this.currentPlayerState.x;
      renderY = this.currentPlayerState.y;
      renderDirection = this.currentPlayerState.direction;
    } else {
      // For rotation animations or when not animating, pass the interpolated position
      const playerState = this.getInterpolatedPlayerState();
      renderX = playerState.x;
      renderY = playerState.y;
      renderDirection = playerState.direction;
    }
    
    // Convert animation progress to the format expected by the renderer
    const moveProgress = getMoveProgress(this.animationProgress, GAME_CONSTANTS.MOVE_FRAMES, GAME_CONSTANTS.MOVE_DURATION);
    
    this.renderer.render(
      ctx,
      renderX,
      renderY,
      renderDirection,
      this.isAnimating,
      this.currentAnimation,
      moveProgress
    );
  }
  
  // Render minimap
  renderMinimap(ctx) {
    // For movement animations, pass the start position to the minimap
    // For rotation animations or when not animating, pass the interpolated position
    let renderX, renderY, renderDirection;
    
    if (this.isAnimating && this.animationType === 'move') {
      // For movement animations, pass the start position
      renderX = this.currentPlayerState.x;
      renderY = this.currentPlayerState.y;
      renderDirection = this.currentPlayerState.direction;
    } else {
      // For rotation animations or when not animating, pass the interpolated position
      const playerState = this.getInterpolatedPlayerState();
      renderX = playerState.x;
      renderY = playerState.y;
      renderDirection = playerState.direction;
    }
    
    // Convert animation progress to the format expected by the minimap
    const currentFrame = getCurrentFrame(this.animationProgress, GAME_CONSTANTS.MOVE_FRAMES, GAME_CONSTANTS.MOVE_DURATION);    
    
    this.minimap.render(
      ctx,
      renderX,
      renderY,
      renderDirection,
      this.isAnimating,
      this.currentAnimation,
      currentFrame
    );
  }
  
  // Get player position for external use if needed
  getPlayerPosition() {
    return this.engine.getPlayerPosition();
  }
}

export default GameUIController;