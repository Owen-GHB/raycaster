// Game constants
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const MOVE_DURATION = 0.3; // seconds

export const GAME_CONSTANTS = {
  // Movement animation settings
  MOVE_DURATION: MOVE_DURATION, // seconds
  MOVE_FRAMES: Math.floor(60/MOVE_DURATION), // frames (assuming 60 FPS)
  
  // Field of view
  FOV: Math.atan(4/3), // Max FoV that avoids flat-wall artifacts
  
  // Raycasting settings
  EXPLOSION_FACTOR: 64, // Grid explosion factor for thin walls
  
  // Collision settings
  COLLISION_MARGIN: 0.0, // Set to positive for FoV > arctan(4/3)
  FRONT_STOP_DISTANCE: 0.45, // Front-stop distance to prevent zero-distance wall issues
  
  // Rotation settings
  ROTATION_ANGLE: Math.PI / 2, // 90 degrees
  
  // Floor/Ceiling texturing
  TEX_SIZE: 512, // Floor texture size (512x512)
  FLAT_TEX_SCALE: 512 / 64, // Texture scale (TEX_SIZE / EXPLOSION_FACTOR)
  EYE_HEIGHT: 1, // Camera height relative to sector height

  // Canvas dimensions
  CANVAS_WIDTH: CANVAS_WIDTH,
  CANVAS_HEIGHT: CANVAS_HEIGHT,

  ROW_SKIP: CANVAS_HEIGHT/30
};