// TextureManager.js - Handles all texture loading and setup

import { loadTexture, setupTextureProperties, createSamplingFunctions, setupTextureRendering } from './utils.js';

class TextureManager {
  constructor(onTextureLoad) {
    // Texture storage
    this.textures = {
      wall: null,
      floor: null,
      ceiling: null
    };
    
    // Texture data arrays
    this.textureData = {
      wall: null,
      floor: null,
      ceiling: null
    };
    
    this.textureData32 = {
      wall: null,
      floor: null,
      ceiling: null
    };
    
    // Texture properties
    this.properties = {
      wall: {},
      floor: {},
      ceiling: {}
    };
    
    // Sampling functions
    this.samplingFunctions = {
      wall: {},
      floor: {},
      ceiling: {}
    };
    
    // Loading states
    this.loadingStates = {
      wall: false,
      floor: false,
      ceiling: false
    };
    
    // Loaded flags
    this.loaded = {
      wall: false,
      floor: false,
      ceiling: false
    };
    
    // Callback when textures are loaded
    this.onTextureLoad = onTextureLoad || (() => {});
  }
  
  // Load all textures
  loadTextures() {
    console.log("Starting texture loading");
    
    // Load wall texture
    this.textures.wall = loadTexture('/wall.png', (texture) => {
      console.log("Wall texture loaded:", texture.width, "x", texture.height);
      this.loaded.wall = true;
      this.setupTexture('wall', texture);
    });
    
    this.textures.wall.onerror = () => {
      console.error('Failed to load wall texture');
      this.loadingStates.wall = false;
    };
    
    // Load floor texture
    this.textures.floor = loadTexture('/floor.png', (texture) => {
      console.log("Floor texture loaded:", texture.width, "x", texture.height);
      this.loaded.floor = true;
      this.setupTexture('floor', texture);
    });
    
    this.textures.floor.onerror = () => {
      console.error('Failed to load floor texture');
      this.loadingStates.floor = false;
    };
    
    // Load ceiling texture
    this.textures.ceiling = loadTexture('/ceiling.png', (texture) => {
      console.log("Ceiling texture loaded:", texture.width, "x", texture.height);
      this.loaded.ceiling = true;
      this.setupTexture('ceiling', texture);
    });
    
    this.textures.ceiling.onerror = () => {
      console.error('Failed to load ceiling texture');
      this.loadingStates.ceiling = false;
    };
  }
  
  // Setup texture properties and data
  setupTexture(type, texture) {
    console.log(`Setting up ${type} texture`);
    
    // Setup texture properties
    const props = setupTextureProperties(texture);
    this.properties[type] = props;
    
    console.log(`${type} texture properties:`, props);
    
    // Create sampling functions
    const sampling = createSamplingFunctions(
      props.texIsPowerOfTwo,
      props.texWidthMask,
      props.texHeightMask,
      props.texWidth,
      props.texHeight
    );
    this.samplingFunctions[type] = sampling;
    
    // Setup rendering data
    const renderingData = setupTextureRendering(texture);
    this.textureData[type] = renderingData.textureData;
    this.textureData32[type] = renderingData.textureData32;
    
    console.log(`${type} texture setup complete`);
    
    // Call the callback if all textures are loaded
    if (this.areTexturesLoaded()) {
      this.onTextureLoad();
    }
  }
  
  // Get all texture data for the renderer
  getTextureData() {
    return {
      // Textures
      wallTexture: this.textures.wall,
      floorTexture: this.textures.floor,
      ceilingTexture: this.textures.ceiling,
      
      // Loading states
      textureLoaded: this.loaded.wall,
      floorTextureLoaded: this.loaded.floor,
      ceilingTextureLoaded: this.loaded.ceiling,
      
      // Texture data arrays
      wallTextureData: this.textureData.wall,
      wallTextureData32: this.textureData32.wall,
      floorTextureData: this.textureData.floor,
      floorTextureData32: this.textureData32.floor,
      ceilingTextureData: this.textureData.ceiling,
      ceilingTextureData32: this.textureData32.ceiling,
      
      // Texture properties
      wallTexWidth: this.properties.wall.texWidth || 0,
      wallTexHeight: this.properties.wall.texHeight || 0,
      wallTexWidthMask: this.properties.wall.texWidthMask || 0,
      wallTexHeightMask: this.properties.wall.texHeightMask || 0,
      wallTexIsPowerOfTwo: this.properties.wall.texIsPowerOfTwo || false,
      
      floorTexWidth: this.properties.floor.texWidth || 0,
      floorTexHeight: this.properties.floor.texHeight || 0,
      floorTexWidthMask: this.properties.floor.texWidthMask || 0,
      floorTexHeightMask: this.properties.floor.texHeightMask || 0,
      floorTexIsPowerOfTwo: this.properties.floor.texIsPowerOfTwo || false,
      
      ceilingTexWidth: this.properties.ceiling.texWidth || 0,
      ceilingTexHeight: this.properties.ceiling.texHeight || 0,
      ceilingTexWidthMask: this.properties.ceiling.texWidthMask || 0,
      ceilingTexHeightMask: this.properties.ceiling.texHeightMask || 0,
      ceilingTexIsPowerOfTwo: this.properties.ceiling.texIsPowerOfTwo || false,
      
      // Sampling functions
      sampleWallX: this.samplingFunctions.wall.sampleX || null,
      sampleWallY: this.samplingFunctions.wall.sampleY || null,
      sampleFloorX: this.samplingFunctions.floor.sampleX || null,
      sampleFloorY: this.samplingFunctions.floor.sampleY || null,
      sampleCeilingX: this.samplingFunctions.ceiling.sampleX || null,
      sampleCeilingY: this.samplingFunctions.ceiling.sampleY || null
    };
  }
  
  // Check if all textures are loaded
  areTexturesLoaded() {
    return this.loaded.wall && this.loaded.floor && this.loaded.ceiling;
  }
}

export default TextureManager;