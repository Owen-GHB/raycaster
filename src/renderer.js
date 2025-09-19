// Rendering logic for the raycaster

import { GAME_CONSTANTS } from './constants.js';
import Raycaster from './raycaster.js';
import { directionToAngle, loadTexture, setupTextureProperties, createSamplingFunctions, getPlayerCenterCoordinate, setupTextureRendering } from './utils.js';
import { TrigTables } from './trigTables.js';

// Use the explosion factor from constants
const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;

class Renderer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Precomputed row distance table for floor/ceiling rendering
    this.rowDistance = new Float32Array(Math.floor(height / 2));
    this.initializeRowDistanceTable();

    // Precompute constants for floor casting
    this.halfHeight = Math.floor(this.height / 2);

    // Precompute floor rendering vectors for ALL possible angles
    this.precomputedFloorVectors = this.initializeFloorVectorsTable();

    // Preallocate reusable wall vectors array
    this.reusableWallVectors = new Array(this.width);
    
    // Preallocate the main canvas buffer
    this.mainImageData = new ImageData(this.width, this.height);
    this.mainBuffer = this.mainImageData.data;
    this.mainBuffer32 = new Uint32Array(this.mainBuffer.buffer);

    // Textures for walls, floor, and ceiling rendering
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

  initializeFloorVectorsTable() {
      const totalAngles = TrigTables.totalAngles;
      const halfHeight = this.halfHeight;
      const width = this.width;
      
      const table = new Array(totalAngles);
      
      for (let angleIndex = 0; angleIndex < totalAngles; angleIndex++) {
          const cosLeft = TrigTables.cosMinusHalfFov(angleIndex);
          const sinLeft = TrigTables.sinMinusHalfFov(angleIndex);
          const cosRight = TrigTables.cosPlusHalfFov(angleIndex);
          const sinRight = TrigTables.sinPlusHalfFov(angleIndex);
          
          const angleVectors = new Array(halfHeight);
          
          for (let y = 0; y < halfHeight; y++) {
              const rowDist = this.rowDistance[y];
              angleVectors[y] = {
                  startX: rowDist * cosLeft,      // Relative to origin
                  startY: rowDist * sinLeft,      // Relative to origin
                  stepX: (rowDist * (cosRight - cosLeft)) / width,
                  stepY: (rowDist * (sinRight - sinLeft)) / width
              };
          }
          
          table[angleIndex] = angleVectors;
      }
      
      console.log(`Precomputed floor vectors for ${totalAngles} angles`);
      return table;
  }

  // Call this after the floor texture loads
  setupFloorRendering() {
    if (this.floorTextureLoaded && this.floorTexture) {
      const renderingData = setupTextureRendering(this.floorTexture);
      this.floorTextureData = renderingData.textureData;
      this.floorTextureData32 = renderingData.textureData32;
    }
  }

  // Call this after the ceiling texture loads
  setupCeilingRendering() {
    if (this.ceilingTextureLoaded && this.ceilingTexture) {
      const renderingData = setupTextureRendering(this.ceilingTexture);
      this.ceilingTextureData = renderingData.textureData;
      this.ceilingTextureData32 = renderingData.textureData32;
    }
  }
  
  // Call this after the wall texture loads
  setupWallRendering() {
    if (this.textureLoaded && this.wallTexture) {
      const renderingData = setupTextureRendering(this.wallTexture);
      this.wallTextureData = renderingData.textureData;
      this.wallTextureData32 = renderingData.textureData32;
    }
  }
  
  // Load textures
  loadTextures() {
    // Load wall texture - CREATE FIRST, THEN SET HANDLERS
    // Load wall texture
    this.wallTexture = loadTexture('./wall.png', (texture) => {
      this.textureLoaded = true;
      
      // PRECOMPUTE WALL TEXTURE PROPERTIES
      const props = setupTextureProperties(texture);
      this.wallTexWidth = props.texWidth;
      this.wallTexHeight = props.texHeight;
      this.wallTexWidthMask = props.texWidthMask;
      this.wallTexHeightMask = props.texHeightMask;
      this.wallTexIsPowerOfTwo = props.texIsPowerOfTwo;
      
      console.log(`Wall texture loaded: ${this.wallTexWidth}x${this.wallTexHeight}, powerOfTwo: ${this.wallTexIsPowerOfTwo}`);
      
      // Precompute sampling functions
      const sampling = createSamplingFunctions(
        this.wallTexIsPowerOfTwo, 
        this.wallTexWidthMask, 
        this.wallTexHeightMask,
        this.wallTexWidth,
        this.wallTexHeight
      );
      this.sampleWallX = sampling.sampleX;
      this.sampleWallY = sampling.sampleY;
      
      // Setup wall rendering data
      this.setupWallRendering();
    });
    
    this.wallTexture.onerror = () => {
      console.error('Failed to load wall texture');
      this.textureLoaded = false;
    };
    
    // Load floor texture
    this.floorTexture = loadTexture('./floor.png', (texture) => {
      this.floorTextureLoaded = true;
      
      // PRECOMPUTE TEXTURE PROPERTIES (ONCE)
      const props = setupTextureProperties(texture);
      this.floorTexWidth = props.texWidth;
      this.floorTexHeight = props.texHeight;
      this.floorTexWidthMask = props.texWidthMask;
      this.floorTexHeightMask = props.texHeightMask;
      this.floorTexIsPowerOfTwo = props.texIsPowerOfTwo;
      
      console.log(`Floor texture loaded: ${this.floorTexWidth}x${this.floorTexHeight}, powerOfTwo: ${this.floorTexIsPowerOfTwo}`);
      
      // Precompute sampling functions
      const sampling = createSamplingFunctions(
        this.floorTexIsPowerOfTwo, 
        this.floorTexWidthMask, 
        this.floorTexHeightMask,
        this.floorTexWidth,
        this.floorTexHeight
      );
      this.sampleFloorX = sampling.sampleX;
      this.sampleFloorY = sampling.sampleY;
      
      this.setupFloorRendering();
    });
    
    this.floorTexture.onerror = () => {
      console.error('Failed to load floor texture');
      this.floorTextureLoaded = false;
    };
    
    // Load ceiling texture
    this.ceilingTexture = loadTexture('./ceiling.png', (texture) => {
      this.ceilingTextureLoaded = true;
      
      // PRECOMPUTE TEXTURE PROPERTIES (ONCE)
      const props = setupTextureProperties(texture);
      this.ceilingTexWidth = props.texWidth;
      this.ceilingTexHeight = props.texHeight;
      this.ceilingTexWidthMask = props.texWidthMask;
      this.ceilingTexHeightMask = props.texHeightMask;
      this.ceilingTexIsPowerOfTwo = props.texIsPowerOfTwo;
      
      console.log(`Ceiling texture loaded: ${this.ceilingTexWidth}x${this.ceilingTexHeight}, powerOfTwo: ${this.ceilingTexIsPowerOfTwo}`);
      
      // Precompute sampling functions
      const sampling = createSamplingFunctions(
        this.ceilingTexIsPowerOfTwo, 
        this.ceilingTexWidthMask, 
        this.ceilingTexHeightMask,
        this.ceilingTexWidth,
        this.ceilingTexHeight
      );
      this.sampleCeilingX = sampling.sampleX;
      this.sampleCeilingY = sampling.sampleY;
      
      this.setupCeilingRendering();
    });
    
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

    const texWidth = this.floorTexWidth;
    const texHeight = this.floorTexHeight;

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

    if (this.floorTextureLoaded && this.ceilingTextureLoaded && 
        this.floorTexture && this.ceilingTexture && this.mainBuffer) {
        
        // Precompute values needed ONCE
        const originalPlayerX = floorX;
        const originalPlayerY = floorY;

        const UNROLL_FACTOR = 8;
        const widthRemainder = this.width % UNROLL_FACTOR;

        // Precompute all row vectors for this frame
        const frameRowVectors = this.precomputedFloorVectors[actualAngleIndex];

        let pixelsDrawn = 0;

        // Skip rows near the horizon for performance
        const rowsToSkip = Math.floor(this.height / 30);

        // Process floor rows (from middle+1 to bottom) and mirror to ceiling
        for (let screenY = this.halfHeight + 1 + rowsToSkip; screenY < this.height; screenY++) {
            const rowIndex = screenY - this.halfHeight - 1;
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
                    texX = this.sampleFloorX(fx);
                    texY = this.sampleFloorY(fy);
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
                let texX, texY;
                texX = this.sampleFloorX(fx);
                texY = this.sampleFloorY(fy);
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
    } else {
        // Fallback: solid colors
        ctx.fillStyle = '#1b1b1bff'; // Ceiling
        ctx.fillRect(0, 0, this.width, this.halfHeight);
        ctx.fillStyle = '#404040ff'; // Floor
        ctx.fillRect(0, this.halfHeight, this.width, this.halfHeight);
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
    const wallVectors = this.reusableWallVectors;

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
      const wallTexWidth = this.wallTexWidth;
      const wallTexHeight = this.wallTexHeight;

      // Texture coordinates
      let texX;
      if (this.wallTexIsPowerOfTwo) {
        texX = Math.floor(ray.wallX * this.wallTexWidth) & this.wallTexWidthMask;
      } else {
        texX = Math.floor(ray.wallX * this.wallTexWidth) % this.wallTexWidth;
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

      if (this.textureLoaded && this.wallTexture && this.wallTextureData32) {
        let texPosY = 0;
        
        for (let screenY = wallTop; screenY < wallBottom; screenY++) {
          const texY = Math.floor(texPosY) % this.wallTexHeight; // KEEP ORIGINAL Y LOGIC
          
          // Only optimize X coordinate (this is the one that uses wallX)
          let finalTexX;
          finalTexX = this.sampleWallX(texX);
          
          const texIndex = texY * this.wallTexWidth + finalTexX;
          let color = this.wallTextureData32[texIndex];
          
          if (side === 1) {
            color = ((color & 0xfefefe) >> 1) | (color & 0xff000000);
          }
          
          const pixelIndex = screenY * this.width + x;
          this.mainBuffer32[pixelIndex] = color;
          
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
          this.mainBuffer32[pixelIndex] = wallColor;
        }
      }
      
      wallStripesDrawn++;
    }

    wallEnd = performance.now();

    // -- FINAL RENDER TO CANVAS --
    ctx.putImageData(this.mainImageData, 0, 0);

    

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