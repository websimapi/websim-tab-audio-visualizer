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
    this.currentStream = null;
    
    this.setupEventListeners();
    this.resize();
  }

  setupEventListeners() {
    window.addEventListener('resize', () => this.resize());
    this.startBtn.addEventListener('click', () => this.startCapture());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight - 100;
  }

  async startCapture() {
    try {
      // Stop any existing stream
      if (this.currentStream) {
        this.currentStream.getTracks().forEach(track => track.stop());
      }

      // Request user to select a screen/window/tab for capture
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: true, // Enable video to allow window selection
        audio: true
      });
      
      this.currentStream = stream;

      // Initialize audio context if needed
      if (!this.isInitialized) {
        this.audioContext = new AudioContext();
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 2048;
        this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.isInitialized = true;
      }

      // Connect the audio stream
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        throw new Error('No audio track found in the selected source');
      }

      const source = this.audioContext.createMediaStreamSource(stream);
      source.connect(this.analyser);
      
      this.status.textContent = 'Visualizing audio from selected window/tab...';
      this.startBtn.textContent = 'Change Source';
      
      // Start rendering
      this.render();

      // Handle stream end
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

  render = () => {
    if (!this.analyser) return;

    // Create fade effect
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Get frequency data
    this.analyser.getByteFrequencyData(this.dataArray);

    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    // Draw circular visualizer
    const barCount = this.analyser.frequencyBinCount / 2; // Use half for better visualization
    const barWidth = (this.canvas.width / barCount) * 2.5;
    
    for (let i = 0; i < barCount; i++) {
      const amplitude = this.dataArray[i];
      const barHeight = amplitude * 0.75; // Increased multiplier for more dramatic effect
      const angle = (i * Math.PI * 2) / barCount;
      
      // Calculate start and end points with dynamic inner radius
      const innerRadius = 100 + (amplitude * 0.2); // Dynamic inner radius based on amplitude
      const x1 = centerX + Math.cos(angle) * innerRadius;
      const y1 = centerY + Math.sin(angle) * innerRadius;
      const x2 = centerX + Math.cos(angle) * (innerRadius + barHeight);
      const y2 = centerY + Math.sin(angle) * (innerRadius + barHeight);
      
      // Draw bar with glow effect
      this.ctx.beginPath();
      this.ctx.strokeStyle = `hsl(${(i / barCount) * 360}, 100%, ${50 + (amplitude * 0.2)}%)`;
      this.ctx.lineWidth = barWidth;
      this.ctx.moveTo(x1, y1); // Use moveTo instead of lineTo for the first point
      this.ctx.lineTo(x2, y2);
      this.ctx.stroke();
      
      // Add glow effect
      this.ctx.shadowBlur = 15;
      this.ctx.shadowColor = `hsl(${(i / barCount) * 360}, 100%, 50%)`;
    }

    this.ctx.shadowBlur = 0; // Reset shadow for next frame
    requestAnimationFrame(this.render);
  }
}

// Initialize visualizer
new AudioVisualizer();