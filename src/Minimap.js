// Minimap component - OPTIMIZED WITH TRIG TABLES

import { GAME_CONSTANTS } from './constants.js';
import { originalGrid, originalHorizontalWalls, originalVerticalWalls } from './engine/map.js';
import { TrigTables } from './trigTables.js';
import { getPlayerCenterCoordinate } from './utils.js';

class Minimap {
  constructor(width, height) {
    this.width = width;
    this.height = height;
  }
  
  // Render minimap
  render(ctx, playerX, playerY, playerDirection, isMoving, currentMove, currentFrame) {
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
    
    // Draw player (player coordinates are in original grid coordinates)
    const playerCenterX = getPlayerCenterCoordinate(playerX);
    const playerCenterY = getPlayerCenterCoordinate(playerY);
    
    // Convert direction to angle index for rendering
    const playerAngleIndex = TrigTables.directionToAngleIndex(playerDirection);
    
    // If moving, calculate intermediate position
    let actualX = playerCenterX;
    let actualY = playerCenterY;
    let actualPlayerAngleIndex = playerAngleIndex;
    
    if (isMoving && currentMove) {
      if (currentMove.type === 'move') {
        // Integer-based movement interpolation
        actualX = playerCenterX + (currentMove.dx * currentFrame) / GAME_CONSTANTS.MOVE_FRAMES;
        actualY = playerCenterY + (currentMove.dy * currentFrame) / GAME_CONSTANTS.MOVE_FRAMES;
      } else if (currentMove.type === 'rotate') {
        const startAngleIndex = TrigTables.directionToAngleIndex(currentMove.startDirection);
        const endAngleIndex = TrigTables.directionToAngleIndex(currentMove.endDirection);
        
        let delta = endAngleIndex - startAngleIndex;
        const totalAngles = TrigTables.totalAngles;
        
        if (delta > totalAngles / 2) delta -= totalAngles;
        if (delta < -totalAngles / 2) delta += totalAngles;
        
        // Discrete angle steps - no floating point!
        actualPlayerAngleIndex = startAngleIndex + Math.round((delta * currentFrame) / GAME_CONSTANTS.MOVE_FRAMES);
        actualPlayerAngleIndex = (actualPlayerAngleIndex + totalAngles) % totalAngles;
      }
    }
    
    const playerScreenX = actualX * cellWidth;
    const playerScreenY = actualY * cellHeight;
    
    // Draw player as a circle
    ctx.fillStyle = '#3498db';
    ctx.beginPath();
    ctx.arc(playerScreenX, playerScreenY, Math.min(cellWidth, cellHeight) / 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw player direction as a line - USING TRIG TABLE LOOKUPS!
    const dirLength = Math.min(cellWidth, cellHeight) / 2;
    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playerScreenX, playerScreenY);
    ctx.lineTo(
      playerScreenX + TrigTables.cos(actualPlayerAngleIndex) * dirLength,
      playerScreenY + TrigTables.sin(actualPlayerAngleIndex) * dirLength
    );
    ctx.stroke();
  }
}

export default Minimap;