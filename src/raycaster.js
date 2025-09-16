// Raycasting logic

import { grid, horizontalWalls, verticalWalls } from './map.js';
import { GAME_CONSTANTS } from './constants.js';

// Use the explosion factor from constants
const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;

class Raycaster {
  // Cast a ray and return distance to wall
  static castRay(playerX, playerY, playerAngle, angle, isMoving, currentMove, moveProgress) {
    // ---------- normalise angle ----------
    angle = angle % (2 * Math.PI);
    if (angle < 0) angle += 2 * Math.PI;
    const rayDirX = Math.cos(angle);
    const rayDirY = Math.sin(angle);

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

    // safety offsets
    actualX -= (GAME_CONSTANTS.COLLISION_MARGIN * EXPLOSION_FACTOR) * Math.cos(angle);
    actualY -= (GAME_CONSTANTS.COLLISION_MARGIN * EXPLOSION_FACTOR) * Math.sin(angle);
    actualX -= (GAME_CONSTANTS.FRONT_STOP_DISTANCE * EXPLOSION_FACTOR) * Math.cos(playerAngle);
    actualY -= (GAME_CONSTANTS.FRONT_STOP_DISTANCE * EXPLOSION_FACTOR) * Math.sin(playerAngle);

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

    let hit = 0, side;
    while (hit === 0) {
      if (sideDistX < sideDistY) { sideDistX += deltaDistX; mapX += stepX; side = 0; }
      else { sideDistY += deltaDistY; mapY += stepY; side = 1; }
      // Treat out of bounds as walls
      if (!Raycaster.isInBounds(mapX, mapY) || grid[mapX][mapY] > 0) hit = 1;
    }

    // ---------- distance ----------
    const perpWallDist = (side === 0)
      ? (mapX - actualX + (1 - stepX) / 2) / rayDirX
      : (mapY - actualY + (1 - stepY) / 2) / rayDirY;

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

    let wallX = (side === 0) ? hitY : hitX;
    wallX -= Math.floor(wallX); // 0-1

    // ---------- fisheye removal ----------
    const distCorrected = perpWallDist * Math.cos(angle - playerAngle);

    return { distance: distCorrected, side: side, wallX: wallX };
  }
  
  // Check if coordinates are within map bounds
  static isInBounds(x, y) {
    return x >= 0 && x < grid.length && y >= 0 && y < grid[0].length;
  }
}

export default Raycaster;