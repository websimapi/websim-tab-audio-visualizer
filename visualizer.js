import * as THREE from 'three';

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

    // Set initial canvas size
    this.resizeCanvas();

    // Improved Three.js initialization
    if (this.initThreeJS()) {
      this.setup3DObjects();
    } else {
      this.disable3DOptions();
    }

    this.setupEventListeners();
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
    // Enhanced cube setup with better materials
    this.cubes = [];
    const geometry = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const material = new THREE.MeshPhongMaterial({ 
      color: 0x00ff00,
      specular: 0x050505,
      shininess: 100,
      emissive: 0x001100
    });

    for (let i = 0; i < 64; i++) {
      const cube = new THREE.Mesh(geometry, material.clone());
      cube.position.x = (i - 32) * 0.4;
      cube.originalY = cube.position.y = 0;
      this.cubes.push(cube);
    }

    // Enhanced lighting
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(1, 1, 1);
    this.scene.add(directionalLight);

    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    this.scene.add(ambientLight);

    // Enhanced sphere with more detail
    const sphereGeometry = new THREE.SphereGeometry(2, 128, 128);
    const sphereMaterial = new THREE.MeshPhongMaterial({
      color: 0x0088ff,
      wireframe: true,
      emissive: 0x001133,
      specular: 0x006699,
      shininess: 30
    });
    this.sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);

    // Enhanced terrain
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

    // Enhanced starfield
    const starGeometry = new THREE.BufferGeometry();
    const starMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.05,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending
    });

    const starVertices = [];
    for (let i = 0; i < 5000; i++) {
      const x = (Math.random() - 0.5) * 50;
      const y = (Math.random() - 0.5) * 50;
      const z = (Math.random() - 0.5) * 50;
      starVertices.push(x, y, z);
    }

    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
    this.stars = new THREE.Points(starGeometry, starMaterial);
  }

  disable3DOptions() {
    // Remove 3D options from select dropdown
    const options = this.visualizerSelect.options;
    for (let i = options.length - 1; i >= 0; i--) {
      if (options[i].value.startsWith('3d') || options[i].value === 'starfield') {
        options[i].remove();
      }
    }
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

  resizeCanvas() {
    const containerRect = this.visualizerContainer.getBoundingClientRect();
    this.canvas.width = containerRect.width;
    this.canvas.height = containerRect.height;
  }

  resize() {
    if (this.has3DSupport) {
      const containerRect = this.visualizerContainer.getBoundingClientRect();
      this.renderer.setSize(containerRect.width, containerRect.height);
      this.camera.aspect = containerRect.width / containerRect.height;
      this.camera.updateProjectionMatrix();
    }
    this.resizeCanvas();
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
      
      // Dynamic color based on frequency
      cube.material.color.setHSL(i / this.cubes.length, 0.8, value * 0.5 + 0.2);
      cube.material.emissive.setHSL(i / this.cubes.length, 1, value * 0.2);
      
      this.scene.add(cube);
    });

    // Dynamic camera movement based on audio
    this.camera.position.x = Math.sin(time * 0.5) * (3 + avgFrequency * 0.5);
    this.camera.position.z = Math.cos(time * 0.5) * (5 + avgFrequency * 0.5);
    this.camera.lookAt(0, 0, 0);
    
    this.renderer.render(this.scene, this.camera);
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
    
    this.renderer.render(this.scene, this.camera);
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
    
    this.renderer.render(this.scene, this.camera);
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
    
    this.renderer.render(this.scene, this.camera);
  }

  getAverageFrequency() {
    return this.dataArray.reduce((a, b) => a + b, 0) / this.dataArray.length / 255;
  }

  render = () => {
    if (!this.analyser) return;
    this.analyser.getByteFrequencyData(this.dataArray);

    const visualizerType = this.visualizerSelect.value;
    
    if (visualizerType.startsWith('3d') || visualizerType === 'starfield') {
      if (this.has3DSupport) {
        this.canvas.style.display = 'none';
        this.renderer.domElement.style.display = 'block';
        
        switch (visualizerType) {
          case '3dcubes': this.render3DCubes(); break;
          case '3dsphere': this.render3DSphere(); break;
          case '3dterrain': this.render3DTerrain(); break;
          case 'starfield': this.renderStarfield(); break;
        }
      }
    } else {
      this.canvas.style.display = 'block';
      if (this.renderer) {
        this.renderer.domElement.style.display = 'none';
      }
      
      // Clear the 2D canvas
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

    requestAnimationFrame(this.render);
  }
}

new AudioVisualizer();