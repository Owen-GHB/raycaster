// Simple Raycasting Engine

class Raycaster {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    
    // Define a simple map (1 = wall, 0 = empty space)
    this.map = [
      [1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 1, 1, 0, 0, 1],
      [1, 0, 0, 1, 1, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 1, 1, 1, 1]
    ];
    
    // Player position (grid-based)
    this.playerX = 1;
    this.playerY = 1;
    this.playerAngle = 0; // 0 = east, Math.PI/2 = south, Math.PI = west, 3*Math.PI/2 = north
    
    // Collision margin to prevent standing inside walls
    this.collisionMargin = 0.2; // 0.2 of a cell distance
    
    // Movement animation state
    this.isMoving = false;
    this.moveProgress = 0;
    this.moveDuration = 0.4; // seconds
    this.moveFrames = 25;
    this.frameTime = this.moveDuration / this.moveFrames; // seconds per frame
    
    // Current move details
    this.currentMove = null;
    
    // Command buffer
    this.commandBuffer = [];
    
    // Field of view
    this.FOV = Math.PI / 3; // 60 degrees
    
    // Raycasting settings
    this.precision = 64; // Number of rays
    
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
  
  // Check if coordinates are within map bounds
  isInBounds(x, y) {
    return x >= 0 && x < this.map.length && y >= 0 && y < this.map[0].length;
  }
  
  // Cast a ray and return distance to wall
  castRay(angle) {
    // Normalize angle
    angle = angle % (2 * Math.PI);
    if (angle < 0) angle += 2 * Math.PI;
    
    // Ray direction
    const rayDirX = Math.cos(angle);
    const rayDirY = Math.sin(angle);
    
    // Player's current map square (center of the grid cell)
    const playerCenterX = this.playerX + 0.5;
    const playerCenterY = this.playerY + 0.5;
    
    // If moving, calculate intermediate position
    let actualX = playerCenterX;
    let actualY = playerCenterY;
    
    if (this.isMoving && this.currentMove) {
      const progress = this.moveProgress / this.moveFrames;
      switch (this.currentMove.type) {
        case 'move':
          actualX = playerCenterX + this.currentMove.dx * progress;
          actualY = playerCenterY + this.currentMove.dy * progress;
          break;
        case 'rotate':
          // For rotation, we use the current angle
          break;
      }
    }
    
    // Step back along the ray direction to ensure we're not inside a wall
    actualX = actualX - this.collisionMargin * Math.cos(angle);
    actualY = actualY - this.collisionMargin * Math.sin(angle);
    
    let mapX = Math.floor(actualX);
    let mapY = Math.floor(actualY);
    
    // Length of ray from current position to next x or y-side
    let deltaDistX = Math.abs(1 / rayDirX);
    let deltaDistY = Math.abs(1 / rayDirY);
    
    // Direction to step in x or y direction (either +1 or -1)
    let stepX, stepY;
    
    // Length of ray from one side to next in map
    let sideDistX, sideDistY;
    
    // Calculate step and initial sideDist
    if (rayDirX < 0) {
      stepX = -1;
      sideDistX = (actualX - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - actualX) * deltaDistX;
    }
    
    if (rayDirY < 0) {
      stepY = -1;
      sideDistY = (actualY - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - actualY) * deltaDistY;
    }
    
    // Perform DDA (Digital Differential Analysis)
    let hit = 0; // Was there a wall hit?
    let side; // Was a NS or a EW wall hit?
    let wallX; // Where exactly the wall was hit (for texture mapping)
    
    while (hit === 0) {
      // Jump to next map square, either in x-direction, or in y-direction
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      
      // Check if ray has hit a wall or out of bounds
      if (!this.isInBounds(mapX, mapY) || this.map[mapX][mapY] > 0) {
        hit = 1;
      }
    }
    
    // Calculate distance projected on camera direction
    let perpWallDist;
    if (side === 0) {
      perpWallDist = (mapX - actualX + (1 - stepX) / 2) / rayDirX;
      wallX = actualY + perpWallDist * rayDirY;
    } else {
      perpWallDist = (mapY - actualY + (1 - stepY) / 2) / rayDirY;
      wallX = actualX + perpWallDist * rayDirX;
    }
    
    // --- fisheye removal ---------------------------------------------
    const deltaRayAngle = angle - this.playerAngle;   // angle of this ray
    perpWallDist *= Math.cos(deltaRayAngle);             // project to camera plane
    
    // Calculate where the wall was hit (for texture coordinate)
    wallX -= Math.floor(wallX);
    
    return {
      distance: perpWallDist,
      side: side,
      wallX: wallX
    };
  }
  
  // Render the scene
  render(ctx) {
    // 1. remember the *logical* angle we must not change
    const savedAngle = this.playerAngle;

    // 2. if we are rotating, override playerAngle with the *interpolated* one
    if (this.isMoving && this.currentMove && this.currentMove.type === 'rotate') {
      const p = this.moveProgress / this.moveFrames;
      this.playerAngle = this.currentMove.startAngle + this.currentMove.deltaAngle * p;
    }

    // Draw ceiling and floor
    ctx.fillStyle = '#2980b9';
    ctx.fillRect(0, 0, this.width, this.height / 2);
    
    ctx.fillStyle = '#7f8c8d';
    ctx.fillRect(0, this.height / 2, this.width, this.height / 2);
    
    // Cast rays and draw walls
    for (let x = 0; x < this.width; x++) {
      // Calculate ray angle using the (possibly interpolated) player angle
      const rayAngle = this.playerAngle - this.FOV / 2 + (x / this.width) * this.FOV;
      
      // Cast ray
      const ray = this.castRay(rayAngle);
      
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
    
    // 3. restore logical angle for next update
    this.playerAngle = savedAngle;
  }
  
  // Render minimap
  renderMinimap(ctx, x, y, width, height) {
    const mapWidth = this.map.length;
    const mapHeight = this.map[0].length;
    const cellWidth = width / mapWidth;
    const cellHeight = height / mapHeight;
    
    // Draw map background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(x, y, width, height);
    
    // Draw grid cells
    for (let i = 0; i < mapWidth; i++) {
      for (let j = 0; j < mapHeight; j++) {
        if (this.map[i][j] === 1) {
          ctx.fillStyle = '#e74c3c';
          ctx.fillRect(x + i * cellWidth, y + j * cellHeight, cellWidth, cellHeight);
        }
      }
    }
    
    // Draw grid lines
    ctx.strokeStyle = '#7f8c8d';
    ctx.lineWidth = 1;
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
    const playerCenterX = this.playerX + 0.5;
    const playerCenterY = this.playerY + 0.5;
    
    // If moving, calculate intermediate position
    let actualX = playerCenterX;
    let actualY = playerCenterY;
    
    if (this.isMoving && this.currentMove && this.currentMove.type === 'move') {
      const progress = this.moveProgress / this.moveFrames;
      actualX = playerCenterX + this.currentMove.dx * progress;
      actualY = playerCenterY + this.currentMove.dy * progress;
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
    let actualAngle = this.playerAngle;
    if (this.isMoving && this.currentMove && this.currentMove.type === 'rotate') {
      const p = this.moveProgress / this.moveFrames;
      actualAngle = this.currentMove.startAngle + this.currentMove.deltaAngle * p;
    }
    
    ctx.strokeStyle = '#3498db';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playerScreenX, playerScreenY);
    ctx.lineTo(
      playerScreenX + Math.cos(actualAngle) * dirLength,
      playerScreenY + Math.sin(actualAngle) * dirLength
    );
    ctx.stroke();
  }
  
  // Update movement animation
  update(deltaTime) {
    if (!this.isMoving && this.commandBuffer.length > 0) {
      // Start next move
      const command = this.commandBuffer.shift();
      this.startMove(command);
    }
    
    if (this.isMoving) {
      // Update move progress
      this.moveProgress += deltaTime / this.frameTime;
      
      if (this.moveProgress >= this.moveFrames) {
        // Finish move
        this.finishMove();
      }
    }
  }
  
  // Start a move
  startMove(command) {
    this.isMoving = true;
    this.moveProgress = 0;
    this.currentMove = command;
  }
  
  // Finish a move
  finishMove() {
    // Apply final position/rotation
    if (this.currentMove) {
      switch (this.currentMove.type) {
        case 'move':
          this.playerX += this.currentMove.dx;
          this.playerY += this.currentMove.dy;
          break;
        case 'rotate':
          this.playerAngle = this.currentMove.endAngle;
          // Normalize angle
          this.playerAngle = this.playerAngle % (2 * Math.PI);
          if (this.playerAngle < 0) this.playerAngle += 2 * Math.PI;
          break;
      }
    }
    
    // Reset move state
    this.isMoving = false;
    this.moveProgress = 0;
    this.currentMove = null;
  }
  
  // Check if a position with margin is valid (not inside a wall)
  isPositionValidWithMargin(x, y) {
    // Check the four corners of the margin box
    const halfMargin = this.collisionMargin / 2;
    const corners = [
      { x: x - halfMargin, y: y - halfMargin },  // top-left
      { x: x + halfMargin, y: y - halfMargin },  // top-right
      { x: x - halfMargin, y: y + halfMargin },  // bottom-left
      { x: x + halfMargin, y: y + halfMargin }   // bottom-right
    ];
    
    // Check if any corner is inside a wall or out of bounds
    for (const corner of corners) {
      const mapX = Math.floor(corner.x);
      const mapY = Math.floor(corner.y);
      if (!this.isInBounds(mapX, mapY) || this.map[mapX][mapY] > 0) {
        return false;
      }
    }
    
    return true;
  }
  
  // Queue move forward command
  queueMoveForward() {
    const dx = Math.round(Math.cos(this.playerAngle));
    const dy = Math.round(Math.sin(this.playerAngle));
    const newX = this.playerX + dx;
    const newY = this.playerY + dy;
    
    // Check for collisions with margin
    const newCenterX = newX + 0.5;
    const newCenterY = newY + 0.5;
    if (this.isPositionValidWithMargin(newCenterX, newCenterY)) {
      this.commandBuffer.push({
        type: 'move',
        dx: dx,
        dy: dy
      });
    }
  }
  
  // Queue move backward command
  queueMoveBackward() {
    const dx = -Math.round(Math.cos(this.playerAngle));
    const dy = -Math.round(Math.sin(this.playerAngle));
    const newX = this.playerX + dx;
    const newY = this.playerY + dy;
    
    // Check for collisions with margin
    const newCenterX = newX + 0.5;
    const newCenterY = newY + 0.5;
    if (this.isPositionValidWithMargin(newCenterX, newCenterY)) {
      this.commandBuffer.push({
        type: 'move',
        dx: dx,
        dy: dy
      });
    }
  }
  
  // Queue turn left command
  queueTurnLeft() {
    this.commandBuffer.push({
      type: 'rotate',
      startAngle: this.playerAngle,
      endAngle: this.playerAngle - Math.PI / 2,
      deltaAngle: -Math.PI / 2
    });
  }
  
  // Queue turn right command
  queueTurnRight() {
    this.commandBuffer.push({
      type: 'rotate',
      startAngle: this.playerAngle,
      endAngle: this.playerAngle + Math.PI / 2,
      deltaAngle: Math.PI / 2
    });
  }
  
  // Queue turn around command
  queueTurnAround() {
    // 50/50 chance of turning clockwise or counter-clockwise
    const delta = Math.random() < 0.5 ? Math.PI : -Math.PI;
    
    this.commandBuffer.push({
      type: 'rotate',
      startAngle: this.playerAngle,
      endAngle: this.playerAngle + delta,
      deltaAngle: delta
    });
  }
}

export default Raycaster;