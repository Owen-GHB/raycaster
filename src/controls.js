// Controls/input handling

class Controls {
  constructor() {
    this.commandBuffer = [];
  }
  
  // Handle keyboard input
  handleKeyDown(e, player) {
    // Prevent default behavior for arrow keys to avoid scrolling
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }
    
    switch (e.key) {
      case 'ArrowUp':
        player.queueMoveForward();
        break;
      case 'ArrowDown':
        player.queueMoveBackward();
        break;
      case 'ArrowLeft':
        player.queueTurnLeft();
        break;
      case 'ArrowRight':
        player.queueTurnRight();
        break;
    }
  }
}

export default Controls;