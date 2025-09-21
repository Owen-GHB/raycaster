// Pre-rendering module - handles precomputations for rendering

import { GAME_CONSTANTS } from "./constants.js";

class PreRender {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Precompute constants for floor casting
    this.halfHeight = Math.floor(this.height / 2);
    
    // Precomputed row distance table for floor/ceiling rendering
    this.rowDistance = new Float32Array(this.halfHeight);
    this.initializeRowDistanceTable();
    
    // Precompute relative angles for raycasting
    this.relativeCosTable = new Float64Array(this.width);
    this.relativeSinTable = new Float64Array(this.width);
    this.initializeRelativeAngles();
    
    // Preallocate reusable wall vectors array
    this.reusableWallVectors = new Array(this.width);
    
    // Preallocate the main canvas buffer
    this.mainImageData = new ImageData(this.width, this.height);
    this.mainBuffer = this.mainImageData.data;
    this.mainBuffer32 = new Uint32Array(this.mainBuffer.buffer);
  }

  // Initialize row distance table for floor/ceiling rendering
  initializeRowDistanceTable() {
    const eyeHeight = GAME_CONSTANTS.EYE_HEIGHT;

    // Precompute row distances for floor rows (y from H/2 to H-1)
    for (let y = 0; y < this.halfHeight; y++) {
      const denom = 2 * (y + this.halfHeight) - this.height; // floor rows H/2 … H-1
      if (denom !== 0) {
        // Skip division by zero at horizon
        this.rowDistance[y] = (eyeHeight * this.height) / denom;
      }
    }
  }

  // Initialize relative angles for raycasting
  initializeRelativeAngles() {
    const halfFOV = GAME_CONSTANTS.FOV / 2;
    
    for (let x = 0; x < this.width; x++) {
      const relativeAngle = (x / this.width) * GAME_CONSTANTS.FOV - halfFOV;
      this.relativeCosTable[x] = Math.cos(relativeAngle);
      this.relativeSinTable[x] = Math.sin(relativeAngle);
    }
  }

  // Get precomputed data for the renderer
  getPrecomputedData() {
    return {
      width: this.width,
      height: this.height,
      halfHeight: this.halfHeight,
      rowDistance: this.rowDistance,
      relativeCosTable: this.relativeCosTable,
      relativeSinTable: this.relativeSinTable,
      reusableWallVectors: this.reusableWallVectors,
      mainImageData: this.mainImageData,
      mainBuffer: this.mainBuffer,
      mainBuffer32: this.mainBuffer32
    };
  }
}

export default PreRender;