// AnimationManager.js - Handles animation state and interpolation

import { GAME_CONSTANTS } from './constants.js';
import { 
  isAnimationComplete,
  getAnimationProgressFactor,
  getPlayerCenterCoordinate,
  interpolateAngle,
  directionToAngle,
  angleToDirection
} from './utils.js';
import { TrigTables } from './trigTables.js';

export class AnimationManager {
  constructor(engine) {
    this.engine = engine;
    
    // Animation state
    this.isAnimating = false;
    this.currentAnimation = null;
    this.animationProgress = 0;
    this.animationType = null;
    
    // Store the current player state for animation interpolation
    const initialPlayerState = this.engine.getPlayerPosition();
    this.currentPlayerState = { ...initialPlayerState };
    this.targetPlayerState = { ...initialPlayerState };
    
    // Cached object for interpolated player state to avoid garbage collection
    this.cachedInterpolatedState = { x: 0, y: 0, direction: 0 };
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
  }

  // Update animation state
  update(deltaTime) {
    if (!this.isAnimating) {
      return false; // No animation was running
    }

    // Update animation progress (deltaTime is in seconds)
    this.animationProgress += deltaTime;

    // Check if animation is complete
    if (isAnimationComplete(this.animationProgress, GAME_CONSTANTS.MOVE_DURATION)) {
      this.finishAnimation();
      return false; // Animation finished
    }
    
    return true; // Animation still running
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

  // Get player angle index for rendering
  getPlayerAngleIndex() {
    // For rotation animations, use the pre-computed interpolated angle index
    if (this.isAnimating && this.animationType === 'turn' && 
        this.currentAnimation && this.currentAnimation.interpolatedAngleIndex !== undefined) {
      return this.currentAnimation.interpolatedAngleIndex;
    } else {
      // For movement animations or when not animating, convert direction to angle index
      const playerState = this.getInterpolatedPlayerState();
      return TrigTables.directionToAngleIndex(playerState.direction);
    }
  }

  // Get floor coordinates for rendering
  getFloorCoordinates() {
    const playerState = this.getInterpolatedPlayerState();
    
    if (this.isAnimating && this.animationType === 'move' && this.currentAnimation) {
      // For movement animations, we need to calculate precise positions for both systems
      // Calculate progress factor (0 to 1)
      const progress = getAnimationProgressFactor(this.animationProgress, GAME_CONSTANTS.MOVE_DURATION);

      // For floor casting: use progress scaled by eye height for parallax effect
      const floorProgress = progress * GAME_CONSTANTS.EYE_HEIGHT;
      const floorX = getPlayerCenterCoordinate(this.currentPlayerState.x) + this.currentAnimation.dx * floorProgress;
      const floorY = getPlayerCenterCoordinate(this.currentPlayerState.y) + this.currentAnimation.dy * floorProgress;

      // For wall casting: use full-speed progress
      // Calculate base exploded coordinates and add centering offset
      const explodedPlayerX = (this.currentPlayerState.x + this.currentAnimation.dx * progress) * GAME_CONSTANTS.EXPLOSION_FACTOR + GAME_CONSTANTS.EXPLOSION_FACTOR / 2;
      const explodedPlayerY = (this.currentPlayerState.y + this.currentAnimation.dy * progress) * GAME_CONSTANTS.EXPLOSION_FACTOR + GAME_CONSTANTS.EXPLOSION_FACTOR / 2;

      return { floorX, floorY, explodedPlayerX, explodedPlayerY };
    } else {
      // For rotation animations or when not animating, use standard calculations
      const floorX = getPlayerCenterCoordinate(playerState.x);
      const floorY = getPlayerCenterCoordinate(playerState.y);

      // Convert player coordinates from original to exploded grid for raycasting
      // Calculate base exploded coordinates and add centering offset
      const explodedPlayerX = playerState.x * GAME_CONSTANTS.EXPLOSION_FACTOR + GAME_CONSTANTS.EXPLOSION_FACTOR / 2;
      const explodedPlayerY = playerState.y * GAME_CONSTANTS.EXPLOSION_FACTOR + GAME_CONSTANTS.EXPLOSION_FACTOR / 2;

      return { floorX, floorY, explodedPlayerX, explodedPlayerY };
    }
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
  }

  // Check if animation is currently running
  isAnimationRunning() {
    return this.isAnimating;
  }

  // Get current animation type
  getAnimationType() {
    return this.animationType;
  }

  // Get current animation object
  getCurrentAnimation() {
    return this.currentAnimation;
  }
}

export default AnimationManager;