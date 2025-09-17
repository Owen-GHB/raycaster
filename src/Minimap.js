// Minimap component

import { GAME_CONSTANTS } from './constants.js';
import { originalGrid, originalHorizontalWalls, originalVerticalWalls } from './engine/map.js';
import { directionToAngle } from './utils.js';

class Minimap {
  constructor(width, height) {
    this.width = width;
    this.height = height;
  }
  
  // Render minimap
  render(ctx, playerX, playerY, playerDirection, isMoving, currentMove, moveProgress) {
    // Use original grid dimensions for minimap (8x8)
    const originalMapWidth = 8;
    const originalMapHeight = 8;
    const cellWidth = this.width / originalMapWidth;
    const cellHeight = this.height / originalMapHeight;
    
    // Draw map background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, this.width, this.height);
    
    // Draw grid cells (using original grid directly)
    for (let i = 0; i < originalMapWidth; i++) {
      for (let j = 0; j < originalMapHeight; j++) {
        // Check if the original grid cell is a wall
        if (originalGrid[i][j] === 1) {
          ctx.fillStyle = '#e74c3c';
          ctx.fillRect(i * cellWidth, j * cellHeight, cellWidth, cellHeight);
        }
      }
    }
    
    // Draw horizontal walls (using original walls directly)
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 3;
    // Horizontal walls are between rows, so we have 9 rows for 8 grid rows
    for (let j = 0; j <= originalMapHeight; j++) {
      for (let i = 0; i < originalMapWidth; i++) {
        // Check if the original horizontal wall is present
        if (originalHorizontalWalls[j][i] === 1) {
          ctx.beginPath();
          ctx.moveTo(i * cellWidth, j * cellHeight);
          ctx.lineTo((i + 1) * cellWidth, j * cellHeight);
          ctx.stroke();
        }
      }
    }
    
    // Draw vertical walls (using original walls directly)
    for (let j = 0; j < originalMapHeight; j++) {
      for (let i = 0; i <= originalMapWidth; i++) {
        // Check if the original vertical wall is present
        if (originalVerticalWalls[j][i] === 1) {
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
    
    // Draw player (player coordinates are now in original grid coordinates)
    const playerCenterX = playerX + 0.5;
    const playerCenterY = playerY + 0.5;
    
    // Convert direction to angle for rendering
    const playerAngle = directionToAngle(playerDirection);
    
    // If moving, calculate intermediate position
    let actualX = playerCenterX;
    let actualY = playerCenterY;
    let actualPlayerAngle = playerAngle;
    
    if (isMoving && currentMove) {
      const progress = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
      if (currentMove.type === 'move') {
        actualX = playerCenterX + currentMove.dx * progress;
        actualY = playerCenterY + currentMove.dy * progress;
      } else if (currentMove.type === 'rotate') {
        // Convert start and end directions to angles for interpolation
        const startAngle = directionToAngle(currentMove.startDirection);
        const endAngle = directionToAngle(currentMove.endDirection);
        // Handle angle interpolation across the 0/2π boundary
        let deltaAngle = endAngle - startAngle;
        if (deltaAngle > Math.PI) deltaAngle -= 2 * Math.PI;
        if (deltaAngle < -Math.PI) deltaAngle += 2 * Math.PI;
        actualPlayerAngle = startAngle + deltaAngle * progress;
      }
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