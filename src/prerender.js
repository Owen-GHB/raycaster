// Pre-rendering module - handles precomputations for rendering

import { GAME_CONSTANTS } from "./constants.js";
import { TrigTables } from "./trigTables.js";

class PreRender {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Precompute constants for floor casting
    this.halfHeight = Math.floor(this.height / 2);
    
    // Precomputed row distance table for floor/ceiling rendering
    this.rowDistance = new Float32Array(this.halfHeight);
    this.initializeRowDistanceTable();
    
    // Precompute floor rendering vectors for ALL possible angles
    this.precomputedFloorVectors = this.initializeFloorVectorsTable();
    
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
          startX: rowDist * cosLeft, // Relative to origin
          startY: rowDist * sinLeft, // Relative to origin
          stepX: (rowDist * (cosRight - cosLeft)) / width,
          stepY: (rowDist * (sinRight - sinLeft)) / width,
        };
      }

      table[angleIndex] = angleVectors;
    }

    return table;
  }

  // Get precomputed data for the renderer
  getPrecomputedData() {
    return {
      width: this.width,
      height: this.height,
      halfHeight: this.halfHeight,
      rowDistance: this.rowDistance,
      precomputedFloorVectors: this.precomputedFloorVectors,
      reusableWallVectors: this.reusableWallVectors,
      mainImageData: this.mainImageData,
      mainBuffer: this.mainBuffer,
      mainBuffer32: this.mainBuffer32
    };
  }
}

export default PreRender;