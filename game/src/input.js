// Keyboard, mouse and touch input. The game reads a plain snapshot each frame
// (held keys, freshly pressed keys, clicks), so the world never touches the DOM.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this.anyKey = false;
    this.onFirstGesture = null;

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
      this.anyKey = true;
      if (this.onFirstGesture) this.onFirstGesture();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.clicks.push({
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
      });
      this.anyKey = true;
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('blur', () => this.held.clear());
  }

  isHeld(...codes) {
    return codes.some((code) => this.held.has(code));
  }

  /** True once for the frame the key went down; call after the world reads it. */
  wasPressed(...codes) {
    return codes.some((code) => this.pressed.has(code));
  }

  /** Consume the frame's pressed keys and clicks after the world has read them. */
  endFrame() {
    this.pressed.clear();
    this.clicks.length = 0;
  }

  get jumpHeld() {
    return this.isHeld('ArrowUp', 'KeyW', 'Space');
  }

  get jumpPressed() {
    return this.wasPressed('ArrowUp', 'KeyW', 'Space');
  }

  get downHeld() {
    return this.isHeld('ArrowDown', 'KeyS');
  }

  get downPressed() {
    return this.wasPressed('ArrowDown', 'KeyS');
  }

  get dashPressed() {
    return this.wasPressed('ShiftLeft', 'ShiftRight', 'KeyX');
  }

  get leftHeld() {
    return this.isHeld('ArrowLeft', 'KeyA');
  }

  get rightHeld() {
    return this.isHeld('ArrowRight', 'KeyD');
  }

  get pausePressed() {
    return this.wasPressed('KeyP');
  }

  get mutePressed() {
    return this.wasPressed('KeyM');
  }

  get restartPressed() {
    return this.wasPressed('KeyR', 'Enter');
  }
}
