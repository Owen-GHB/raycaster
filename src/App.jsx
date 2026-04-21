import { h } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import GameUIController from './GameUIController';
import Controls from './controls';
import PerformanceDisplay from './PerformanceDisplay';
import { GAME_CONSTANTS } from './constants.js';

export default function App() {
  const canvasRef = useRef(null);
  const minimapCanvasRef = useRef(null);
  const gameRef = useRef(null);
  const controlsRef = useRef(null);
  const animationRef = useRef(null);
  const lastFrameTimeRef = useRef(null);
  const [playerStats, setPlayerStats] = useState({ x: 0, y: 0, direction: 0 });
  const [performanceMetrics, setPerformanceMetrics] = useState({ fps: 0, floorTime: 0, wallTime: 0, renderTime: 0 });
  const [isCanvasFocused, setIsCanvasFocused] = useState(false);
  
  // FPS calculation variables
  const frameCountRef = useRef(0);
  const lastFpsUpdateRef = useRef(performance.now());

  // Initialize game and controls
  useEffect(() => {
    const canvas = canvasRef.current;
    const minimapCanvas = minimapCanvasRef.current;
    canvas.width = GAME_CONSTANTS.CANVAS_WIDTH;
    canvas.height = GAME_CONSTANTS.CANVAS_HEIGHT;
    
    // Set up minimap canvas
    minimapCanvas.width = 168;
    minimapCanvas.height = 168;
    
    gameRef.current = new GameUIController(canvas.width, canvas.height);
    controlsRef.current = new Controls();
    
    // Focus the canvas to capture keyboard events
    canvas.focus();
    setIsCanvasFocused(true); // Initially focused
    
    // Track focus events
    const handleFocus = () => setIsCanvasFocused(true);
    const handleBlur = () => setIsCanvasFocused(false);
    
    canvas.addEventListener('focus', handleFocus);
    canvas.addEventListener('blur', handleBlur);
    
    // Start rendering immediately
    const gameLoop = (timestamp) => {
      if (!lastFrameTimeRef.current) {
        lastFrameTimeRef.current = timestamp;
      }
      
      const deltaTime = (timestamp - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = timestamp;
      
      const ctx = canvas.getContext('2d');
      const minimapCtx = minimapCanvas.getContext('2d');
      const game = gameRef.current;
      
      // Update game (process movement animations)
      game.update(deltaTime);
      
      // Update player stats
      if (game) {
        const pos = game.getPlayerPosition();
        setPlayerStats({
          x: pos.x,
          y: pos.y,
          direction: pos.direction
        });
      }
      
      // Clear canvases
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      minimapCtx.clearRect(0, 0, minimapCanvas.width, minimapCanvas.height);
      
      // Render scene
      game.render(ctx);
      
      // Render minimap
      game.renderMinimap(minimapCtx);
      
      // Calculate FPS
      frameCountRef.current += 1;
      const now = performance.now();
      const timeSinceFpsUpdate = now - lastFpsUpdateRef.current;
      
      // Update FPS every second
      if (timeSinceFpsUpdate >= 1000) {
        const fps = Math.round((frameCountRef.current / timeSinceFpsUpdate) * 1000);
        frameCountRef.current = 0;
        lastFpsUpdateRef.current = now;
        
        // Get performance metrics from renderer
        if (game && game.renderer) {
          const rendererMetrics = game.renderer.getPerformanceMetrics();
          setPerformanceMetrics({
            fps: fps,
            floorTime: rendererMetrics.floorTime,
            wallTime: rendererMetrics.wallTime,
            renderTime: rendererMetrics.renderTime
          });
        }
      }
      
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
      canvas.removeEventListener('focus', handleFocus);
      canvas.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Handle keyboard input
  const handleKeyDown = (e) => {
    const game = gameRef.current;
    const controls = controlsRef.current;
    if (!game || !controls) return;
    
    controls.handleKeyDown(e, game);
  };

  // Handle click on canvas to focus
  const handleCanvasClick = () => {
    canvasRef.current?.focus();
  };

  return (
    <div>
      <h1>Raycasting Demo</h1>
      <div style={{ display: 'flex' }}>
        <canvas 
          ref={canvasRef} 
          style={{ 
            outline: isCanvasFocused ? '2px inset #25394c' : '1px inset #25394c',
            transition: 'border-color 0.2s'
          }} 
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onClick={handleCanvasClick}
        />
        <div style={{ marginLeft: '16px' }}>
          <canvas 
            ref={minimapCanvasRef} 
            style={{ outline: '2px inset #25394c', marginBottom: '10px' }}
          />
          <div style={{ padding: '10px' }}>
            <h3>Player Stats</h3>
            <p>X: {playerStats.x.toFixed(2)}</p>
            <p>Y: {playerStats.y.toFixed(2)}</p>
            <p>Direction: {playerStats.direction}</p>
          </div>
          <PerformanceDisplay performanceMetrics={performanceMetrics} />
        </div>
      </div>
      <div>
        {isCanvasFocused ? (
          <p>Use arrow keys to move and turn. Shift + arrow keys to strafe.</p>
        ) : (
          <p>
            Click on the picture above to activate controls
          </p>
        )}
      </div>
    </div>
  );
}