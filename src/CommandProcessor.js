// CommandProcessor.js - Handles command queue management

export class CommandProcessor {
  constructor(engine, onCommandProcessed) {
    this.engine = engine;
    this.onCommandProcessed = onCommandProcessed || (() => {});
    this.commandQueue = [];
  }

  // Queue move forward command
  queueMoveForward() {
    this.commandQueue.push({ command: 'move', args: 'forward' });
    this.processNextCommand();
  }

  // Queue move backward command
  queueMoveBackward() {
    this.commandQueue.push({ command: 'move', args: 'backward' });
    this.processNextCommand();
  }

  // Queue turn left command
  queueTurnLeft() {
    this.commandQueue.push({ command: 'turn', args: 'left' });
    this.processNextCommand();
  }

  // Queue turn right command
  queueTurnRight() {
    this.commandQueue.push({ command: 'turn', args: 'right' });
    this.processNextCommand();
  }

  // Queue turn around command
  queueTurnAround() {
    this.commandQueue.push({ command: 'turn', args: 'around' });
    this.processNextCommand();
  }

  // Queue move left (strafe) command
  queueMoveLeft() {
    this.commandQueue.push({ command: 'move', args: 'left' });
    this.processNextCommand();
  }

  // Queue move right (strafe) command
  queueMoveRight() {
    this.commandQueue.push({ command: 'move', args: 'right' });
    this.processNextCommand();
  }

  // Process the next command in the queue
  processNextCommand() {
    // Get the next command
    const command = this.commandQueue.shift();
    
    // If no command, we're done
    if (!command) {
      return;
    }

    // Send command to engine and get response
    const response = this.engine.processCommand(command);

    // Handle response
    if (response.error) {
      // Continue processing next command
      this.processNextCommand();
      return;
    }

    // Notify that command was processed
    this.onCommandProcessed(response);

    // Process next command
    this.processNextCommand();
  }
}

export default CommandProcessor;