// Utility functions
import { GAME_CONSTANTS } from './constants.js';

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

// Utility function to load a texture with common setup
export function loadTexture(src, onLoadCallback) {
  const texture = new Image();
  texture.onload = () => {
    onLoadCallback(texture);
  };
  
  texture.onerror = () => {
    console.error(`Failed to load texture: ${src}`);
  };
  
  texture.src = src;
  return texture;
}

// Utility function to setup texture properties
export function setupTextureProperties(texture) {
  const texWidth = texture.width;
  const texHeight = texture.height;
  
  const texWidthMask = texWidth - 1;
  const texHeightMask = texHeight - 1;
  
  const texIsPowerOfTwo = (texWidth & texWidthMask) === 0 && (texHeight & texHeightMask) === 0;
  
  return {
    texWidth,
    texHeight,
    texWidthMask,
    texHeightMask,
    texIsPowerOfTwo
  };
}

// Utility function to create sampling functions
export function createSamplingFunctions(isPowerOfTwo, widthMask, heightMask, width, height) {
  const sampleX = isPowerOfTwo ?
      (x) => x & widthMask :
      (x) => x % width;
  
  const sampleY = isPowerOfTwo ?
      (y) => y & heightMask :
      (y) => y % height;
  
  return { sampleX, sampleY };
}

// Utility function to setup texture rendering data
export function setupTextureRendering(texture) {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = texture.width;
  texCanvas.height = texture.height;
  const texCtx = texCanvas.getContext('2d');
  texCtx.drawImage(texture, 0, 0);
  const imageData = texCtx.getImageData(0, 0, texCanvas.width, texCanvas.height);
  const textureData = imageData.data;
  const textureData32 = new Uint32Array(textureData.buffer);
  
  return {
    textureData,
    textureData32
  };
}

// Utility functions for animation progress calculations
export function isAnimationComplete(animationProgress, moveDuration) {
  return animationProgress >= moveDuration;
}

export function getAnimationProgressFactor(animationProgress, moveDuration) {
  return Math.min(animationProgress / moveDuration, 1);
}

export function getMoveProgress(animationProgress, moveFrames, moveDuration) {
  return animationProgress * moveFrames / moveDuration;
}

export function getCurrentFrame(animationProgress, moveFrames, moveDuration) {
  return Math.floor(animationProgress * moveFrames / moveDuration);
}

// Utility function for coordinate conversion
export function getPlayerCenterCoordinate(coordinate) {
  return coordinate + 0.5;
}

// Utility function for angle normalization in interpolation
export function normalizeAngleDelta(deltaAngle) {
  if (deltaAngle > Math.PI) deltaAngle -= 2 * Math.PI;
  if (deltaAngle < -Math.PI) deltaAngle += 2 * Math.PI;
  return deltaAngle;
}

// Utility function for angle interpolation
export function interpolateAngle(fromAngle, toAngle, progress) {
  let deltaAngle = toAngle - fromAngle;
  deltaAngle = normalizeAngleDelta(deltaAngle);
  return fromAngle + deltaAngle * progress;
}