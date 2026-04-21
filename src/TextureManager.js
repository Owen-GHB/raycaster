// TextureManager.js - Handles all texture loading and setup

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
  
  // Utility function to load a texture with common setup
  loadTexture(src, onLoadCallback) {
    const texture = new Image();
    texture.onload = () => {
      onLoadCallback(texture);
    };
    
    texture.onerror = () => {
      this.loadingStates.wall = false;
    };
    
    texture.src = src;
    return texture;
  }

  // Utility function to setup texture properties
  setupTextureProperties(texture) {
    const texWidth = texture.width;
    const texHeight = texture.height;
    
    const texWidthMask = texWidth - 1;
    const texHeightMask = texHeight - 1;
    
    const texIsPowerOfTwo = (texWidth & texWidthMask) === 0 && (texHeight & texHeightMask) === 0;
    
    return {
      texWidth,
      texHeight,
      texWidthMask,
      texHeightMask,
      texIsPowerOfTwo
    };
  }

  // Utility function to create sampling functions
  createSamplingFunctions(isPowerOfTwo, widthMask, heightMask, width, height) {
    const sampleX = isPowerOfTwo ?
        (x) => x & widthMask :
        (x) => x % width;
    
    const sampleY = isPowerOfTwo ?
        (y) => y & heightMask :
        (y) => y % height;
    
    return { sampleX, sampleY };
  }

  // Utility function to calculate texture X coordinate
  calculateTextureX(wallX, texWidth, texWidthMask, texIsPowerOfTwo) {
    if (texIsPowerOfTwo) {
      return Math.floor(wallX * texWidth) & texWidthMask;
    } else {
      return Math.floor(wallX * texWidth) % texWidth;
    }
  }

  // Utility function to setup texture rendering data
  setupTextureRendering(texture) {
    const texCanvas = document.createElement('canvas');
    texCanvas.width = texture.width;
    texCanvas.height = texture.height;
    const texCtx = texCanvas.getContext('2d');
    texCtx.drawImage(texture, 0, 0);
    const imageData = texCtx.getImageData(0, 0, texCanvas.width, texCanvas.height);
    const textureData = imageData.data;
    const textureData32 = new Uint32Array(textureData.buffer);
    
    return {
      textureData,
      textureData32
    };
  }
  
  // Load all textures
  loadTextures() {
    
    // Load wall texture
    this.textures.wall = this.loadTexture('./wall.png', (texture) => {
      this.loaded.wall = true;
      this.setupTexture('wall', texture);
    });
    
    this.textures.wall.onerror = () => {
      this.loadingStates.wall = false;
    };
    
    // Load floor texture
    this.textures.floor = this.loadTexture('./floor.png', (texture) => {
      this.loaded.floor = true;
      this.setupTexture('floor', texture);
    });
    
    this.textures.floor.onerror = () => {
      this.loadingStates.floor = false;
    };
    
    // Load ceiling texture
    this.textures.ceiling = this.loadTexture('./ceiling.png', (texture) => {
      this.loaded.ceiling = true;
      this.setupTexture('ceiling', texture);
    });
    
    this.textures.ceiling.onerror = () => {
      this.loadingStates.ceiling = false;
    };
  }
  
  // Setup texture properties and data
  setupTexture(type, texture) {
    
    // Setup texture properties
    const props = this.setupTextureProperties(texture);
    this.properties[type] = props;
    
    // Create sampling functions
    const sampling = this.createSamplingFunctions(
      props.texIsPowerOfTwo,
      props.texWidthMask,
      props.texHeightMask,
      props.texWidth,
      props.texHeight
    );
    this.samplingFunctions[type] = sampling;
    
    // Setup rendering data
    const renderingData = this.setupTextureRendering(texture);
    this.textureData[type] = renderingData.textureData;
    this.textureData32[type] = renderingData.textureData32;
    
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
      sampleCeilingY: this.samplingFunctions.ceiling.sampleY || null,
      
      // Texture utility functions
      calculateTextureX: this.calculateTextureX.bind(this)
    };
  }
  
  // Check if all textures are loaded
  areTexturesLoaded() {
    return this.loaded.wall && this.loaded.floor && this.loaded.ceiling;
  }
}

export default TextureManager;