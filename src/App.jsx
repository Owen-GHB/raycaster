import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import Raycaster from './Raycaster';

export default function App() {
  const canvasRef = useRef(null);
  const raycasterRef = useRef(null);
  const animationRef = useRef(null);
  const lastFrameTimeRef = useRef(null);

  // Initialize raycaster and start rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = 800;
    canvas.height = 600;
    
    raycasterRef.current = new Raycaster(canvas.width, canvas.height);
    
    // Focus the canvas to capture keyboard events
    canvas.focus();
    
    // Start rendering immediately
    const gameLoop = (timestamp) => {
      if (!lastFrameTimeRef.current) {
        lastFrameTimeRef.current = timestamp;
      }
      
      const deltaTime = (timestamp - lastFrameTimeRef.current) / 1000; // Convert to seconds
      lastFrameTimeRef.current = timestamp;
      
      const ctx = canvas.getContext('2d');
      const raycaster = raycasterRef.current;
      
      // Update raycaster (process movement animations)
      raycaster.update(deltaTime);
      
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Render scene
      raycaster.render(ctx);
      
      // Render minimap
      raycaster.renderMinimap(ctx, canvas.width - 150, 10, 140, 140);
      
      // Continue animation loop
      animationRef.current = requestAnimationFrame(gameLoop);
    };
    
    // Start the animation loop
    lastFrameTimeRef.current = null;
    animationRef.current = requestAnimationFrame(gameLoop);
    
    // Cleanup function
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // Handle keyboard input
  const handleKeyDown = (e) => {
    const raycaster = raycasterRef.current;
    if (!raycaster) return;
    
    // Prevent default behavior for arrow keys to avoid scrolling
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
    }
    
    switch (e.key) {
      case 'ArrowUp':
        raycaster.queueMoveForward();
        break;
      case 'ArrowDown':
        raycaster.queueMoveBackward();
        break;
      case 'ArrowLeft':
        raycaster.queueTurnLeft();
        break;
      case 'ArrowRight':
        raycaster.queueTurnRight();
        break;
    }
  };

  return (
    <div>
      <canvas 
        ref={canvasRef} 
        style={{ border: '1px solid #000' }} 
        tabIndex={0}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}