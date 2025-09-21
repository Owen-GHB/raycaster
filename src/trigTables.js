// trigTables.js
// Discrete trigonometric tables for optimal performance

import { GAME_CONSTANTS } from './constants.js';

export class TrigTables {
  static #initialized = false;
  
  // Main tables - 6 arrays as requested
  static sinTable = null;
  static cosTable = null;
  
  // Conversion tables
  static angleIndexToRadiansTable = null;
  static radiansToAngleIndexTable = null;
  static angleIndexToDirectionTable = null;
  static directionToAngleIndexTable = null;
  
  // Constants
  static totalAngles = 0;

    // Initialize trigonometric tables with constants from game settings
    static initialize() {
    if (this.#initialized) return;
    
    this.totalAngles = 4 * GAME_CONSTANTS.MOVE_FRAMES;
    
    // Build the 6 main trigonometric tables
    this.buildMainTrigTables();
    
    // Build conversion tables
    this.buildConversionTables();
    
    // Build direction mapping tables
    this.buildDirectionTables();
    
    this.#initialized = true;
    }

  static buildMainTrigTables() {
    const angleStep = (2 * Math.PI) / this.totalAngles;
    
    this.sinTable = new Float64Array(this.totalAngles);
    this.cosTable = new Float64Array(this.totalAngles);
    
    for (let i = 0; i < this.totalAngles; i++) {
      const angle = i * angleStep;
      
      // Basic trig functions
      this.sinTable[i] = Math.sin(angle);
      this.cosTable[i] = Math.cos(angle);
    }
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