## Raycasting Engine

This is a JavaScript-based raycasting engine implemented with Preact for the UI. The project implements a classic raycasting algorithm similar to early 3D games like Wolfenstein 3D, featuring textured walls, floors, and ceilings with smooth animations. See it live at https://owen-ghb.net/raycaster

## Features

- **DDA Raycasting** - Efficient grid traversal without WebGL
- **Texture Mapping** - Walls, floors, and ceilings with proper perspective correction
- **Smooth Animation** - Interpolated movement and rotation with command queuing
- **Thin Wall Support** - Zero-thickness walls via exploded grid system
- **Performance Optimized** - Precomputed trig tables, reusable buffers, Web Workers ready
- **Minimap** - Real-time player position and orientation display
- **Strafe Movement** - Shift + Arrow keys for lateral movement

## Thin Wall System
Traditional raycasters only handle solid blocks. This engine supports zero-thickness walls by exploding the original 8x8 grid into a 512x512 grid (64x explosion factor), where walls become 2 mini-tiles thick. The player logic still operates on the original grid, while raycasting runs on the exploded grid.

## Performance Tricks
- Trigonometric lookup tables for performance
- Precomputed floor casting vectors
- Bitwise operations for power-of-two texture sampling
- Reusable arrays to minimize garbage collection
- Unrolled loops for critical rendering paths

## Technologies

- **Frontend Framework**: Preact with hooks
- **Build Tool**: Vite
- **Language**: JavaScript (ES6+)
- **Graphics**: HTML5 Canvas API

## License

ISC - Feel free to use, modify, and distribute.
