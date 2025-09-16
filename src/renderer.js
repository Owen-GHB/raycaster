// Rendering logic for the raycaster

import { grid, horizontalWalls, verticalWalls } from './map.js';
import Raycaster from './raycaster.js';
import { GAME_CONSTANTS } from './constants.js';

// Use the explosion factor from constants
const EXPLOSION_FACTOR = GAME_CONSTANTS.EXPLOSION_FACTOR;

class Renderer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Texture
    this.wallTexture = null;
    this.textureLoaded = false;
    this.loadTexture();
  }
  
  // Load wall texture
  loadTexture() {
    this.wallTexture = new Image();
    this.wallTexture.src = './wall.png';
    
    // Set flag when texture is loaded
    this.wallTexture.onload = () => {
      this.textureLoaded = true;
    };
    
    // Handle loading errors
    this.wallTexture.onerror = () => {
      console.error('Failed to load wall texture');
      this.textureLoaded = false;
    };
  }
  
  // Render the scene
  render(ctx, playerX, playerY, playerAngle, isMoving, currentMove, moveProgress) {
    // If moving, calculate intermediate angle
    let actualAngle = playerAngle;
    if (isMoving && currentMove && currentMove.type === 'rotate') {
      const p = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
      actualAngle = currentMove.startAngle + currentMove.deltaAngle * p;
    }

    // Draw ceiling and floor
    ctx.fillStyle = '#2980b9';
    ctx.fillRect(0, 0, this.width, this.height / 2);
    
    ctx.fillStyle = '#7f8c8d';
    ctx.fillRect(0, this.height / 2, this.width, this.height / 2);
    
    // Cast rays and draw walls
    for (let x = 0; x < this.width; x++) {
      // Calculate ray angle using the (possibly interpolated) player angle
      const rayAngle = actualAngle - GAME_CONSTANTS.FOV / 2 + (x / this.width) * GAME_CONSTANTS.FOV;
      
      // Cast ray with movement interpolation
      const ray = Raycaster.castRay(playerX, playerY, actualAngle, rayAngle, isMoving, currentMove, moveProgress);
      
      // Avoid division by zero or very small numbers
      if (ray.distance <= 0.001) continue;
      
      // Calculate wall height - scaled by explosion factor to maintain visual proportions
      const wallHeight = Math.min(this.height, (this.height / ray.distance) * EXPLOSION_FACTOR);
      
      // Calculate wall top and bottom positions
      const wallTop = (this.height - wallHeight) / 2;
      
      // Texture mapping
      if (this.textureLoaded && this.wallTexture) {
        // Calculate texture coordinate
        let texX = Math.floor(ray.wallX * this.wallTexture.width);
        if ((ray.side === 0 && Math.cos(rayAngle) > 0) || 
            (ray.side === 1 && Math.sin(rayAngle) < 0)) {
          texX = this.wallTexture.width - texX - 1;
        }
        
        // Draw the wall slice with texture
        const sliceHeight = Math.min(this.height, wallHeight);
        
        // For thin walls, we adjust the width to make them visually thinner
        let drawWidth = 1;
        if (ray.isThinWall) {
          // Thin walls should appear thinner based on explosion factor
          // Calculate a width that represents the actual physical width
          //drawWidth = Math.max(1, Math.floor((2 / EXPLOSION_FACTOR) * 100));
        }
        
        ctx.drawImage(
          this.wallTexture,
          texX, 0, 1, this.wallTexture.height,
          x, wallTop, drawWidth, sliceHeight
        );
        
        // Darken side walls for depth effect
        if (ray.side === 1) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          ctx.fillRect(x, wallTop, drawWidth, sliceHeight);
        }
      } else {
        // Fallback to solid color if texture isn't loaded
        // Scale wall height by explosion factor to maintain visual proportions
        const scaledWallHeight = Math.min(this.height, (this.height / ray.distance) * EXPLOSION_FACTOR);
        const scaledWallTop = (this.height - scaledWallHeight) / 2;
        
        // For thin walls, we use a different color to distinguish them
        let wallColor = ray.side === 0 ? '#e74c3c' : '#c0392b';
        if (ray.isThinWall) {
          wallColor = ray.side === 0 ? '#3498db' : '#2980b9'; // Blue for thin walls
        }
        
        ctx.fillStyle = wallColor;
        ctx.fillRect(x, scaledWallTop, 1, scaledWallHeight);
      }
    }
  }
  
  // Render minimap
  renderMinimap(ctx, playerX, playerY, playerAngle, isMoving, currentMove, moveProgress, x, y, width, height) {
    // Use original grid dimensions for minimap (8x8)
    const originalMapWidth = 8;
    const originalMapHeight = 8;
    const cellWidth = width / originalMapWidth;
    const cellHeight = height / originalMapHeight;
    
    // Draw map background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(x, y, width, height);
    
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
          ctx.fillRect(x + i * cellWidth, y + j * cellHeight, cellWidth, cellHeight);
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
          ctx.moveTo(x + i * cellWidth, y + j * cellHeight);
          ctx.lineTo(x + (i + 1) * cellWidth, y + j * cellHeight);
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
          ctx.moveTo(x + i * cellWidth, y + j * cellHeight);
          ctx.lineTo(x + i * cellWidth, y + (j + 1) * cellHeight);
          ctx.stroke();
        }
      }
    }
    
    // Draw grid lines (lighter)
    ctx.strokeStyle = '#7f8c8d';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= originalMapWidth; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * cellWidth, y);
      ctx.lineTo(x + i * cellWidth, y + height);
      ctx.stroke();
    }
    for (let j = 0; j <= originalMapHeight; j++) {
      ctx.beginPath();
      ctx.moveTo(x, y + j * cellHeight);
      ctx.lineTo(x + width, y + j * cellHeight);
      ctx.stroke();
    }
    
    // Draw player (convert from exploded coordinates to original coordinates)
    const originalPlayerX = playerX / EXPLOSION_FACTOR;
    const originalPlayerY = playerY / EXPLOSION_FACTOR;
    const playerCenterX = originalPlayerX + 0.5;
    const playerCenterY = originalPlayerY + 0.5;
    
    // If moving, calculate intermediate position
    let actualX = playerCenterX;
    let actualY = playerCenterY;
    
    if (isMoving && currentMove && currentMove.type === 'move') {
      const progress = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
      // Convert dx/dy back to original scale for minimap
      const originalDx = currentMove.dx / EXPLOSION_FACTOR;
      const originalDy = currentMove.dy / EXPLOSION_FACTOR;
      actualX = playerCenterX + originalDx * progress;
      actualY = playerCenterY + originalDy * progress;
    }
    
    const playerScreenX = x + actualX * cellWidth;
    const playerScreenY = y + actualY * cellHeight;
    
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

export default Renderer;