// Minimap component

import { GAME_CONSTANTS } from './constants.js';
import { grid, horizontalWalls, verticalWalls, unexplodeCoordinate } from './map.js';

// Use the explosion factor from constants
const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;

class Minimap {
  constructor(width, height) {
    this.width = width;
    this.height = height;
  }
  
  // Render minimap
  render(ctx, playerX, playerY, playerAngle, isMoving, currentMove, moveProgress) {
    // Use original grid dimensions for minimap (8x8)
    const originalMapWidth = 8;
    const originalMapHeight = 8;
    const cellWidth = this.width / originalMapWidth;
    const cellHeight = this.height / originalMapHeight;
    
    // Draw map background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, this.width, this.height);
    
    // Draw grid cells (convert from exploded grid to original grid)
    for (let i = 0; i < originalMapWidth; i++) {
      for (let j = 0; j < originalMapHeight; j++) {
        // Check if any cell in the exploded grid section is a wall
        let isWall = false;
        for (let ei = i * EXPLOSION_FACTOR; ei < (i + 1) * EXPLOSION_FACTOR && !isWall; ei++) {
          for (let ej = j * EXPLOSION_FACTOR; ej < (j + 1) * EXPLOSION_FACTOR && !isWall; ej++) {
            if (ei < grid.length && ej < grid[0].length && grid[ei][ej] === 1) {
              isWall = true;
            }
          }
        }
        
        if (isWall) {
          ctx.fillStyle = '#e74c3c';
          ctx.fillRect(i * cellWidth, j * cellHeight, cellWidth, cellHeight);
        }
      }
    }
    
    // Draw horizontal walls (convert from exploded walls to original walls)
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 3;
    // Horizontal walls are between rows, so we have 9 rows for 8 grid rows
    for (let j = 0; j <= originalMapHeight; j++) {
      for (let i = 0; i < originalMapWidth; i++) {
        // Check if any cell in the exploded wall section is a wall
        let isWall = false;
        for (let ei = i * EXPLOSION_FACTOR; ei < (i + 1) * EXPLOSION_FACTOR && !isWall; ei++) {
          for (let ej = j * EXPLOSION_FACTOR; ej < j * EXPLOSION_FACTOR + 2 && !isWall; ej++) {
            if (ej < horizontalWalls.length && ei < horizontalWalls[0].length && horizontalWalls[ej][ei] === 1) {
              isWall = true;
            }
          }
        }
        
        if (isWall) {
          ctx.beginPath();
          ctx.moveTo(i * cellWidth, j * cellHeight);
          ctx.lineTo((i + 1) * cellWidth, j * cellHeight);
          ctx.stroke();
        }
      }
    }
    
    // Draw vertical walls (convert from exploded walls to original walls)
    for (let j = 0; j < originalMapHeight; j++) {
      for (let i = 0; i <= originalMapWidth; i++) {
        // Check if any cell in the exploded wall section is a wall
        let isWall = false;
        for (let ei = i * EXPLOSION_FACTOR; ei < i * EXPLOSION_FACTOR + 2 && !isWall; ei++) {
          for (let ej = j * EXPLOSION_FACTOR; ej < (j + 1) * EXPLOSION_FACTOR && !isWall; ej++) {
            if (ej < verticalWalls.length && ei < verticalWalls[0].length && verticalWalls[ej][ei] === 1) {
              isWall = true;
            }
          }
        }
        
        if (isWall) {
          ctx.beginPath();
          ctx.moveTo(i * cellWidth, j * cellHeight);
          ctx.lineTo(i * cellWidth, (j + 1) * cellHeight);
          ctx.stroke();
        }
      }
    }
    
    // Draw grid lines (lighter)
    ctx.strokeStyle = '#7f8c8d';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= originalMapWidth; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellWidth, 0);
      ctx.lineTo(i * cellWidth, this.height);
      ctx.stroke();
    }
    for (let j = 0; j <= originalMapHeight; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * cellHeight);
      ctx.lineTo(this.width, j * cellHeight);
      ctx.stroke();
    }
    
    // Draw player (convert from exploded coordinates to original coordinates)
    const originalPlayerX = unexplodeCoordinate(playerX);
    const originalPlayerY = unexplodeCoordinate(playerY);
    const playerCenterX = originalPlayerX + 0.5;
    const playerCenterY = originalPlayerY + 0.5;
    
    // If moving, calculate intermediate position
    let actualX = playerCenterX;
    let actualY = playerCenterY;
    
    if (isMoving && currentMove && currentMove.type === 'move') {
      const progress = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
      // Convert dx/dy back to original scale for minimap
      const originalDx = unexplodeCoordinate(currentMove.dx);
      const originalDy = unexplodeCoordinate(currentMove.dy);
      actualX = playerCenterX + originalDx * progress;
      actualY = playerCenterY + originalDy * progress;
    }
    
    const playerScreenX = actualX * cellWidth;
    const playerScreenY = actualY * cellHeight;
    
    // Draw player as a circle
    ctx.fillStyle = '#3498db';
    ctx.beginPath();
    ctx.arc(playerScreenX, playerScreenY, Math.min(cellWidth, cellHeight) / 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw player direction as a line
    const dirLength = Math.min(cellWidth, cellHeight) / 2;
    
    // Use the same interpolated angle as in render()
    let actualPlayerAngle = playerAngle;
    if (isMoving && currentMove && currentMove.type === 'rotate') {
      const p = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
      actualPlayerAngle = currentMove.startAngle + currentMove.deltaAngle * p;
    }
    
    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playerScreenX, playerScreenY);
    ctx.lineTo(
      playerScreenX + Math.cos(actualPlayerAngle) * dirLength,
      playerScreenY + Math.sin(actualPlayerAngle) * dirLength
    );
    ctx.stroke();
  }
}

export default Minimap;