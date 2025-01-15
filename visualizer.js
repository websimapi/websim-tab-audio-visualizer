import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';

class AudioVisualizer {
  constructor() {
    this.canvas = document.getElementById('visualizer');
    this.visualizerContainer = document.getElementById('visualizer-container');
    
    if (!this.canvas) {
      throw new Error('Canvas element not found');
    }
    
    this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) {
      throw new Error('Could not get 2D context');
    }
    
    this.audioContext = null;
    this.analyser = null;
    this.dataArray = null;
    this.isInitialized = false;
    this.startBtn = document.getElementById('startBtn');
    this.status = document.getElementById('status');
    this.visualizerSelect = document.getElementById('visualizerSelect');
    this.currentStream = null;
    this.particles = [];
    this.has3DSupport = false;
    this.clock = new THREE.Clock();

    this.fullscreenBtn = document.getElementById('fullscreenBtn');
    this.controls = document.querySelector('.controls');
    this.isControlsVisible = true;

    // Initialize arrays for 4D objects
    this.hypercube = null; 
    this.tesseract = null;
    this.spiral4D = null;
    this.fractal4D = null;

    // Set initial canvas size
    this.resizeCanvas();

    // Improved Three.js initialization
    if (this.initThreeJS()) {
      this.setup3DObjects();
      this.setup4DObjects();
    } else {
      this.disable3DOptions();
    }

    this.setupEventListeners();
    this.setupFullscreenControls();
  }

  initThreeJS() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) throw new Error('WebGL not supported');

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / (window.innerHeight - 100), 0.1, 1000);
      
      this.renderer = new THREE.WebGLRenderer({ 
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
      
      this.renderer.setPixelRatio(window.devicePixelRatio);
      this.renderer.setSize(window.innerWidth, window.innerHeight - 100);
      this.renderer.setClearColor(0x000000, 0);
      
      this.camera.position.z = 5;
      
      const container = document.getElementById('visualizer-container');
      container.appendChild(this.renderer.domElement);
      
      // Add post-processing
      this.composer = new THREE.EffectComposer(this.renderer);
      
      this.has3DSupport = true;
      return true;
    } catch (err) {
      console.warn('WebGL initialization failed:', err);
      this.has3DSupport = false;
      return false;
    }
  }

  setup3DObjects() {
    const createGlowMaterial = (color) => {
      return new THREE.MeshPhongMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.5,
        shininess: 100,
        specular: 0xffffff,
        transparent: true,
        opacity: 0.9
      });
    };

    this.setupBasicSceneElements();

    this.setup3DCubes();
    this.setup3DSphere();
    this.setup3DTerrain();
    this.setup3DRibbon();
    this.setup3DGalaxy();
    this.setup3DFlower();
    this.setup3DVortex();

    this.setupPostProcessing();
  }

  setupBasicSceneElements() {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 5, 5);
    this.scene.add(directionalLight);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
  }

  setupPostProcessing() {
    const renderScene = new RenderPass(this.scene, this.camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      1.5, 0.4, 0.85
    );
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(renderScene);
    this.composer.addPass(bloomPass);
  }

  setup3DCubes() {
    this.cubes = [];
    const geometry = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const material = createGlowMaterial(0x00ff00);

    for (let i = 0; i < 64; i++) {
      const cube = new THREE.Mesh(geometry, material.clone());
      cube.position.x = (i - 32) * 0.4;
      this.cubes.push(cube);
    }
  }

  setup3DRibbon() {
    const points = [];
    for (let i = 0; i < 100; i++) {
      points.push(new THREE.Vector3(0, 0, i * 0.1));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: 0xff00ff });
    this.ribbon = new THREE.Line(geometry, material);
  }

  setup3DGalaxy() {
    const particleCount = 10000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const radius = Math.random() * 10;
      const angle = Math.random() * Math.PI * 2;
      const height = (Math.random() - 0.5) * 2;

      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = height;
      positions[i * 3 + 2] = Math.sin(angle) * radius;

      const color = new THREE.Color();
      color.setHSL(Math.random(), 1, 0.5);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true,
      transparent: true,
      opacity: 0.8
    });

    this.galaxy = new THREE.Points(geometry, material);
  }

  setup3DFlower() {
    const geometry = new THREE.IcosahedronGeometry(1, 3);
    const material = createGlowMaterial(0xff00ff);
    this.flower = new THREE.Mesh(geometry, material);
    
    this.petals = [];
    for (let i = 0; i < 12; i++) {
      const petalGeom = new THREE.ConeGeometry(0.3, 1, 4);
      const petal = new THREE.Mesh(petalGeom, material.clone());
      this.petals.push(petal);
    }
  }

  setup3DVortex() {
    const points = [];
    for (let i = 0; i < 1000; i++) {
      const angle = (i / 100) * Math.PI * 2;
      const radius = (i / 100) * 2;
      const x = Math.cos(angle) * radius;
      const y = (i / 100) * 2 - 10;
      const z = Math.sin(angle) * radius;
      points.push(new THREE.Vector3(x, y, z));
    }

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.PointsMaterial({
      size: 0.05,
      color: 0x00ffff,
      transparent: true,
      opacity: 0.8
    });

    this.vortex = new THREE.Points(geometry, material);
  }

  setup3DSphere() {
    const sphereGeometry = new THREE.SphereGeometry(2, 128, 128);
    const sphereMaterial = new THREE.MeshPhongMaterial({
      color: 0x0088ff,
      wireframe: true,
      emissive: 0x001133,
      specular: 0x006699,
      shininess: 30
    });
    this.sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
  }

  setup3DTerrain() {
    const terrainGeometry = new THREE.PlaneGeometry(20, 20, 256, 256);
    const terrainMaterial = new THREE.MeshPhongMaterial({
      color: 0x00ff88,
      wireframe: true,
      specular: 0x009900,
      shininess: 30,
      emissive: 0x003311
    });
    this.terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
    this.terrain.rotation.x = -Math.PI / 2;
    this.terrain.position.y = -2;
  }

  render3DRibbon() {
    this.scene.clear();
    this.scene.add(this.ribbon);

    const positions = this.ribbon.geometry.attributes.position;
    const avgFrequency = this.getAverageFrequency();

    for (let i = 0; i < positions.count; i++) {
      const idx = i * 3;
      const audio = this.dataArray[i % this.dataArray.length] / 255.0;
      positions.array[idx] = Math.sin(i * 0.1 + Date.now() * 0.001) * audio * 2;
      positions.array[idx + 1] = Math.cos(i * 0.1 + Date.now() * 0.001) * audio * 2;
    }

    positions.needsUpdate = true;
    this.composer.render();
  }

  render3DGalaxy() {
    this.scene.clear();
    this.scene.add(this.galaxy);

    const positions = this.galaxy.geometry.attributes.position;
    const colors = this.galaxy.geometry.attributes.color;
    const avgFrequency = this.getAverageFrequency();

    for (let i = 0; i < positions.count; i++) {
      const idx = i * 3;
      const audio = this.dataArray[i % this.dataArray.length] / 255.0;
      
      positions.array[idx] *= 1 + audio * 0.01;
      positions.array[idx + 1] *= 1 + audio * 0.01;
      positions.array[idx + 2] *= 1 + audio * 0.01;

      const color = new THREE.Color();
      color.setHSL(audio, 1, 0.5);
      colors.array[idx] = color.r;
      colors.array[idx + 1] = color.g;
      colors.array[idx + 2] = color.b;
    }

    positions.needsUpdate = true;
    colors.needsUpdate = true;
    
    this.galaxy.rotation.y += 0.001;
    this.composer.render();
  }

  render3DFlower() {
    this.scene.clear();
    this.scene.add(this.flower);
    
    const avgFrequency = this.getAverageFrequency();
    
    this.flower.scale.set(
      1 + avgFrequency * 0.5,
      1 + avgFrequency * 0.5,
      1 + avgFrequency * 0.5
    );
    
    this.petals.forEach((petal, i) => {
      const audio = this.dataArray[i % this.dataArray.length] / 255.0;
      const angle = (i / this.petals.length) * Math.PI * 2;
      
      petal.position.x = Math.cos(angle) * (1.5 + audio);
      petal.position.y = Math.sin(angle) * (1.5 + audio);
      petal.lookAt(0, 0, 0);
      
      this.scene.add(petal);
    });
    
    this.composer.render();
  }

  render3DVortex() {
    this.scene.clear();
    this.scene.add(this.vortex);

    const positions = this.vortex.geometry.attributes.position;
    const avgFrequency = this.getAverageFrequency();

    for (let i = 0; i < positions.count; i++) {
      const idx = i * 3;
      const audio = this.dataArray[i % this.dataArray.length] / 255.0;
      const time = Date.now() * 0.001;
      const angle = (i / 100) * Math.PI * 2 + time;
      const radius = (i / 100) * 2 * (1 + audio);

      positions.array[idx] = Math.cos(angle) * radius;
      positions.array[idx + 1] = (i / 100) * 2 - 10;
      positions.array[idx + 2] = Math.sin(angle) * radius;
    }

    positions.needsUpdate = true;
    this.vortex.rotation.y += 0.01;
    this.composer.render();
  }

  render3DCubes() {
    this.scene.clear();
    
    const time = this.clock.getElapsedTime();
    const avgFrequency = this.getAverageFrequency();
    
    this.cubes.forEach((cube, i) => {
      const value = this.dataArray[i] / 128.0;
      cube.scale.y = value * 5 + 0.1;
      cube.position.y = cube.originalY + (value * 2);
      cube.rotation.x += 0.01 * value;
      cube.rotation.z += 0.01 * value;
      
      cube.material.color.setHSL(i / this.cubes.length, 0.8, value * 0.5 + 0.2);
      cube.material.emissive.setHSL(i / this.cubes.length, 1, value * 0.2);
      
      this.scene.add(cube);
    });

    this.camera.position.x = Math.sin(time * 0.5) * (3 + avgFrequency * 0.5);
    this.camera.position.z = Math.cos(time * 0.5) * (5 + avgFrequency * 0.5);
    this.camera.lookAt(0, 0, 0);
    
    this.composer.render();
  }

  render3DSphere() {
    this.scene.clear();
    this.scene.add(this.sphere);
    
    const vertices = this.sphere.geometry.attributes.position;
    const avgFrequency = this.getAverageFrequency();
    
    for (let i = 0; i < vertices.count; i++) {
      const idx = i * 3;
      const audio = this.dataArray[i % this.dataArray.length] / 255.0;
      const angle = (i / vertices.count) * Math.PI * 2;
      const frequency = audio * 2;
      
      vertices.array[idx] *= 1 + frequency * Math.sin(angle);
      vertices.array[idx + 1] *= 1 + frequency * Math.cos(angle);
      vertices.array[idx + 2] *= 1 + frequency;
    }
    
    vertices.needsUpdate = true;
    this.sphere.rotation.x += 0.01 * (1 + avgFrequency * 0.5);
    this.sphere.rotation.y += 0.01 * (1 + avgFrequency * 0.5);
    
    this.composer.render();
  }

  render3DTerrain() {
    this.scene.clear();
    this.scene.add(this.terrain);
    
    const vertices = this.terrain.geometry.attributes.position;
    const originalPositions = this.terrain.geometry.attributes.position.array.slice();
    
    for (let i = 0; i < vertices.count; i++) {
      const idx = i * 3;
      const amp = this.dataArray[i % this.dataArray.length] / 255.0;
      vertices.array[idx + 2] = originalPositions[idx + 2] + amp * 3;
    }
    
    vertices.needsUpdate = true;
    this.terrain.rotation.z += 0.002;
    
    this.composer.render();
  }

  renderStarfield() {
    this.scene.clear();
    this.scene.add(this.stars);
    
    const positions = this.stars.geometry.attributes.position;
    const originalPositions = positions.array.slice();
    
    for (let i = 0; i < positions.count; i++) {
      const idx = i * 3;
      const amp = this.dataArray[i % this.dataArray.length] / 255.0;
      
      positions.array[idx + 2] += 0.1 + amp * 0.2;
      if (positions.array[idx + 2] > 20) {
        positions.array[idx + 2] = -20;
      }
    }
    
    positions.needsUpdate = true;
    this.stars.rotation.y += 0.002;
    this.stars.rotation.x += 0.001;
    
    this.composer.render();
  }

  getAverageFrequency() {
    return this.dataArray.reduce((a, b) => a + b, 0) / this.dataArray.length / 255;
  }

  renderCircular() {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    const barCount = this.analyser.frequencyBinCount / 2;
    const barWidth = (this.canvas.width / barCount) * 2.5;
    
    for (let i = 0; i < barCount; i++) {
      const amplitude = this.dataArray[i];
      const barHeight = amplitude * 0.75;
      const angle = (i * Math.PI * 2) / barCount;
      
      const innerRadius = 100 + (amplitude * 0.2);
      const x1 = centerX + Math.cos(angle) * innerRadius;
      const y1 = centerY + Math.sin(angle) * innerRadius;
      const x2 = centerX + Math.cos(angle) * (innerRadius + barHeight);
      const y2 = centerY + Math.sin(angle) * (innerRadius + barHeight);
      
      this.ctx.beginPath();
      this.ctx.strokeStyle = `hsl(${(i / barCount) * 360}, 100%, ${50 + (amplitude * 0.2)}%)`;
      this.ctx.lineWidth = barWidth;
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
      
      this.ctx.shadowBlur = 15;
      this.ctx.shadowColor = `hsl(${(i / barCount) * 360}, 100%, 50%)`;
    }
  }

  renderBars() {
    const barWidth = this.canvas.width / this.analyser.frequencyBinCount * 2.5;
    const barSpacing = 1;
    
    for (let i = 0; i < this.analyser.frequencyBinCount; i++) {
      const barHeight = this.dataArray[i] * 2;
      const x = i * (barWidth + barSpacing);
      const y = this.canvas.height - barHeight;
      
      const gradient = this.ctx.createLinearGradient(x, y, x, this.canvas.height);
      gradient.addColorStop(0, `hsl(${i / this.analyser.frequencyBinCount * 360}, 100%, 50%)`);
      gradient.addColorStop(1, `hsl(${i / this.analyser.frequencyBinCount * 360}, 100%, 20%)`);
      
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(x, y, barWidth, barHeight);
    }
  }

  renderWave() {
    this.ctx.beginPath();
    this.ctx.moveTo(0, this.canvas.height / 2);
    
    for (let i = 0; i < this.analyser.frequencyBinCount; i++) {
      const x = (i / this.analyser.frequencyBinCount) * this.canvas.width;
      const y = this.canvas.height / 2 + (this.dataArray[i] - 128) * 1.5;
      
      if (i === 0) {
        this.ctx.moveTo(x, y);
      } else {
        this.ctx.lineTo(x, y);
      }
    }
    
    this.ctx.strokeStyle = `hsl(${Date.now() / 50 % 360}, 100%, 50%)`;
    this.ctx.lineWidth = 3;
    this.ctx.stroke();
  }

  renderParticles() {
    const avgFrequency = this.dataArray.reduce((a, b) => a + b) / this.dataArray.length;
    
    this.particles.forEach(particle => {
      particle.x += particle.speedX * (avgFrequency / 50);
      particle.y += particle.speedY * (avgFrequency / 50);
      
      if (particle.x < 0 || particle.x > this.canvas.width) particle.speedX *= -1;
      if (particle.y < 0 || particle.y > this.canvas.height) particle.speedY *= -1;
      
      const hue = (avgFrequency + Date.now() / 50) % 360;
      this.ctx.fillStyle = `hsla(${hue}, 100%, 50%, 0.8)`;
      this.ctx.beginPath();
      this.ctx.arc(particle.x, particle.y, particle.size * (avgFrequency / 128), 0, Math.PI * 2);
      this.ctx.fill();
    });
  }

  renderSpiral() {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    const maxRadius = Math.min(this.canvas.width, this.canvas.height) / 2;
    
    this.ctx.beginPath();
    for (let i = 0; i < this.analyser.frequencyBinCount; i++) {
      const amplitude = this.dataArray[i];
      const angle = (i / this.analyser.frequencyBinCount) * Math.PI * 20;
      const radius = (i / this.analyser.frequencyBinCount) * maxRadius + (amplitude);
      
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      
      if (i === 0) {
        this.ctx.moveTo(x, y);
      } else {
        this.ctx.lineTo(x, y);
      }
    }
    
    this.ctx.strokeStyle = `hsl(${Date.now() / 50 % 360}, 100%, 50%)`;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
  }

  renderDNA() {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    const radius = 100;
    const strands = 2;
    
    this.ctx.lineWidth = 2;
    
    for (let strand = 0; strand < strands; strand++) {
      this.ctx.beginPath();
      for (let i = 0; i < this.analyser.frequencyBinCount; i++) {
        const angle = (i * 0.05) + (strand * Math.PI);
        const x = centerX + Math.cos(angle) * radius * (1 + this.dataArray[i] / 512);
        const y = (i * 2) % this.canvas.height;
        
        if (i === 0) {
          this.ctx.moveTo(x, y);
        } else {
          this.ctx.lineTo(x, y);
        }
      }
      this.ctx.strokeStyle = `hsl(${Date.now() / 50 % 360}, 100%, 50%)`;
      this.ctx.stroke();
    }
  }

  setup4DObjects() {
    // Create vertices array for hypercube
    this.hypercube = {
      vertices: [],
      edges: [],
      geometry: new THREE.BufferGeometry(),
      material: new THREE.LineBasicMaterial({ color: 0x00ffff }),
    };

    // Generate vertices
    for (let i = 0; i < 16; i++) {
      this.hypercube.vertices.push({
        x: (i & 1) * 2 - 1,
        y: ((i >> 1) & 1) * 2 - 1,
        z: ((i >> 2) & 1) * 2 - 1,
        w: ((i >> 3) & 1) * 2 - 1,
        clone: function() {
          return {
            x: this.x, y: this.y, z: this.z, w: this.w,
            applyMatrix4: function(matrix) {
              const x = this.x * matrix.elements[0] + this.y * matrix.elements[4] + 
                       this.z * matrix.elements[8] + this.w * matrix.elements[12];
              const y = this.x * matrix.elements[1] + this.y * matrix.elements[5] + 
                       this.z * matrix.elements[9] + this.w * matrix.elements[13];
              const z = this.x * matrix.elements[2] + this.y * matrix.elements[6] + 
                       this.z * matrix.elements[10] + this.w * matrix.elements[14];
              const w = this.x * matrix.elements[3] + this.y * matrix.elements[7] + 
                       this.z * matrix.elements[11] + this.w * matrix.elements[15];
              this.x = x; this.y = y; this.z = z; this.w = w;
              return this;
            }
          };
        }
      });
    }

    // Generate edges
    for (let i = 0; i < 16; i++) {
      for (let j = i + 1; j < 16; j++) {
        let diffBits = 0;
        for (let k = 0; k < 4; k++) {
          if (((i >> k) & 1) !== ((j >> k) & 1)) diffBits++;
        }
        if (diffBits === 1) {
          this.hypercube.edges.push([i, j]);
        }
      }
    }

    this.hypercube.mesh = new THREE.LineSegments(
      this.hypercube.geometry,
      this.hypercube.material
    );

    // Setup tesseract
    this.tesseract = {
      vertices: this.hypercube.vertices.map(v => ({ ...v })),
      geometry: new THREE.BufferGeometry(),
      material: new THREE.MeshPhongMaterial({
        color: 0x00ff88,
        wireframe: true,
        transparent: true,
        opacity: 0.8
      })
    };
    this.tesseract.mesh = new THREE.Mesh(
      this.tesseract.geometry,
      this.tesseract.material
    );

    // Setup 4D spiral
    const spiralPoints = [];
    const spiralColors = [];
    const particleCount = 5000;

    for (let i = 0; i < particleCount; i++) {
      const t = i / particleCount * Math.PI * 8;
      spiralPoints.push(
        Math.cos(t) * (2 + Math.cos(4 * t)),
        Math.sin(t) * (2 + Math.cos(4 * t)),
        0.5 * Math.sin(4 * t)
      );
      
      const color = new THREE.Color();
      color.setHSL(i / particleCount, 1, 0.5);
      spiralColors.push(color.r, color.g, color.b);
    }

    const spiralGeometry = new THREE.BufferGeometry();
    spiralGeometry.setAttribute('position', new THREE.Float32BufferAttribute(spiralPoints, 3));
    spiralGeometry.setAttribute('color', new THREE.Float32BufferAttribute(spiralColors, 3));

    const spiralMaterial = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true
    });

    this.spiral4D = new THREE.Points(spiralGeometry, spiralMaterial);

    // Setup 4D fractal
    const fractalGeometry = new THREE.PlaneGeometry(2, 2, 128, 128);
    const fractalMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        audioData: { value: new Float32Array(128) }
      },
      vertexShader: `
        varying vec3 vPosition;
        void main() {
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time;
        uniform float audioData[128];
        varying vec3 vPosition;
        
        void main() {
          vec3 color = vec3(0.0);
          float intensity = 0.0;
          
          for(int i = 0; i < 8; i++) {
            float t = time * 0.5 + float(i) * 0.2;
            vec3 p = vPosition;
            p.x += sin(t + p.y) * audioData[i * 16];
            p.y += cos(t + p.z) * audioData[i * 16 + 8];
            p.z += sin(t + p.x) * audioData[i * 16 + 4];
            
            intensity += 1.0 / length(p);
          }
          
          color = vec3(
            sin(intensity * 3.0) * 0.5 + 0.5,
            sin(intensity * 4.0) * 0.5 + 0.5,
            sin(intensity * 5.0) * 0.5 + 0.5
          );
          
          gl_FragColor = vec4(color, 1.0);
        }
      `
    });

    this.fractal4D = new THREE.Mesh(fractalGeometry, fractalMaterial);
  }

  render4DHypercube() {
    if (!this.scene || !this.hypercube || !this.hypercube.mesh) return;
    
    this.scene.clear();
    
    const time = this.clock.getElapsedTime();
    const w = Math.sin(time * 0.5) * 0.5;
    
    // Project 4D vertices to 3D
    const projectedPoints = [];
    this.hypercube.vertices.forEach(v4 => {
      const scale = 1 / (2 - v4.w);
      projectedPoints.push(
        new THREE.Vector3(
          v4.x * scale,
          v4.y * scale,
          v4.z * scale
        )
      );
    });

    // Update geometry
    const positions = [];
    this.hypercube.edges.forEach(([i, j]) => {
      positions.push(
        projectedPoints[i].x, projectedPoints[i].y, projectedPoints[i].z,
        projectedPoints[j].x, projectedPoints[j].y, projectedPoints[j].z
      );
    });

    this.hypercube.geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );

    this.scene.add(this.hypercube.mesh);
    this.composer.render();
  }

  render4DTesseract() {
    this.scene.clear();
    
    const time = this.clock.getElapsedTime();
    const avgFrequency = this.getAverageFrequency();
    
    // 4D rotation matrices
    const rotationXY = (angle) => {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      return new THREE.Matrix4().set(
        c, -s, 0, 0,
        s, c, 0, 0,
        0, 0, 1, 0,
        0, 0, 0, 1
      );
    };

    const rotationZW = (angle) => {
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      return new THREE.Matrix4().set(
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, c, -s,
        0, 0, s, c
      );
    };

    // Project and update vertices
    const positions = [];
    this.tesseract.vertices.forEach(v4 => {
      // Apply 4D rotations
      const rotated = v4.clone()
        .applyMatrix4(rotationXY(time))
        .applyMatrix4(rotationZW(time * 0.5));

      // Project to 3D
      const scale = 1 / (2 - rotated.w);
      positions.push(
        rotated.x * scale * (1 + avgFrequency),
        rotated.y * scale * (1 + avgFrequency),
        rotated.z * scale * (1 + avgFrequency)
      );
    });

    this.tesseract.geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );

    this.scene.add(this.tesseract.mesh);
    this.composer.render();
  }

  render4DSpiral() {
    this.scene.clear();
    
    const time = this.clock.getElapsedTime();
    const positions = this.spiral4D.geometry.attributes.position;
    const colors = this.spiral4D.geometry.attributes.color;
    
    for (let i = 0; i < positions.count; i++) {
      const t = i / positions.count * Math.PI * 8;
      const audio = this.dataArray[i % this.dataArray.length] / 255.0;
      
      // Update position based on audio and time
      positions.array[i * 3] *= 1 + audio * 0.1;
      positions.array[i * 3 + 1] *= 1 + audio * 0.1;
      positions.array[i * 3 + 2] = Math.sin(4 * t + time) * (1 + audio);
      
      // Update color
      const color = new THREE.Color();
      color.setHSL((t + time) % 1, 1, 0.5 + audio * 0.5);
      colors.array[i * 3] = color.r;
      colors.array[i * 3 + 1] = color.g;
      colors.array[i * 3 + 2] = color.b;
    }
    
    positions.needsUpdate = true;
    colors.needsUpdate = true;
    
    this.scene.add(this.spiral4D);
    this.composer.render();
  }

  render4DFractal() {
    this.scene.clear();
    
    this.fractal4D.material.uniforms.time.value = this.clock.getElapsedTime();
    this.fractal4D.material.uniforms.audioData.value = new Float32Array(
      Array.from(this.dataArray).map(x => x / 255.0)
    );
    
    this.scene.add(this.fractal4D);
    this.composer.render();
  }

  render() {
    if (!this.analyser) return;
    this.analyser.getByteFrequencyData(this.dataArray);

    const visualizerType = this.visualizerSelect.value;

    if (visualizerType.startsWith('3d')) {
      this.canvas.style.display = 'none';
      this.renderer.domElement.style.display = 'block';

      switch (visualizerType) {
        case '3dcubes': this.render3DCubes(); break;
        case '3dsphere': this.render3DSphere(); break;
        case '3dterrain': this.render3DTerrain(); break;
        case '3dribbon': this.render3DRibbon(); break;
        case '3dgalaxy': this.render3DGalaxy(); break;
        case '3dflower': this.render3DFlower(); break;
        case '3dvortex': this.render3DVortex(); break;
      }
    } else if (visualizerType.startsWith('4d')) {
      this.canvas.style.display = 'none';
      this.renderer.domElement.style.display = 'block';

      switch (visualizerType) {
        case '4dhypercube': this.render4DHypercube(); break;
        case '4dtesseract': this.render4DTesseract(); break;
        case '4dspiral': this.render4DSpiral(); break;
        case '4dfractal': this.render4DFractal(); break;
      }
    } else {
      this.canvas.style.display = 'block';
      if (this.renderer) {
        this.renderer.domElement.style.display = 'none';
      }

      this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

      switch (visualizerType) {
        case 'circular': this.renderCircular(); break;
        case 'bars': this.renderBars(); break;
        case 'wave': this.renderWave(); break;
        case 'particles': this.renderParticles(); break;
        case 'spiral': this.renderSpiral(); break;
        case 'dna': this.renderDNA(); break;
      }
    }

    requestAnimationFrame(this.render.bind(this));
  }

  setupEventListeners() {
    window.addEventListener('resize', () => this.resize());
    this.startBtn.addEventListener('click', () => this.startCapture());
    this.visualizerSelect.addEventListener('change', () => {
      if (this.visualizerSelect.value === 'particles') {
        this.initializeParticles();
      }
    });
  }

  setupFullscreenControls() {
    this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());
    
    let timeout;
    document.addEventListener('mousemove', () => {
      if (!this.isControlsVisible) {
        this.controls.classList.remove('hidden');
        this.isControlsVisible = true;
      }
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        this.controls.classList.add('hidden');
        this.isControlsVisible = false;
      }, 3000);
    });
  }

  resizeCanvas() {
    const containerRect = this.visualizerContainer.getBoundingClientRect();
    this.canvas.width = containerRect.width;
    this.canvas.height = containerRect.height;
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    if (this.has3DSupport) {
      this.renderer.setSize(width, height);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
    
    this.canvas.width = width;
    this.canvas.height = height;
  }

  async toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('Error toggling fullscreen:', err);
    }
  }

  initializeParticles() {
    this.particles = [];
    const particleCount = 100;
    for (let i = 0; i < particleCount; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        size: Math.random() * 5 + 2,
        speedX: Math.random() * 2 - 1,
        speedY: Math.random() * 2 - 1
      });
    }
  }

  async startCapture() {
    try {
      if (this.currentStream) {
        this.currentStream.getTracks().forEach(track => track.stop());
      }

      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: true,
        audio: true
      });
      
      this.currentStream = stream;

      if (!this.isInitialized) {
        this.audioContext = new AudioContext();
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.isInitialized = true;
      }

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        throw new Error('No audio track found in the selected source');
      }

      const source = this.audioContext.createMediaStreamSource(stream);
      source.connect(this.analyser);
      
      this.status.textContent = 'Visualizing audio from selected window/tab...';
      this.startBtn.textContent = 'Change Source';
      
      if (this.visualizerSelect.value === 'particles') {
        this.initializeParticles();
      }
      this.render();

      stream.getAudioTracks()[0].onended = () => {
        this.status.textContent = 'Capture ended. Select a new source to continue.';
        this.startBtn.textContent = 'Select Window/Tab to Capture';
        this.currentStream = null;
      };

    } catch (err) {
      console.error('Error capturing media:', err);
      this.status.textContent = `Error: ${err.message || 'Failed to capture media'}`;
      this.startBtn.textContent = 'Try Again';
      this.currentStream = null;
    }
  }

  disable3DOptions() {
    const options = this.visualizerSelect.options;
    for (let i = options.length - 1; i >= 0; i--) {
      if (options[i].value.startsWith('3d') || options[i].value === 'starfield') {
        options[i].remove();
      }
    }
  }

}

new AudioVisualizer();