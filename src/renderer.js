// Rendering logic for the raycaster

import { GAME_CONSTANTS } from './constants.js';
import Raycaster from './raycaster.js';
import { directionToAngle } from './utils.js';

// Use the explosion factor from constants
const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;

class Renderer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Initialize trigonometric lookup tables in Raycaster
    Raycaster.initializeTrigTables(width);
    
    // Precomputed row distance table for floor/ceiling rendering
    this.rowDistance = new Float32Array(Math.floor(height / 2));
    this.initializeRowDistanceTable();
    
    // Textures
    this.wallTexture = null;
    this.floorTexture = null;
    this.textureLoaded = false;
    this.floorTextureLoaded = false;
    this.loadTextures();
  }
  
  // Initialize row distance table for floor/ceiling rendering
  initializeRowDistanceTable() {
    const halfHeight = Math.floor(this.height / 2);
    const eyeHeight = GAME_CONSTANTS.EYE_HEIGHT;
    
    // Precompute row distances for floor rows (y from H/2 to H-1)
    for (let y = 0; y < halfHeight; y++) {
      const denom = 2 * (y + halfHeight) - this.height; // floor rows H/2 … H-1
      if (denom !== 0) { // Skip division by zero at horizon
        this.rowDistance[y] = (eyeHeight * this.height) / denom;
      }
    }
  }
  
  // Load textures
  loadTextures() {
    // Load wall texture
    this.wallTexture = new Image();
    this.wallTexture.src = './wall.png';
    
    // Set flag when wall texture is loaded
    this.wallTexture.onload = () => {
      this.textureLoaded = true;
    };
    
    // Handle wall texture loading errors
    this.wallTexture.onerror = () => {
      console.error('Failed to load wall texture');
      this.textureLoaded = false;
    };
    
    // Load floor texture
    this.floorTexture = new Image();
    this.floorTexture.src = './floor.png';
    
    // Set flag when floor texture is loaded
    this.floorTexture.onload = () => {
      this.floorTextureLoaded = true;
    };
    
    // Handle floor texture loading errors
    this.floorTexture.onerror = () => {
      console.error('Failed to load floor texture');
      this.floorTextureLoaded = false;
    };
  }
  
  // Render the scene
  render(ctx, playerX, playerY, playerDirection, isMoving, currentMove, moveProgress) {
    // Convert player coordinates from original to exploded grid for raycasting
    const explodedPlayerX = playerX * EXPLOSION_FACTOR;
    const explodedPlayerY = playerY * EXPLOSION_FACTOR;
    
    // Convert direction to angle for raycasting
    const playerAngle = directionToAngle(playerDirection);
    
    // If moving, adjust movement deltas to exploded coordinates
    let adjustedCurrentMove = currentMove;
    if (isMoving && currentMove && currentMove.type === 'move') {
      adjustedCurrentMove = {
        ...currentMove,
        dx: currentMove.dx * EXPLOSION_FACTOR,
        dy: currentMove.dy * EXPLOSION_FACTOR
      };
    }

    // If moving, calculate intermediate angle
    let actualAngle = playerAngle;
    if (isMoving && currentMove && currentMove.type === 'rotate') {
      // Check if we have a pre-computed interpolated angle
      if (currentMove.interpolatedAngle !== undefined) {
        // Use the pre-computed angle to avoid double interpolation
        actualAngle = currentMove.interpolatedAngle;
      } else {
        // Fall back to the original interpolation logic
        const p = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
        // Convert start and end directions to angles for interpolation
        const startAngle = directionToAngle(currentMove.startDirection);
        const endAngle = directionToAngle(currentMove.endDirection);
        // Handle angle interpolation across the 0/2π boundary
        let deltaAngle = endAngle - startAngle;
        if (deltaAngle > Math.PI) deltaAngle -= 2 * Math.PI;
        if (deltaAngle < -Math.PI) deltaAngle += 2 * Math.PI;
        actualAngle = startAngle + deltaAngle * p;
      }
    }

    // Draw ceiling and floor
    ctx.fillStyle = '#1b1b1bff';
    ctx.fillRect(0, 0, this.width, this.height / 2);
    
    ctx.fillStyle = '#404040ff';
    ctx.fillRect(0, this.height / 2, this.width, this.height / 2);
    
    // Cast rays and draw walls
    for (let x = 0; x < this.width; x++) {
      // Calculate ray angle using the (possibly interpolated) player angle
      const rayAngle = actualAngle - GAME_CONSTANTS.FOV / 2 + (x / this.width) * GAME_CONSTANTS.FOV;
      
      // Cast ray with movement interpolation (pass column index instead of angle)
      const ray = Raycaster.castRay(explodedPlayerX, explodedPlayerY, actualAngle, x, isMoving, adjustedCurrentMove, moveProgress);
      
      // Avoid division by zero or very small numbers
      if (ray.distance <= 0.001) continue;
      
      // Calculate wall height - scaled by explosion factor to maintain visual proportions
      const wallHeight = Math.min(this.height, (this.height / ray.distance) * EXPLOSION_FACTOR);
      
      // Calculate wall top and bottom positions
      const wallTop = (this.height - wallHeight) / 2;
      
      // Texture mapping
      if (this.textureLoaded && this.wallTexture) {
        // Calculate texture coordinate
        let texX = Math.floor(ray.wallX * this.wallTexture.width);
        if ((ray.side === 0 && Math.cos(rayAngle) > 0) || 
            (ray.side === 1 && Math.sin(rayAngle) < 0)) {
          texX = this.wallTexture.width - texX - 1;
        }
        
        // Draw the wall slice with texture
        const sliceHeight = Math.min(this.height, wallHeight);
        
        // For thin walls, we adjust the width to make them visually thinner
        let drawWidth = 1;
        
        ctx.drawImage(
          this.wallTexture,
          texX, 0, 1, this.wallTexture.height,
          x, wallTop, drawWidth, sliceHeight
        );
        
        // Darken side walls for depth effect
        if (ray.side === 1) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          ctx.fillRect(x, wallTop, drawWidth, sliceHeight);
        }
      } else {
        // Fallback to solid color if texture isn't loaded
        // Scale wall height by explosion factor to maintain visual proportions
        const scaledWallHeight = Math.min(this.height, (this.height / ray.distance) * EXPLOSION_FACTOR);
        const scaledWallTop = (this.height - scaledWallHeight) / 2;
        
        // For thin walls, we use a different color to distinguish them
        let wallColor = ray.side === 0 ? '#e74c3c' : '#c0392b';
        if (ray.isThinWall) {
          wallColor = ray.side === 0 ? '#3498db' : '#2980b9'; // Blue for thin walls
        }
        
        ctx.fillStyle = wallColor;
        ctx.fillRect(x, scaledWallTop, 1, scaledWallHeight);
      }
    }
  }
}

export default Renderer;