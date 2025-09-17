// Controls/input handling

class Controls {
  constructor() {
    this.commandBuffer = [];
  }
  
  // Handle keyboard input
  handleKeyDown(e, gameUIController) {
    // Prevent default behavior for arrow keys to avoid scrolling
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }
    
    // Check if shift key is pressed
    const isShiftPressed = e.shiftKey;
    
    switch (e.key) {
      case 'ArrowUp':
        gameUIController.queueMoveForward();
        break;
      case 'ArrowDown':
        if (isShiftPressed) {
          gameUIController.queueMoveBackward();
        } else {
          gameUIController.queueTurnAround();
        }
        break;
      case 'ArrowLeft':
        if (isShiftPressed) {
          gameUIController.queueMoveLeft();
        } else {
          gameUIController.queueTurnLeft();
        }
        break;
      case 'ArrowRight':
        if (isShiftPressed) {
          gameUIController.queueMoveRight();
        } else {
          gameUIController.queueTurnRight();
        }
        break;
    }
  }
}

export default Controls;