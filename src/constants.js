// Game constants

export const GAME_CONSTANTS = {
  // Movement animation settings
  MOVE_DURATION: 0.2, // seconds (reverted to original speed)
  MOVE_FRAMES: 12,
  
  // Field of view
  FOV: Math.PI / 3,
  
  // Raycasting settings
  PRECISION: 64, // Number of rays
  EXPLOSION_FACTOR: 64, // Grid explosion factor for thin walls
  
  // Collision settings
  COLLISION_MARGIN: 0.15,
  FRONT_STOP_DISTANCE: 0.3, // Front-stop distance to prevent zero-distance wall issues
  
  // Rotation settings
  ROTATION_ANGLE: Math.PI / 2, // 90 degrees
};