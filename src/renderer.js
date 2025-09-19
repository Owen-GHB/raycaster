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
    
    // Preallocate the main canvas buffer
    this.mainImageData = new ImageData(this.width, this.height);
    this.mainBuffer = this.mainImageData.data;
    this.mainBuffer32 = new Uint32Array(this.mainBuffer.buffer);

    // Textures - now both floor and ceiling
    this.wallTexture = null;
    this.floorTexture = null;
    this.ceilingTexture = null;
    this.textureLoaded = false;
    this.floorTextureLoaded = false;
    this.ceilingTextureLoaded = false;
    
    // Texture data arrays
    this.floorTextureData = null;
    this.floorTextureData32 = null;
    this.ceilingTextureData = null;
    this.ceilingTextureData32 = null;

    // Temporary buffers for rendering
    this.stripBuffer = new Uint32Array(this.height * 4); // 4 columns wide
    this.tempTexBuffer = new Uint32Array(64 * 64); // Temporary texture buffer
    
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
      const texCanvas = document.createElement('canvas');
      texCanvas.width = this.floorTexture.width;
      texCanvas.height = this.floorTexture.height;
      const texCtx = texCanvas.getContext('2d');
      texCtx.drawImage(this.floorTexture, 0, 0);
      this.floorTextureData = texCtx.getImageData(0, 0, texCanvas.width, texCanvas.height).data;
      this.floorTextureData32 = new Uint32Array(this.floorTextureData.buffer);
    }
  }

  // Call this after the ceiling texture loads
  setupCeilingRendering() {
    if (this.ceilingTextureLoaded && this.ceilingTexture) {
      const texCanvas = document.createElement('canvas');
      texCanvas.width = this.ceilingTexture.width;
      texCanvas.height = this.ceilingTexture.height;
      const texCtx = texCanvas.getContext('2d');
      texCtx.drawImage(this.ceilingTexture, 0, 0);
      this.ceilingTextureData = texCtx.getImageData(0, 0, texCanvas.width, texCanvas.height).data;
      this.ceilingTextureData32 = new Uint32Array(this.ceilingTextureData.buffer);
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
      const texCanvas = document.createElement('canvas');
      texCanvas.width = this.wallTexture.width;
      texCanvas.height = this.wallTexture.height;
      const texCtx = texCanvas.getContext('2d');
      texCtx.drawImage(this.wallTexture, 0, 0);
      const imageData = texCtx.getImageData(0, 0, texCanvas.width, texCanvas.height);
      this.wallTextureData = imageData.data;
      this.wallTextureData32 = new Uint32Array(this.wallTextureData.buffer);
    };
    
    this.wallTexture.onerror = () => {
      console.error('Failed to load wall texture');
      this.textureLoaded = false;
    };
    
    // Load floor texture
    this.floorTexture = new Image();
    this.floorTexture.src = './floor.png';
    
    this.floorTexture.onload = () => {
      this.floorTextureLoaded = true;
      this.setupFloorRendering();
    };
    
    this.floorTexture.onerror = () => {
      console.error('Failed to load floor texture');
      this.floorTextureLoaded = false;
    };
    
    // Load ceiling texture
    this.ceilingTexture = new Image();
    this.ceilingTexture.src = './ceiling.png';
    
    this.ceilingTexture.onload = () => {
      this.ceilingTextureLoaded = true;
      this.setupCeilingRendering();
    };
    
    this.ceilingTexture.onerror = () => {
      console.error('Failed to load ceiling texture');
      this.ceilingTextureLoaded = false;
    };
  }
  
  // Render the scene
  render(ctx, playerX, playerY, playerDirection, isMoving, currentMove, moveProgress) {
    // Start overall render timer
    const renderStart = performance.now();
    let floorStart, floorEnd, wallStart, wallEnd;

    this.mainBuffer32.fill(0); // Fill with transparent black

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

    // -- FLOOR AND CEILING CASTING (SIMULTANEOUS) --
    floorStart = performance.now();

    if (this.floorTextureLoaded && this.ceilingTextureLoaded && 
        this.floorTexture && this.ceilingTexture && this.mainBuffer) {
        
        // Precompute values needed ONCE
        const originalPlayerX = floorX;
        const originalPlayerY = floorY;
        const halfFov = GAME_CONSTANTS.FOV / 2;

        const UNROLL_FACTOR = 8;
        const widthRemainder = this.width % UNROLL_FACTOR;

        // PRECOMPUTE: Direction vectors for left and right edges of the screen
        const cosLeftEdge = Math.cos(actualAngle - halfFov);
        const sinLeftEdge = Math.sin(actualAngle - halfFov);
        const cosRightEdge = Math.cos(actualAngle + halfFov);
        const sinRightEdge = Math.sin(actualAngle + halfFov);

        // Precompute all row vectors for this frame
        const frameRowVectors = new Array(this.height - this.halfHeight - 1);
        for (let y = 0; y < frameRowVectors.length; y++) {
            const rowDist = this.rowDistance[y];
            frameRowVectors[y] = {
                startX: originalPlayerX + rowDist * cosLeftEdge,
                startY: originalPlayerY + rowDist * sinLeftEdge,
                stepX: (rowDist * (cosRightEdge - cosLeftEdge)) / this.width,
                stepY: (rowDist * (sinRightEdge - sinLeftEdge)) / this.width
            };
        }

        let pixelsDrawn = 0;

        // Skip rows near the horizon for performance
        const rowsToSkip = Math.floor(this.height / 30);

        // Process floor rows (from middle+1 to bottom) and mirror to ceiling
        for (let screenY = this.halfHeight + 1 + rowsToSkip; screenY < this.height; screenY++) {
            const rowIndex = screenY - this.halfHeight - 1;
            const rowVec = frameRowVectors[rowIndex];

            // Use precomputed positions
            const floorXLeft = rowVec.startX;
            const floorYLeft = rowVec.startY;
            const floorStepX = rowVec.stepX;
            const floorStepY = rowVec.stepY;

            // Calculate corresponding ceiling row (mirror around horizon)
            const ceilingScreenY = this.height - screenY - 1;

            // Start at the left edge for both floor and ceiling
            let currentFloorX = floorXLeft;
            let currentFloorY = floorYLeft;

            // Calculate buffer indices for both floor and ceiling rows
            const floorRowStartIndex = screenY * this.width * 4;
            const ceilingRowStartIndex = ceilingScreenY * this.width * 4;

            // Main unrolled loop - process UNROLL_FACTOR pixels at a time
            for (let screenX = 0; screenX < this.width - widthRemainder; screenX += UNROLL_FACTOR) {
                // Process UNROLL_FACTOR pixels sequentially
                for (let i = 0; i < UNROLL_FACTOR; i++) {
                    // Calculate texture coordinates
                    const fx = (currentFloorX * texWidth) | 0;
                    const fy = (currentFloorY * texHeight) | 0;
                    const texX = fx % texWidth;
                    const texY = fy % texHeight;
                    const texIndex = texY * texWidth + texX;
                    
                    // Write floor pixel
                    const floorPixelIndex = (floorRowStartIndex >> 2) + screenX + i;
                    this.mainBuffer32[floorPixelIndex] = this.floorTextureData32[texIndex];
                    
                    // Write ceiling pixel (mirrored)
                    const ceilingPixelIndex = (ceilingRowStartIndex >> 2) + screenX + i;
                    this.mainBuffer32[ceilingPixelIndex] = this.ceilingTextureData32[texIndex];
                    
                    pixelsDrawn += 2; // Count both pixels
                    
                    currentFloorX += floorStepX;
                    currentFloorY += floorStepY;
                }
            }

            // Process remaining pixels
            for (let screenX = this.width - widthRemainder; screenX < this.width; screenX++) {
                const fx = (currentFloorX * texWidth) | 0;
                const fy = (currentFloorY * texHeight) | 0;
                const texX = fx % texWidth;
                const texY = fy % texHeight;
                const texIndex = texY * texWidth + texX;
                
                // Write floor pixel
                const floorPixelIndex = (floorRowStartIndex >> 2) + screenX;
                this.mainBuffer32[floorPixelIndex] = this.floorTextureData32[texIndex];
                
                // Write ceiling pixel (mirrored)
                const ceilingPixelIndex = (ceilingRowStartIndex >> 2) + screenX;
                this.mainBuffer32[ceilingPixelIndex] = this.ceilingTextureData32[texIndex];
                
                pixelsDrawn += 2;
                
                currentFloorX += floorStepX;
                currentFloorY += floorStepY;
            }
        }

        console.log(`Floor+Ceiling: ${pixelsDrawn} pixels drawn`);

    } else {
        // Fallback: solid colors
        ctx.fillStyle = '#1b1b1bff'; // Ceiling
        ctx.fillRect(0, 0, this.width, this.halfHeight);
        ctx.fillStyle = '#404040ff'; // Floor
        ctx.fillRect(0, this.halfHeight, this.width, this.halfHeight);
    }

    floorEnd = performance.now();

    // -- PRECOMPUTE RAY DIRECTIONS FIRST --
    const rayDirs = Raycaster.precomputeRayDirections(actualAngle, this.width);
    const playerDirX = Math.cos(actualAngle);
    const playerDirY = Math.sin(actualAngle);

    // Define texture dimensions (should be available from class properties)
    const wallTexWidth = this.wallTexture ? this.wallTexture.width : 512;
    const wallTexHeight = this.wallTexture ? this.wallTexture.height : 512;

    // -- THEN PRECOMPUTE WALL RENDERING DATA --
    wallStart = performance.now();
    let wallStripesDrawn = 0;

    // Precompute all wall strip vectors for this frame
    const wallVectors = new Array(this.width);

    for (let x = 0; x < this.width; x++) {
      const rayDirX = rayDirs[x].x;
      const rayDirY = rayDirs[x].y;
      
      // Cast the ray to get wall data
      const ray = Raycaster.castRay(
        explodedPlayerX,
        explodedPlayerY,
        rayDirX,
        rayDirY,
        playerDirX,
        playerDirY,
        isMoving,
        adjustedCurrentMove,
        moveProgress
      );

      // Skip if no valid hit
      if (ray.distance <= 0.001) {
        wallVectors[x] = null;
        continue;
      }

      // Precompute all wall rendering values
      const wallHeight = Math.min(this.height, (this.height / ray.distance) * EXPLOSION_FACTOR);
      const wallTop = Math.floor((this.height - wallHeight) / 2);
      const wallBottom = Math.floor(wallTop + wallHeight);
      const sliceHeight = wallBottom - wallTop;

      // Texture coordinates
      let texX = Math.floor(ray.wallX * wallTexWidth);
      if ((ray.side === 0 && rayDirX > 0) || (ray.side === 1 && rayDirY < 0)) {
        texX = wallTexWidth - texX - 1;
      }

      // Precompute texture step and initial position
      const texStepY = wallTexHeight / sliceHeight;
      
      wallVectors[x] = {
        valid: true,
        wallTop,
        wallBottom,
        sliceHeight,
        texX,
        texStepY,
        side: ray.side,
        isThinWall: ray.isThinWall,
        color: null
      };
    }

    // -- RENDER WALLS USING PRECOMPUTED DATA --
    for (let x = 0; x < this.width; x++) {
      const vector = wallVectors[x];
      if (!vector || !vector.valid) continue;

      const { wallTop, wallBottom, sliceHeight, texX, texStepY, side, isThinWall } = vector;

      if (this.textureLoaded && this.wallTexture && this.wallTextureData32) {
        // Texture-based rendering
        let texPosY = 0;
        
        for (let screenY = wallTop; screenY < wallBottom; screenY++) {
          const texY = Math.floor(texPosY) % wallTexHeight;
          texPosY += texStepY;

          const texIndex = texY * wallTexWidth + texX;
          let color = this.wallTextureData32[texIndex];

          if (side === 1) {
            color = ((color & 0xfefefe) >> 1) | (color & 0xff000000);
          }

          const pixelIndex = screenY * this.width + x;
          this.mainBuffer32[pixelIndex] = color;
        }
      } else {
        // Solid color fallback
        let wallColor = side === 0 ? 0xffe74c3c : 0xffc0392b;
        if (isThinWall) {
          wallColor = side === 0 ? 0xff3498db : 0xff2980b9;
        }
        
        for (let screenY = wallTop; screenY < wallBottom; screenY++) {
          const pixelIndex = screenY * this.width + x;
          this.mainBuffer32[pixelIndex] = wallColor;
        }
      }
      
      wallStripesDrawn++;
    }

    // -- FINAL RENDER TO CANVAS --
    ctx.putImageData(this.mainImageData, 0, 0);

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