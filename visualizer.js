class AudioVisualizer {
  constructor() {
    this.canvas = document.getElementById('visualizer');
    this.ctx = this.canvas.getContext('2d');
    this.audioContext = null;
    this.analyser = null;
    this.dataArray = null;
    this.isInitialized = false;
    this.startBtn = document.getElementById('startBtn');
    this.status = document.getElementById('status');
    
    this.setupEventListeners();
    this.resize();
  }

  setupEventListeners() {
    window.addEventListener('resize', () => this.resize());
    this.startBtn.addEventListener('click', () => this.startCapture());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight - 100; // Account for controls
  }

  async startCapture() {
    try {
      // Request user to select a tab for capture
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: false,
        audio: true
      });
      
      // Initialize audio context if needed
      if (!this.isInitialized) {
        this.audioContext = new AudioContext();
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.isInitialized = true;
      }

      // Connect the stream
      const source = this.audioContext.createMediaStreamSource(stream);
      source.connect(this.analyser);
      // Don't connect to destination to avoid echo
      
      this.status.textContent = 'Visualizing tab audio...';
      this.startBtn.textContent = 'Change Tab';
      
      // Start rendering
      this.render();

      // Handle stream end
      stream.getAudioTracks()[0].onended = () => {
        this.status.textContent = 'Tab audio capture ended';
        this.startBtn.textContent = 'Select Tab to Visualize';
      };

    } catch (err) {
      console.error('Error capturing tab audio:', err);
      this.status.textContent = 'Error capturing tab audio';
    }
  }

  render = () => {
    if (!this.analyser) return;

    // Clear canvas
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Get frequency data
    this.analyser.getByteFrequencyData(this.dataArray);

    // Calculate bar width and spacing
    const barWidth = (this.canvas.width / this.analyser.frequencyBinCount) * 2.5;
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    // Draw circular visualizer
    for (let i = 0; i < this.analyser.frequencyBinCount; i++) {
      const amplitude = this.dataArray[i];
      const barHeight = amplitude * 0.5;
      const angle = (i * Math.PI * 2) / this.analyser.frequencyBinCount;
      
      // Calculate start and end points
      const innerRadius = 100;
      const x1 = centerX + Math.cos(angle) * innerRadius;
      const y1 = centerY + Math.sin(angle) * innerRadius;
      const x2 = centerX + Math.cos(angle) * (innerRadius + barHeight);
      const y2 = centerY + Math.sin(angle) * (innerRadius + barHeight);
      
      // Draw bar
      this.ctx.beginPath();
      this.ctx.strokeStyle = `hsl(${(i / this.analyser.frequencyBinCount) * 360}, 100%, 50%)`;
      this.ctx.lineWidth = barWidth;
      this.ctx.moveTo(x1, y1);
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
    }

    // Request next frame
    requestAnimationFrame(this.render);
  }
}

// Initialize visualizer
new AudioVisualizer();