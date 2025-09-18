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

    // Precompute constants for floor casting
    this.halfHeight = Math.floor(this.height / 2);
    
    // Preallocate canvas buffer for floor rendering (OPTIMIZATION)
    this.floorImageData = null;
    this.floorBuffer = null;
    this.textureData = null; // Will hold the floor texture pixel data
    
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

  // Call this after the floor texture loads
  setupFloorRendering() {
    if (this.floorTextureLoaded && this.floorTexture) {
      // 1. PREPARE TEXTURE DATA (Do this once)
      const texCanvas = document.createElement('canvas');
      texCanvas.width = this.floorTexture.width;
      texCanvas.height = this.floorTexture.height;
      const texCtx = texCanvas.getContext('2d');
      texCtx.drawImage(this.floorTexture, 0, 0);
      this.textureData = texCtx.getImageData(0, 0, texCanvas.width, texCanvas.height).data;

      // 2. PREALLOCATE CANVAS BUFFER
      this.floorImageData = new ImageData(this.width, this.height);
      this.floorBuffer = this.floorImageData.data;

      // Create 32-bit views for faster access
      this.floorBuffer32 = new Uint32Array(this.floorBuffer.buffer);
      this.textureData32 = new Uint32Array(this.textureData.buffer);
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
    
    this.floorTexture.onload = () => {
      this.floorTextureLoaded = true;
      this.setupFloorRendering(); // Initialize floor rendering after texture loads
    };
    
    // Handle floor texture loading errors
    this.floorTexture.onerror = () => {
      console.error('Failed to load floor texture');
      this.floorTextureLoaded = false;
    };
  }
  
  // Render the scene
  render(ctx, playerX, playerY, playerDirection, isMoving, currentMove, moveProgress) {
    // Start overall render timer
    const renderStart = performance.now();
    let floorStart, floorEnd, wallStart, wallEnd;

    const texWidth = this.floorTexture.width;
    const texHeight = this.floorTexture.height;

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
    
    // If moving, calculate intermediate position for floorcasting
    let floorX = playerX + 0.5;
    let floorY = playerY + 0.5;
    if (isMoving && currentMove && currentMove.type === 'move') {
      const p = GAME_CONSTANTS.FLOOR_MOVE_SPEED * moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
      floorX = playerX + 0.5 + currentMove.dx * p;
      floorY = playerY + 0.5 + currentMove.dy * p;
    }

    // Draw ceiling and floor
    // -- 1. CEILING (solid color for simplicity) --
    ctx.fillStyle = '#1b1b1bff';
    ctx.fillRect(0, 0, this.width, this.height / 2);
    // -- 2. FLOOR CASTING (PROPERLY OPTIMIZED - Horizontal Method) --
    floorStart = performance.now();

    if (this.floorTextureLoaded && this.floorTexture && this.floorBuffer) {
        // Precompute values needed ONCE
        const originalPlayerX = floorX;
        const originalPlayerY = floorY;
        const halfFov = GAME_CONSTANTS.FOV / 2;

        // PRECOMPUTE: Direction vectors for left and right edges of the screen
        // These are constant for the entire frame and based on player angle
        const cosLeftEdge = Math.cos(actualAngle - halfFov);
        const sinLeftEdge = Math.sin(actualAngle - halfFov);
        const cosRightEdge = Math.cos(actualAngle + halfFov);
        const sinRightEdge = Math.sin(actualAngle + halfFov);

        // Precompute all row vectors for this frame
        const frameRowVectors = new Array(this.height - this.halfHeight - 1);
        for (let y = 0; y < frameRowVectors.length; y++) {
          const rowDist = this.rowDistance[y];
          frameRowVectors[y] = {
            startX: originalPlayerX + rowDist * cosLeftEdge,  // Absolute position!
            startY: originalPlayerY + rowDist * sinLeftEdge,  // Absolute position!
            stepX: (rowDist * (cosRightEdge - cosLeftEdge)) / this.width,
            stepY: (rowDist * (sinRightEdge - sinLeftEdge)) / this.width
          };
        }

        let floorPixelsDrawn = 0;

          // 4. ITERATE BY ROWS (Horizontal method)
          const rowsToSkip = Math.floor(this.height / 30); // based on a 15x15 map

          // Start from higher screenY to skip the most distant floor rows
          for (let screenY = this.halfHeight + 1 + rowsToSkip; screenY < this.height; screenY++) {
            const rowIndex = screenY - this.halfHeight - 1;
            const rowVec = frameRowVectors[rowIndex];

            // Use precomputed absolute positions - no additional math needed!
            const floorXLeft = rowVec.startX;
            const floorYLeft = rowVec.startY;
            const floorStepX = rowVec.stepX;
            const floorStepY = rowVec.stepY;

            // Start at the left edge of the screen for this row
            let currentFloorX = floorXLeft;
            let currentFloorY = floorYLeft;

            // Calculate the starting index in the buffer for this row
            const rowStartIndex = screenY * this.width * 4;

            // INNER LOOP: Only simple math here now
            for (let screenX = 0; screenX < this.width; screenX++) {
                // Convert to fixed-point integers
                const fx = (currentFloorX * texWidth) | 0;
                const fy = (currentFloorY * texHeight) | 0;
                
                // Extract texture coordinates
                // Use bitwise AND (power-of-two wrap) if texture dimensions are powers of two
                const texX = fx % texWidth;
                const texY = fy % texHeight;

                // Calculate indices
                const texIndex = (texY * texWidth + texX);
                const pixelIndex = (rowStartIndex >> 2) + screenX; // Using 32-bit indexing

                // Copy pixel
                this.floorBuffer32[pixelIndex] = this.textureData32[texIndex];

                floorPixelsDrawn++;
                
                // Move to the next pixel in the row - simple addition only
                currentFloorX += floorStepX;
                currentFloorY += floorStepY;
            }
        }

        // 5. APPLY THE MODIFIED BUFFER BACK TO THE CANVAS
        ctx.putImageData(this.floorImageData, 0, 0);
        console.log(`Floor: ${floorPixelsDrawn} pixels drawn (PROPER HORIZONTAL METHOD)`);

    } else {
        // Fallback: solid color floor
        ctx.fillStyle = '#404040ff';
        ctx.fillRect(0, this.halfHeight, this.width, this.halfHeight);
    }

    floorEnd = performance.now();

    // -- 3. WALL CASTING --
    wallStart = performance.now();
    let wallStripesDrawn = 0;
    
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

        wallStripesDrawn++;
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

    wallEnd = performance.now();

    // -- RENDER PERFORMANCE LOGGING --
    const renderEnd = performance.now();
    if (true) {
      console.log(`=== RENDER PERFORMANCE ===`);
      console.log(`Floor: ${(floorEnd - floorStart).toFixed(2)}ms (${this.width * (this.height - this.halfHeight - 1)} pixels)`);
      console.log(`Walls: ${(wallEnd - wallStart).toFixed(2)}ms (${wallStripesDrawn} vertical strips)`);
      console.log(`Total: ${(renderEnd - renderStart).toFixed(2)}ms`);
      console.log(`FPS: ${(1000 / (renderEnd - renderStart)).toFixed(1)}`);
      console.log(`===========================`);
    }
    
  }
}

export default Renderer;