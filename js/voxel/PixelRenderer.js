import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * PixelRenderer — Single-context multi-viewport Three.js scissor renderer
 * Renders all visible voxel worlds at a controlled low-res pixel scale,
 * upscaled with nearest-neighbour crispness (image-rendering: pixelated).
 */
export class PixelRenderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.pixelScale = window.innerWidth < 768 ? 2.5 : 3.2;
    this.views = [];
    this.soloViewId = null;
    this.isAvailable = false;
    this.isVisible = true;
    this._rafId = null;
    this._lastTime = performance.now();

    this._init();
  }

  _init() {
    if (!this.canvas) return;
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      this.isAvailable = false;
      document.documentElement.classList.add('no-webgl');
      return;
    }

    this.isAvailable = true;
    this.renderer.setScissorTest(true);
    this.renderer.setClearColor(0x000000, 0);
    this._resize();

    this._onResize = () => this._resize();
    this._onVisibility = () => {
      this.isVisible = !document.hidden;
      if (this.isVisible) this._lastTime = performance.now();
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);

    this._animate();
  }

  _resize() {
    if (!this.isAvailable) return;
    this.pixelScale = window.innerWidth < 768 ? 2.5 : 3.2;
    const w = Math.max(1, Math.floor(window.innerWidth / this.pixelScale));
    const h = Math.max(1, Math.floor(window.innerHeight / this.pixelScale));
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
  }

  createIsoCamera(frustum = 10) {
    const cam = new THREE.OrthographicCamera(-frustum, frustum, frustum, -frustum, 0.1, 120);
    cam.position.set(22, 18, 22);
    cam.lookAt(0, 2, 0);
    cam.userData.frustum = frustum;
    return cam;
  }

  addView({ id, element, scene, camera, onUpdate }) {
    const view = { id, element, scene, camera, onUpdate };
    this.views.push(view);
    return view;
  }

  setSoloView(id) {
    this.soloViewId = id;
    if (this.canvas) {
      this.canvas.style.zIndex = id ? '85' : '1';
    }
  }

  _animate() {
    this._rafId = requestAnimationFrame(() => this._animate());
    if (!this.isAvailable || !this.isVisible) return;

    const now = performance.now();
    const dt = Math.min((now - this._lastTime) / 1000, 0.05);
    this._lastTime = now;
    const elapsed = now * 0.001;

    const canvasW = this.renderer.domElement.width;
    const canvasH = this.renderer.domElement.height;
    const winW = window.innerWidth || 1;
    const winH = window.innerHeight || 1;

    this.renderer.setScissorTest(false);
    this.renderer.clear();
    this.renderer.setScissorTest(true);

    for (let i = 0; i < this.views.length; i++) {
      const v = this.views[i];
      if (!v.element) continue;
      if (this.soloViewId && v.id !== this.soloViewId) continue;
      if (!this.soloViewId && v.id === 'dossier') continue;
      const rect = v.element.getBoundingClientRect();

      if (rect.bottom < 0 || rect.top > winH || rect.right < 0 || rect.left > winW || rect.width < 8 || rect.height < 8) {
        continue;
      }

      if (v.onUpdate) {
        v.onUpdate(dt, elapsed, v);
      }

      const sx = Math.max(0, Math.floor((rect.left / winW) * canvasW));
      const sw = Math.max(1, Math.floor((rect.width / winW) * canvasW));
      const sh = Math.max(1, Math.floor((rect.height / winH) * canvasH));
      const sy = Math.max(0, Math.floor(((winH - rect.bottom) / winH) * canvasH));

      const aspect = rect.width / rect.height;
      const frustum = v.camera.userData.frustum || 10;
      v.camera.left = -frustum * aspect;
      v.camera.right = frustum * aspect;
      v.camera.top = frustum;
      v.camera.bottom = -frustum;
      v.camera.updateProjectionMatrix();

      this.renderer.setViewport(sx, sy, sw, sh);
      this.renderer.setScissor(sx, sy, sw, sh);
      this.renderer.render(v.scene, v.camera);
    }
  }

  dispose() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.renderer?.dispose();
  }
}
