// Rendering logic for the raycaster

import { GAME_CONSTANTS } from './constants.js';
import Raycaster from './raycaster.js';
import { getPlayerCenterCoordinate } from './utils.js';
import { TrigTables } from './trigTables.js';

// Use the explosion factor from constants
const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;

class Renderer {
  constructor(precomputedData, textureData) {
    // Store precomputed data and texture data as objects
    this.precomputedData = precomputedData;
    this.textureData = textureData;
    
    // Create aliases for commonly used properties for convenience
    this.width = precomputedData.width;
    this.height = precomputedData.height;
  }
  
  // Render the scene
  render(ctx, playerX, playerY, playerDirection, isMoving, currentMove, moveProgress) {
    // Start overall render timer
    const renderStart = performance.now();
    let floorStart, floorEnd, wallStart, wallEnd;

    this.precomputedData.mainBuffer32.fill(0); // Fill with transparent black

    const texWidth = this.textureData.floorTexWidth;
    const texHeight = this.textureData.floorTexHeight;

    // Convert player coordinates from original to exploded grid for raycasting
    const explodedPlayerX = playerX * EXPLOSION_FACTOR;
    const explodedPlayerY = playerY * EXPLOSION_FACTOR;
    
    // Convert direction to angle index for raycasting
    const playerAngleIndex = TrigTables.directionToAngleIndex(playerDirection);
    
    // If moving, adjust movement deltas to exploded coordinates
    let adjustedCurrentMove = currentMove;
    if (isMoving && currentMove && currentMove.type === 'move') {
      adjustedCurrentMove = {
        ...currentMove,
        dx: currentMove.dx * EXPLOSION_FACTOR,
        dy: currentMove.dy * EXPLOSION_FACTOR
      };
    }

    // If moving, calculate intermediate angle index
    let actualAngleIndex = playerAngleIndex;
    if (isMoving && currentMove && currentMove.type === 'rotate') {
      // Check if we have a pre-computed interpolated angle index
      if (currentMove.interpolatedAngleIndex !== undefined) {
        actualAngleIndex = currentMove.interpolatedAngleIndex;
      } else {
        const p = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
        const startAngleIndex = TrigTables.directionToAngleIndex(currentMove.startDirection);
        const endAngleIndex = TrigTables.directionToAngleIndex(currentMove.endDirection);
        
        let delta = endAngleIndex - startAngleIndex;
        const totalAngles = TrigTables.totalAngles;
        
        if (delta > totalAngles / 2) delta -= totalAngles;
        if (delta < -totalAngles / 2) delta += totalAngles;
        
        actualAngleIndex = Math.round((startAngleIndex + delta * p + totalAngles) % totalAngles);
      }
    }
    
    // If moving, calculate intermediate position for floorcasting
    let floorX = getPlayerCenterCoordinate(playerX);
    let floorY = getPlayerCenterCoordinate(playerY);
    if (isMoving && currentMove && currentMove.type === 'move') {
      const p = GAME_CONSTANTS.FLOOR_MOVE_SPEED * moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
      floorX = getPlayerCenterCoordinate(playerX) + currentMove.dx * p;
      floorY = getPlayerCenterCoordinate(playerY) + currentMove.dy * p;
    }

    // -- FLOOR AND CEILING CASTING (SIMULTANEOUS) --
    floorStart = performance.now();

    if (this.textureData.floorTextureLoaded && this.textureData.ceilingTextureLoaded && 
        this.textureData.floorTexture && this.textureData.ceilingTexture && this.precomputedData.mainBuffer) {
        
        // Precompute values needed ONCE
        const originalPlayerX = floorX;
        const originalPlayerY = floorY;

        const UNROLL_FACTOR = 8;
        const widthRemainder = this.width % UNROLL_FACTOR;

        // Precompute all row vectors for this frame
        const frameRowVectors = this.precomputedData.precomputedFloorVectors[actualAngleIndex];

        let pixelsDrawn = 0;

        // Skip rows near the horizon for performance
        const rowsToSkip = Math.floor(this.height / 30);

        // Process floor rows (from middle+1 to bottom) and mirror to ceiling
        for (let screenY = this.precomputedData.halfHeight + 1 + rowsToSkip; screenY < this.height; screenY++) {
            const rowIndex = screenY - this.precomputedData.halfHeight - 1;
            const rowVec = frameRowVectors[rowIndex];

            // Use precomputed positions
            const floorXLeft = originalPlayerX + rowVec.startX;
            const floorYLeft = originalPlayerY + rowVec.startY;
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
                    let texX, texY;
                    texX = this.textureData.sampleFloorX(fx);
                    texY = this.textureData.sampleFloorY(fy);
                    const texIndex = texY * texWidth + texX;
                    
                    // Write floor pixel
                    const floorPixelIndex = (floorRowStartIndex >> 2) + screenX + i;
                    this.precomputedData.mainBuffer32[floorPixelIndex] = this.textureData.floorTextureData32[texIndex];
                    
                    // Write ceiling pixel (mirrored)
                    const ceilingPixelIndex = (ceilingRowStartIndex >> 2) + screenX + i;
                    this.precomputedData.mainBuffer32[ceilingPixelIndex] = this.textureData.ceilingTextureData32[texIndex];
                    
                    pixelsDrawn += 2; // Count both pixels
                    
                    currentFloorX += floorStepX;
                    currentFloorY += floorStepY;
                }
            }

            // Process remaining pixels
            for (let screenX = this.width - widthRemainder; screenX < this.width; screenX++) {
                const fx = (currentFloorX * texWidth) | 0;
                const fy = (currentFloorY * texHeight) | 0;
                let texX, texY;
                texX = this.textureData.sampleFloorX(fx);
                texY = this.textureData.sampleFloorY(fy);
                const texIndex = texY * texWidth + texX;
                
                // Write floor pixel
                const floorPixelIndex = (floorRowStartIndex >> 2) + screenX;
                this.precomputedData.mainBuffer32[floorPixelIndex] = this.textureData.floorTextureData32[texIndex];
                
                // Write ceiling pixel (mirrored)
                const ceilingPixelIndex = (ceilingRowStartIndex >> 2) + screenX;
                this.precomputedData.mainBuffer32[ceilingPixelIndex] = this.textureData.ceilingTextureData32[texIndex];
                
                pixelsDrawn += 2;
                
                currentFloorX += floorStepX;
                currentFloorY += floorStepY;
            }
        }
    } else {
        // Fallback: solid colors
        ctx.fillStyle = '#1b1b1bff'; // Ceiling
        ctx.fillRect(0, 0, this.width, this.precomputedData.halfHeight);
        ctx.fillStyle = '#404040ff'; // Floor
        ctx.fillRect(0, this.precomputedData.halfHeight, this.width, this.precomputedData.halfHeight);
    }

    floorEnd = performance.now();

    // -- PRECOMPUTE RAY DIRECTIONS FIRST --
    const rayDirs = Raycaster.precomputeRayDirections(actualAngleIndex);
    const playerDirX = TrigTables.cos(actualAngleIndex);
    const playerDirY = TrigTables.sin(actualAngleIndex);

    // -- THEN PRECOMPUTE WALL RENDERING DATA --
    wallStart = performance.now();
    let wallStripesDrawn = 0;

    // Reuse preallocated array for performance
    const wallVectors = this.precomputedData.reusableWallVectors;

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

      // Define texture dimensions (should be available from class properties)
      const wallTexWidth = this.textureData.wallTexWidth;
      const wallTexHeight = this.textureData.wallTexHeight;

      // Texture coordinates
      let texX;
      if (this.textureData.wallTexIsPowerOfTwo) {
        texX = Math.floor(ray.wallX * this.textureData.wallTexWidth) & this.textureData.wallTexWidthMask;
      } else {
        texX = Math.floor(ray.wallX * this.textureData.wallTexWidth) % this.textureData.wallTexWidth;
      }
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

      if (this.textureData.textureLoaded && this.textureData.wallTexture && this.textureData.wallTextureData32) {
        let texPosY = 0;
        
        for (let screenY = wallTop; screenY < wallBottom; screenY++) {
          const texY = Math.floor(texPosY) % this.textureData.wallTexHeight; // KEEP ORIGINAL Y LOGIC
          
          // Only optimize X coordinate (this is the one that uses wallX)
          let finalTexX;
          finalTexX = this.textureData.sampleWallX(texX);
          
          const texIndex = texY * this.textureData.wallTexWidth + finalTexX;
          let color = this.textureData.wallTextureData32[texIndex];
          
          if (side === 1) {
            color = ((color & 0xfefefe) >> 1) | (color & 0xff000000);
          }
          
          const pixelIndex = screenY * this.width + x;
          this.precomputedData.mainBuffer32[pixelIndex] = color;
          
          texPosY += texStepY;
        }
      } else {
        // Solid color fallback
        let wallColor = side === 0 ? 0xffe74c3c : 0xffc0392b;
        if (isThinWall) {
          wallColor = side === 0 ? 0xff3498db : 0xff2980b9;
        }
        
        for (let screenY = wallTop; screenY < wallBottom; screenY++) {
          const pixelIndex = screenY * this.width + x;
          this.precomputedData.mainBuffer32[pixelIndex] = wallColor;
        }
      }
      
      wallStripesDrawn++;
    }

    wallEnd = performance.now();

    // -- FINAL RENDER TO CANVAS --
    ctx.putImageData(this.precomputedData.mainImageData, 0, 0);

    // -- RENDER PERFORMANCE LOGGING --
    const renderEnd = performance.now();
    if (false) {
      console.log(`=== RENDER PERFORMANCE ===`);
      console.log(`Floor: ${(floorEnd - floorStart).toFixed(2)}ms (${this.width * (this.height - this.precomputedData.halfHeight - 1)} pixels)`);
      console.log(`Walls: ${(wallEnd - wallStart).toFixed(2)}ms (${wallStripesDrawn} vertical strips)`);
      console.log(`Total: ${(renderEnd - renderStart).toFixed(2)}ms`);
      console.log(`FPS: ${(1000 / (renderEnd - renderStart)).toFixed(1)}`);
      console.log(`===========================`);
    }
    
  }
  
  // Update renderer with new texture data
  updateTextureData(textureData) {
    this.textureData = textureData;
  }
}

export default Renderer;