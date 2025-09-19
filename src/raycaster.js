// Raycasting logic
// Optimized with precomputed trigonometric lookup tables for improved performance

import { originalGrid, originalHorizontalWalls, originalVerticalWalls, explodeGrid, explodeHorizontalWalls, explodeVerticalWalls } from './engine/map.js';
import { GAME_CONSTANTS } from './constants.js';

// Use the explosion factor from constants
const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;

// Explode the grids for local use
const grid = explodeGrid(originalGrid);
const horizontalWalls = explodeHorizontalWalls(originalHorizontalWalls);
const verticalWalls = explodeVerticalWalls(originalVerticalWalls);

class Raycaster {
  // Static trigonometric lookup tables for relative angles
  // These store the cosine and sine of (x/width * FOV - FOV/2) for each column
  static relativeCosTable = null;
  static relativeSinTable = null;
  static width = 0;

  // Cache for last player angle and ray directions to avoid redundant calculations
  static lastPlayerAngle = null;
  static cachedRayDirs = null;
  static cachedRelativeCos = null;
  static cachedRelativeSin = null;
  
  // Initialize trigonometric lookup tables for improved raycasting performance
  // This precomputes cosine and sine values for relative ray angles to avoid
  // expensive trigonometric calculations during rendering
  static initializeTrigTables(width) {
    // Only initialize if width has changed or tables haven't been initialized
    if (Raycaster.width === width && Raycaster.relativeCosTable !== null && Raycaster.relativeSinTable !== null) {
      return;
    }
    
    // Store the width for which tables were computed
    Raycaster.width = width;
    
    // Create tables
    Raycaster.relativeCosTable = new Array(width);
    Raycaster.relativeSinTable = new Array(width);
    
    // Precompute cosine and sine values for relative angles for each column
    const halfFOV = GAME_CONSTANTS.FOV / 2;
    for (let x = 0; x < width; x++) {
      const relativeAngle = (x / width) * GAME_CONSTANTS.FOV - halfFOV;
      Raycaster.relativeCosTable[x] = Math.cos(relativeAngle);
      Raycaster.relativeSinTable[x] = Math.sin(relativeAngle);
    }
  }

  static precomputeRayDirections(playerAngle, width) {
    // Return early if we have valid cache
    if (Raycaster.lastPlayerAngle === playerAngle && Raycaster.cachedRayDirs) {
      return Raycaster.cachedRayDirs;
    }
    
    // Cache miss - compute fresh
    Raycaster.lastPlayerAngle = playerAngle;
    // Now we will create an array of enriched objects
    Raycaster.cachedRayDirs = new Array(width);
    
    const halfFOV = GAME_CONSTANTS.FOV / 2;
    const playerCos = Math.cos(playerAngle);
    const playerSin = Math.sin(playerAngle);
    
    for (let x = 0; x < width; x++) {
      const relativeAngle = (x / width) * GAME_CONSTANTS.FOV - halfFOV;
      const relativeCos = Math.cos(relativeAngle);
      const relativeSin = Math.sin(relativeAngle);
      
      // Calculate the final ray direction vector
      const rayDirX = playerCos * relativeCos - playerSin * relativeSin;
      const rayDirY = playerSin * relativeCos + playerCos * relativeSin;
      
      // Precompute the inverse values for DDA!
      const deltaDistX = Math.abs(1 / rayDirX);
      const deltaDistY = Math.abs(1 / rayDirY);
      
      // Store an object with all the precomputed goodies for this ray
      Raycaster.cachedRayDirs[x] = {
        x: rayDirX,
        y: rayDirY,
        deltaDistX: deltaDistX,
        deltaDistY: deltaDistY
      };
    }
    
    return Raycaster.cachedRayDirs;
  }

  // Call this when screen size changes or on level load
  static invalidateCache() {
    Raycaster.lastPlayerAngle = null;
    Raycaster.cachedRayDirs = null;
    Raycaster.cachedRelativeCos = null;
    Raycaster.cachedRelativeSin = null;
  }

  // Cast a ray and return distance to wall
  // Uses precomputed direction vectors for maximum performance
  // @param rayDirX, rayDirY - Precomputed direction of the ray (unit vector)
  // @param playerDirX, playerDirY - Precomputed direction of the player (unit vector)
  static castRay(playerX, playerY, rayDirX, rayDirY, playerDirX, playerDirY, isMoving, currentMove, moveProgress) {
      
      // ---------- ray origin ----------
      // Center the player within the exploded cell
      const playerCenterX = playerX + (EXPLOSION_FACTOR / 2);
      const playerCenterY = playerY + (EXPLOSION_FACTOR / 2);
      
      // If moving, calculate intermediate position
      let actualX = playerCenterX;
      let actualY = playerCenterY;
      
      if (isMoving && currentMove && currentMove.type === 'move') {
        const progress = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
        actualX = playerCenterX + currentMove.dx * progress;
        actualY = playerCenterY + currentMove.dy * progress;
      }

      // safety offsets - USE PRECOMPUTED DIRECTIONS NOW!
      actualX -= (GAME_CONSTANTS.COLLISION_MARGIN * EXPLOSION_FACTOR) * rayDirX;
      actualY -= (GAME_CONSTANTS.COLLISION_MARGIN * EXPLOSION_FACTOR) * rayDirY;
      actualX -= (GAME_CONSTANTS.FRONT_STOP_DISTANCE * EXPLOSION_FACTOR) * playerDirX;
      actualY -= (GAME_CONSTANTS.FRONT_STOP_DISTANCE * EXPLOSION_FACTOR) * playerDirY;

      // ---------- DDA ----------
      let mapX = Math.floor(actualX);
      let mapY = Math.floor(actualY);
      const deltaDistX = Math.abs(1 / rayDirX);
      const deltaDistY = Math.abs(1 / rayDirY);

      let stepX, stepY, sideDistX, sideDistY;
      if (rayDirX < 0) { stepX = -1; sideDistX = (actualX - mapX) * deltaDistX; }
      else { stepX = 1; sideDistX = (mapX + 1 - actualX) * deltaDistX; }
      if (rayDirY < 0) { stepY = -1; sideDistY = (actualY - mapY) * deltaDistY; }
      else { stepY = 1; sideDistY = (mapY + 1 - actualY) * deltaDistY; }

      let hit = 0, side, isThinWall = false;
      let stepCount = 0;
      const MAX_STEPS = grid.length + grid[0].length;   // diagonal of the map
      while (hit === 0) {
        if (++stepCount > MAX_STEPS) break;
        if (sideDistX < sideDistY) {
          sideDistX += deltaDistX;
          mapX += stepX;
          side = 0;

          /* ----- vertical thin-wall faces (left/right of cell) ----- */
          const vCol = (stepX > 0) ? mapX : mapX + 1;          // column line we cross
          if (mapY >= 0 && mapY < verticalWalls.length &&
              vCol >= 0 && vCol < verticalWalls[0].length &&
              verticalWalls[mapY][vCol] > 0) {
            hit = 1;  isThinWall = true;
          }

          /* ----- horizontal thin-wall EDGES (top/bottom of cell) ----- */
          const hRow = (stepY > 0) ? mapY : mapY + 1;          // row line we cross
          if (!hit && mapX >= 0 && mapX < horizontalWalls[0].length &&
              hRow >= 0 && hRow < horizontalWalls.length &&
              horizontalWalls[hRow][mapX] > 0) {
            hit = 1;  isThinWall = true;
          }
        } else {
          sideDistY += deltaDistY;
          mapY += stepY;
          side = 1;

          /* ----- horizontal thin-wall faces (top/bottom of cell) ----- */
          const hRow = (stepY > 0) ? mapY : mapY + 1;          // row line we cross
          if (mapX >= 0 && mapX < horizontalWalls[0].length &&
              hRow >= 0 && hRow < horizontalWalls.length &&
              horizontalWalls[hRow][mapX] > 0) {
            hit = 1;  isThinWall = true;
          }

          /* ----- vertical thin-wall EDGES (left/right of cell) ----- */
          const vCol = (stepX > 0) ? mapX : mapX + 1;          // column line we cross
          if (!hit && mapY >= 0 && mapY < verticalWalls.length &&
              vCol >= 0 && vCol < verticalWalls[0].length &&
              verticalWalls[mapY][vCol] > 0) {
            hit = 1;  isThinWall = true;
          }
        }
        
        // Check for solid blocks
        if (!isThinWall && (!Raycaster.isInBounds(mapX, mapY) || grid[mapX][mapY] > 0)) {
          hit = 1;
        }
      }

      // ---------- distance ----------
      const perpWallDist = (side === 0)
        ? (mapX - actualX + (1 - stepX) / 2) / rayDirX
        : (mapY - actualY + (1 - stepY) / 2) / rayDirY;

      // ---------- fisheye correction ----------
      // USE THE DOT PRODUCT IDENTITY FOR cos(rayAngle - playerAngle)
      // cos(θ) = (rayDirX * playerDirX) + (rayDirY * playerDirY)
      const distCorrected = perpWallDist * ((rayDirX * playerDirX) + (rayDirY * playerDirY));

      // ---------- texture coordinate (pushed + nudged) ----------
      const pushBack = 0.08;
      const wolfOffset = 0.00125;

      let hitX, hitY;
      if (side === 0) { // EW wall
        hitX = mapX + (1 - stepX) / 2;
        hitY = actualY + perpWallDist * rayDirY;
      } else { // NS wall
        hitX = actualX + perpWallDist * rayDirX;
        hitY = mapY + (1 - stepY) / 2;
      }

      hitX += wolfOffset * rayDirX; // half-texel **into** the tile
      hitY += wolfOffset * rayDirY;

      // apply push-back after the nudge
      hitX -= pushBack * rayDirX;
      hitY -= pushBack * rayDirY;

      // ----- map hit back to the original (pre-explosion) cell -----
      const origX = Math.floor(hitX / EXPLOSION_FACTOR);
      const origY = Math.floor(hitY / EXPLOSION_FACTOR);
      hitX = (hitX - origX * EXPLOSION_FACTOR) / EXPLOSION_FACTOR;
      hitY = (hitY - origY * EXPLOSION_FACTOR) / EXPLOSION_FACTOR;

      let wallX = (side === 0) ? hitY : hitX;
      wallX -= Math.floor(wallX); // 0-1

      return { distance: distCorrected, side: side, wallX: wallX, isThinWall: isThinWall };
  }
  
  // Check if coordinates are within map bounds
  static isInBounds(x, y) {
    return x >= 0 && x < grid.length && y >= 0 && y < grid[0].length;
  }
}

export default Raycaster;