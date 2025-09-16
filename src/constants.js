// Game constants

export const GAME_CONSTANTS = {
  // Movement animation settings
  MOVE_DURATION: 0.4, // seconds
  MOVE_FRAMES: 25,
  
  // Field of view
  FOV: Math.PI / 3, // 60 degrees
  
  // Raycasting settings
  PRECISION: 64, // Number of rays
  EXPLOSION_FACTOR: 16, // Grid explosion factor for thin walls
  
  // Collision settings
  COLLISION_MARGIN: 0.2,
  FRONT_STOP_DISTANCE: 0.28, // Front-stop distance to prevent zero-distance wall issues
  
  // Rotation settings
  ROTATION_ANGLE: Math.PI / 2, // 90 degrees
};