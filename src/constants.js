// Game constants

export const GAME_CONSTANTS = {
  // Movement animation settings
  MOVE_DURATION: 0.2, // seconds
  MOVE_FRAMES: 12,
  
  // Field of view
  FOV: Math.PI / 3, // 60 degrees
  
  // Raycasting settings
  PRECISION: 64, // Number of rays
  EXPLOSION_FACTOR: 64, // Grid explosion factor for thin walls
  
  // Collision settings
  COLLISION_MARGIN: 0.15,
  FRONT_STOP_DISTANCE: 0.3, // Front-stop distance to prevent zero-distance wall issues
  
  // Rotation settings
  ROTATION_ANGLE: Math.PI / 2, // 90 degrees
  
  // Floor/Ceiling texturing
  TEX_SIZE: 400, // Floor texture size (400x400)
  FLAT_TEX_SCALE: 400 / 64, // Texture scale (TEX_SIZE / EXPLOSION_FACTOR)
  EYE_HEIGHT: 0.5, // Camera height relative to sector height

  // Floor texture movement
  FLOOR_MOVE_SPEED: 0.5, // Speed of floor texture movement
};