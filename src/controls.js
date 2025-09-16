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
    
    // Check if shift key is pressed
    const isShiftPressed = e.shiftKey;
    
    switch (e.key) {
      case 'ArrowUp':
        player.queueMoveForward();
        break;
      case 'ArrowDown':
        if (isShiftPressed) {
          player.queueMoveBackward();
        } else {
          player.queueTurnAround();
        }
        break;
      case 'ArrowLeft':
        if (isShiftPressed) {
          player.queueMoveLeft();
        } else {
          player.queueTurnLeft();
        }
        break;
      case 'ArrowRight':
        if (isShiftPressed) {
          player.queueMoveRight();
        } else {
          player.queueTurnRight();
        }
        break;
    }
  }
}

export default Controls;