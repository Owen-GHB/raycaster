import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import Game from './Game';
import Controls from './controls';

export default function App() {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const controlsRef = useRef(null);
  const animationRef = useRef(null);
  const lastFrameTimeRef = useRef(null);

  // Initialize game and controls
  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = 800;
    canvas.height = 600;
    
    gameRef.current = new Game(canvas.width, canvas.height);
    controlsRef.current = new Controls();
    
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
      const game = gameRef.current;
      
      // Update game (process movement animations)
      game.update(deltaTime);
      
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Render scene
      game.render(ctx);
      
      // Render minimap
      game.renderMinimap(ctx, canvas.width - 150, 10, 140, 140);
      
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
    const game = gameRef.current;
    const controls = controlsRef.current;
    if (!game || !controls) return;
    
    controls.handleKeyDown(e, game.player);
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