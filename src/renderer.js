// Rendering logic for the raycaster

import { grid, horizontalWalls, verticalWalls } from './map.js';
import Raycaster from './raycaster.js';
import { GAME_CONSTANTS } from './constants.js';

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
    // 1. remember the *logical* angle we must not change
    const savedAngle = playerAngle;

    // 2. if we are rotating, override playerAngle with the *interpolated* one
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
      
      // Calculate wall height
      const wallHeight = Math.min(this.height, this.height / ray.distance);
      
      // Calculate wall top and bottom positions
      const wallTop = (this.height - wallHeight) / 2;
      
      // Texture mapping
      if (this.textureLoaded && this.wallTexture) {
        // Calculate texture coordinate
        let texX = Math.floor(ray.wallX * this.wallTexture.width);
        // ----- Wolf-style per-slice quantisation -----
        const texelPerSlice = this.wallTexture.width / (this.width / 1);
        texX = Math.round(texX / texelPerSlice) * texelPerSlice;
        if ((ray.side === 0 && Math.cos(rayAngle) > 0) || 
            (ray.side === 1 && Math.sin(rayAngle) < 0)) {
          texX = this.wallTexture.width - texX - 1;
        }
        
        // Draw textured wall slice
        const sliceHeight = Math.min(this.height, wallHeight);
        const srcHeight = this.wallTexture.height;
        const srcY = 0;
        
        // Draw the wall slice with texture
        ctx.drawImage(
          this.wallTexture,
          texX, srcY, 1, srcHeight,
          x, wallTop, 1, sliceHeight
        );
        
        // Darken side walls for depth effect
        if (ray.side === 1) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
          ctx.fillRect(x, wallTop, 1, sliceHeight);
        }
      } else {
        // Fallback to solid color if texture isn't loaded
        ctx.fillStyle = ray.side === 0 ? '#e74c3c' : '#c0392b';
        ctx.fillRect(x, wallTop, 1, wallHeight);
      }
    }
  }
  
  // Render minimap
  renderMinimap(ctx, playerX, playerY, playerAngle, isMoving, currentMove, moveProgress, x, y, width, height) {
    const mapWidth = grid.length;
    const mapHeight = grid[0].length;
    const cellWidth = width / mapWidth;
    const cellHeight = height / mapHeight;
    
    // Draw map background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(x, y, width, height);
    
    // Draw grid cells
    for (let i = 0; i < mapWidth; i++) {
      for (let j = 0; j < mapHeight; j++) {
        if (grid[i][j] === 1) {
          ctx.fillStyle = '#e74c3c';
          ctx.fillRect(x + i * cellWidth, y + j * cellHeight, cellWidth, cellHeight);
        }
      }
    }
    
    // Draw horizontal walls
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 3;
    for (let j = 0; j <= mapHeight; j++) {
      for (let i = 0; i < mapWidth; i++) {
        if (horizontalWalls[j] && horizontalWalls[j][i] > 0) {
          ctx.beginPath();
          ctx.moveTo(x + i * cellWidth, y + j * cellHeight);
          ctx.lineTo(x + (i + 1) * cellWidth, y + j * cellHeight);
          ctx.stroke();
        }
      }
    }
    
    // Draw vertical walls
    for (let j = 0; j < mapHeight; j++) {
      for (let i = 0; i <= mapWidth; i++) {
        if (verticalWalls[j] && verticalWalls[j][i] > 0) {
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
    for (let i = 0; i <= mapWidth; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * cellWidth, y);
      ctx.lineTo(x + i * cellWidth, y + height);
      ctx.stroke();
    }
    for (let j = 0; j <= mapHeight; j++) {
      ctx.beginPath();
      ctx.moveTo(x, y + j * cellHeight);
      ctx.lineTo(x + width, y + j * cellHeight);
      ctx.stroke();
    }
    
    // Draw player
    const playerCenterX = playerX + 0.5;
    const playerCenterY = playerY + 0.5;
    
    // If moving, calculate intermediate position
    let actualX = playerCenterX;
    let actualY = playerCenterY;
    
    if (isMoving && currentMove && currentMove.type === 'move') {
      const progress = moveProgress / GAME_CONSTANTS.MOVE_FRAMES;
      actualX = playerCenterX + currentMove.dx * progress;
      actualY = playerCenterY + currentMove.dy * progress;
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