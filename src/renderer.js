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
  render(ctx, floorX, floorY, explodedPlayerX, explodedPlayerY, playerAngleIndex) {
    // Start overall render timer
    const renderStart = performance.now();
    let floorStart, floorEnd, wallStart, wallEnd;

    this.precomputedData.mainBuffer32.fill(0); // Fill with transparent black

    // Player angle index is already provided by caller
    const actualAngleIndex = playerAngleIndex;

    // -- FLOOR AND CEILING CASTING (SIMULTANEOUS) --
    floorStart = performance.now();
    this.renderFloorAndCeiling(floorX, floorY, actualAngleIndex);
    floorEnd = performance.now();

    // -- PRECOMPUTE RAY DIRECTIONS FIRST --
    const rayDirs = Raycaster.precomputeRayDirections(actualAngleIndex);
    const playerDirX = TrigTables.cos(actualAngleIndex);
    const playerDirY = TrigTables.sin(actualAngleIndex);

    // -- THEN PRECOMPUTE WALL RENDERING DATA --
    wallStart = performance.now();
    const wallVectors = this.castWalls(explodedPlayerX, explodedPlayerY, playerDirX, playerDirY, rayDirs);
    this.renderWalls(wallVectors);
    wallEnd = performance.now();

    // -- FINAL RENDER TO CANVAS --
    ctx.putImageData(this.precomputedData.mainImageData, 0, 0);

    // -- RENDER PERFORMANCE LOGGING --
    const renderEnd = performance.now();
    if (false) {
      console.log(`=== RENDER PERFORMANCE ===`);
      console.log(`Floor: ${(floorEnd - floorStart).toFixed(2)}ms (${this.width * (this.height - this.precomputedData.halfHeight - 1)} pixels)`);
      console.log(`Walls: ${(wallEnd - wallStart).toFixed(2)}ms (${wallVectors.filter(v => v && v.valid).length} vertical strips)`);
      console.log(`Total: ${(renderEnd - renderStart).toFixed(2)}ms`);
      console.log(`FPS: ${(1000 / (renderEnd - renderStart)).toFixed(1)}`);
      console.log(`===========================`);
    }
  }
  
  renderFloorAndCeiling(floorX, floorY, playerAngleIndex) {
    const texWidth = this.textureData.floorTexWidth;
    const texHeight = this.textureData.floorTexHeight;

    if (this.textureData.floorTextureLoaded && this.textureData.ceilingTextureLoaded && 
        this.textureData.floorTexture && this.textureData.ceilingTexture && this.precomputedData.mainBuffer) {
      
      // Precompute player direction once
      const playerDirX = TrigTables.cos(playerAngleIndex);
      const playerDirY = TrigTables.sin(playerAngleIndex);
      
      // Precompute values needed ONCE
      const originalPlayerX = floorX;
      const originalPlayerY = floorY;

      // Precompute ray directions for cosine correction
      const rayDirs = Raycaster.precomputeRayDirections(playerAngleIndex);

      // Process floor rows (from middle+1 to bottom) and mirror to ceiling
      for (let screenY = this.precomputedData.halfHeight + 1; screenY < this.height; screenY++) {
        const rowIndex = screenY - this.precomputedData.halfHeight - 1;
        
        // Calculate corresponding ceiling row (mirror around horizon)
        const ceilingScreenY = this.height - screenY - 1;

        // Calculate buffer indices for both floor and ceiling rows
        const floorRowStartIndex = screenY * this.width * 4;
        const ceilingRowStartIndex = ceilingScreenY * this.width * 4;

        // Process each column
        for (let screenX = 0; screenX < this.width; screenX++) {
          // Get ray direction for this column
          const rayDir = rayDirs[screenX];
          
          // Calculate cosine of beta (angle between ray and player direction)
          const cosBeta = rayDir.x * playerDirX + rayDir.y * playerDirY;
          
          // Skip if cosBeta is too small (avoid division by near-zero)
          if (Math.abs(cosBeta) < 0.001) continue;
          
          // Apply cosine correction to get true perspective distance
          const trueDistance = this.precomputedData.rowDistance[rowIndex] / cosBeta;
          
          // Calculate the actual world position using true distance and ray direction
          const worldX = originalPlayerX + trueDistance * rayDir.x;
          const worldY = originalPlayerY + trueDistance * rayDir.y;
          
          // Convert world coordinates to texture coordinates
          const texX = Math.floor(worldX * texWidth);
          const texY = Math.floor(worldY * texHeight);
          
          // Sample texture with wrapping
          const finalTexX = this.textureData.sampleFloorX(texX);
          const finalTexY = this.textureData.sampleFloorY(texY);
          const texIndex = finalTexY * texWidth + finalTexX;
          
          // Write floor pixel
          const floorPixelIndex = (floorRowStartIndex >> 2) + screenX;
          this.precomputedData.mainBuffer32[floorPixelIndex] = this.textureData.floorTextureData32[texIndex];
          
          // Write ceiling pixel (mirrored)
          const ceilingPixelIndex = (ceilingRowStartIndex >> 2) + screenX;
          this.precomputedData.mainBuffer32[ceilingPixelIndex] = this.textureData.ceilingTextureData32[texIndex];
        }
      }
    } else {
      // Fallback: solid colors
      const ceilingColor = 0x1b1b1bff;
      const floorColor = 0x404040ff;
      
      // Fill ceiling (top half)
      for (let y = 0; y < this.precomputedData.halfHeight; y++) {
        for (let x = 0; x < this.width; x++) {
          const pixelIndex = y * this.width + x;
          this.precomputedData.mainBuffer32[pixelIndex] = ceilingColor;
        }
      }
      
      // Fill floor (bottom half)
      for (let y = this.precomputedData.halfHeight; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          const pixelIndex = y * this.width + x;
          this.precomputedData.mainBuffer32[pixelIndex] = floorColor;
        }
      }
    }
  }
  
  // Cast rays for walls
  castWalls(explodedPlayerX, explodedPlayerY, playerDirX, playerDirY, rayDirs) {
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
        playerDirY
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
    
    return wallVectors;
  }
  
  // Render walls using precomputed data
  renderWalls(wallVectors) {
    let wallStripesDrawn = 0;
    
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
    
    return wallStripesDrawn;
  }
  
  // Update renderer with new texture data
  updateTextureData(textureData) {
    this.textureData = textureData;
  }
}

export default Renderer;