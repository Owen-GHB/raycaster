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
  render(ctx, playerX, playerY, playerAngleIndex) {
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
    for (let i = 0; i < originalHorizontalWalls.length; i++) {
      for (let j = 0; j < originalHorizontalWalls[0].length; j++) {
        if (originalHorizontalWalls[i][j] === 1) {
          ctx.beginPath();
          ctx.moveTo(j * cellWidth, i * cellHeight);
          ctx.lineTo((j + 1) * cellWidth, i * cellHeight);
          ctx.stroke();
        }
      }
    }
    
    // Draw vertical walls (using original walls directly)
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 3;
    // Vertical walls are between columns, so we have 9 columns for 8 grid columns
    for (let i = 0; i < originalVerticalWalls.length; i++) {
      for (let j = 0; j < originalVerticalWalls[0].length; j++) {
        if (originalVerticalWalls[i][j] === 1) {
          ctx.beginPath();
          ctx.moveTo(j * cellWidth, i * cellHeight);
          ctx.lineTo(j * cellWidth, (i + 1) * cellHeight);
          ctx.stroke();
        }
      }
    }
    
    // Draw grid lines
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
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
    
    // Player angle index is already provided by caller
    const actualPlayerAngleIndex = playerAngleIndex;
    
    // Calculate intermediate position (already interpolated by caller)
    const actualX = playerCenterX;
    const actualY = playerCenterY;
    
    // Convert to screen coordinates for rendering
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