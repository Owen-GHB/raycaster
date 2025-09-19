// trigTables.js
// Discrete trigonometric tables for optimal performance

import { GAME_CONSTANTS } from './constants.js';

export class TrigTables {
  static #initialized = false;
  
  // Main tables - 6 arrays as requested
  static sinTable = null;
  static cosTable = null;
  static sinMinusHalfFovTable = null;
  static cosMinusHalfFovTable = null;
  static sinPlusHalfFovTable = null;
  static cosPlusHalfFovTable = null;
  
  // Conversion tables
  static angleIndexToRadiansTable = null;
  static radiansToAngleIndexTable = null;
  static angleIndexToDirectionTable = null;
  static directionToAngleIndexTable = null;
  
  // Constants
  static totalAngles = 0;
  static halfFovIndex = 0;

    // Initialize trigonometric tables with constants from game settings
    static initialize() {
    if (this.#initialized) return;
    
    this.totalAngles = 4 * GAME_CONSTANTS.MOVE_FRAMES;
    this.halfFovIndex = Math.floor((GAME_CONSTANTS.FOV / (2 * Math.PI)) * this.totalAngles);
    
    // Build the 6 main trigonometric tables
    this.buildMainTrigTables();
    
    // Build conversion tables
    this.buildConversionTables();
    
    // Build direction mapping tables
    this.buildDirectionTables();
    
    // BUILD RELATIVE ANGLE TABLES using constants
    this.initializeRelativeAngles(GAME_CONSTANTS.CANVAS_WIDTH);
    
    this.#initialized = true;
    console.log(`TrigTables initialized with ${this.totalAngles} angles for ${GAME_CONSTANTS.CANVAS_WIDTH} screen width`);
    }

  static buildMainTrigTables() {
    const angleStep = (2 * Math.PI) / this.totalAngles;
    const halfFov = GAME_CONSTANTS.FOV / 2;
    
    this.sinTable = new Float64Array(this.totalAngles);
    this.cosTable = new Float64Array(this.totalAngles);
    this.sinMinusHalfFovTable = new Float64Array(this.totalAngles);
    this.cosMinusHalfFovTable = new Float64Array(this.totalAngles);
    this.sinPlusHalfFovTable = new Float64Array(this.totalAngles);
    this.cosPlusHalfFovTable = new Float64Array(this.totalAngles);
    
    for (let i = 0; i < this.totalAngles; i++) {
      const angle = i * angleStep;
      
      // Basic trig functions
      this.sinTable[i] = Math.sin(angle);
      this.cosTable[i] = Math.cos(angle);
      
      // Angle ± half FOV
      this.sinMinusHalfFovTable[i] = Math.sin(angle - halfFov);
      this.cosMinusHalfFovTable[i] = Math.cos(angle - halfFov);
      this.sinPlusHalfFovTable[i] = Math.sin(angle + halfFov);
      this.cosPlusHalfFovTable[i] = Math.cos(angle + halfFov);
    }
  }

    static initializeRelativeAngles(width) {
        if (this.relativeCosTable && this.relativeCosTable.length === width) return;
        
        this.relativeCosTable = new Float64Array(width);
        this.relativeSinTable = new Float64Array(width);
        
        const halfFOV = GAME_CONSTANTS.FOV / 2;
        
        for (let x = 0; x < width; x++) {
            const relativeAngle = (x / width) * GAME_CONSTANTS.FOV - halfFOV;
            this.relativeCosTable[x] = Math.cos(relativeAngle);
            this.relativeSinTable[x] = Math.sin(relativeAngle);
        }
        
        console.log(`Precomputed relative angles for ${width} columns`);
    }

  static buildConversionTables() {
    const angleStep = (2 * Math.PI) / this.totalAngles;
    
    this.angleIndexToRadiansTable = new Float64Array(this.totalAngles);
    this.radiansToAngleIndexTable = new Float64Array(this.totalAngles * 2); // Oversampled for precision
    
    for (let i = 0; i < this.totalAngles; i++) {
      this.angleIndexToRadiansTable[i] = i * angleStep;
    }
    
    // Build reverse lookup table (radians to index)
    const reverseStep = (2 * Math.PI) / (this.totalAngles * 2);
    for (let i = 0; i < this.totalAngles * 2; i++) {
      const radians = i * reverseStep;
      const index = Math.floor((radians / (2 * Math.PI)) * this.totalAngles) % this.totalAngles;
      this.radiansToAngleIndexTable[i] = index;
    }
  }

    static buildDirectionTables() {
        this.angleIndexToDirectionTable = new Uint8Array(this.totalAngles);
        this.directionToAngleIndexTable = new Uint16Array(4);
        
        const angleStep = (2 * Math.PI) / this.totalAngles;
        
        // Map based on actual angle values
        for (let i = 0; i < this.totalAngles; i++) {
            const angle = i * angleStep;
            
            // Match the original directionToAngle mapping
            if (angle >= 7 * Math.PI / 4 || angle < Math.PI / 4) {
            this.angleIndexToDirectionTable[i] = 1; // EAST
            } else if (angle >= Math.PI / 4 && angle < 3 * Math.PI / 4) {
            this.angleIndexToDirectionTable[i] = 2; // SOUTH
            } else if (angle >= 3 * Math.PI / 4 && angle < 5 * Math.PI / 4) {
            this.angleIndexToDirectionTable[i] = 3; // WEST
            } else {
            this.angleIndexToDirectionTable[i] = 0; // NORTH
            }
        }
        
        // Find representative angles for each direction
        this.directionToAngleIndexTable[0] = this.findClosestAngleIndex(3 * Math.PI / 2); // NORTH
        this.directionToAngleIndexTable[1] = this.findClosestAngleIndex(0);                // EAST
        this.directionToAngleIndexTable[2] = this.findClosestAngleIndex(Math.PI / 2);      // SOUTH
        this.directionToAngleIndexTable[3] = this.findClosestAngleIndex(Math.PI);          // WEST
    }

    static findClosestAngleIndex(targetAngle) {
        let closestIndex = 0;
        let minDifference = Infinity;
        const angleStep = (2 * Math.PI) / this.totalAngles;
    
        for (let i = 0; i < this.totalAngles; i++) {
            const angle = i * angleStep;
            const difference = Math.abs(angle - targetAngle);
            
            if (difference < minDifference) {
            minDifference = difference;
            closestIndex = i;
        }
    }
    
    return closestIndex;
    }

  // Public access methods
  static sin(angleIndex) {
    return this.sinTable[angleIndex % this.totalAngles];
  }

  static cos(angleIndex) {
    return this.cosTable[angleIndex % this.totalAngles];
  }

  static sinMinusHalfFov(angleIndex) {
    return this.sinMinusHalfFovTable[angleIndex % this.totalAngles];
  }

  static cosMinusHalfFov(angleIndex) {
    return this.cosMinusHalfFovTable[angleIndex % this.totalAngles];
  }

  static sinPlusHalfFov(angleIndex) {
    return this.sinPlusHalfFovTable[angleIndex % this.totalAngles];
  }

  static cosPlusHalfFov(angleIndex) {
    return this.cosPlusHalfFovTable[angleIndex % this.totalAngles];
  }

  static angleIndexToRadians(angleIndex) {
    return this.angleIndexToRadiansTable[angleIndex % this.totalAngles];
  }

  static radiansToAngleIndex(radians) {
    const normalized = (radians % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    const lookupIndex = Math.floor((normalized / (2 * Math.PI)) * this.totalAngles * 2);
    return this.radiansToAngleIndexTable[lookupIndex % (this.totalAngles * 2)];
  }

  static angleIndexToDirection(angleIndex) {
    return this.angleIndexToDirectionTable[angleIndex % this.totalAngles];
  }

  static directionToAngleIndex(direction) {
    return this.directionToAngleIndexTable[direction % 4];
  }

  // Utility to get the discrete angle index from continuous radians
  static discretizeAngle(radians) {
    return this.radiansToAngleIndex(radians);
  }
}

// Auto-initialize when imported
TrigTables.initialize();