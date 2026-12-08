import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CursorField } from './CursorField.js';
import { createPixelSurfaceMaterial } from './PixelSurfaceShader.js';

/**
 * RendererManager — Single shared WebGLRenderer for background pixel surface
 * Handles DPR capping, resize, visibility suspension, theme transitions, and clean disposal.
 */
export class RendererManager {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.cursor = new CursorField({ reducedMotion: this.reducedMotion });
    this.isAvailable = false;
    this.isVisible = true;
    this.targetTheme = 0.0;
    this.currentTheme = 0.0;
    this.introProgress = 0.0;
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
        alpha: false,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      this.isAvailable = false;
      document.documentElement.classList.add('no-webgl');
      return;
    }

    this.isAvailable = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.material = createPixelSurfaceMaterial({ theme: 0.0 });
    this.geometry = new THREE.PlaneGeometry(2, 2);
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);

    this._onResize = () => {
      if (!this.isAvailable) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.renderer.setSize(w, h, false);
      this.material.uniforms.uResolution.value.set(w, h);
    };

    this._onVisibility = () => {
      this.isVisible = !document.hidden;
      if (this.isVisible) {
        this._lastTime = performance.now();
      }
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility);

    this._animate();
  }

  setTheme(darkRatio) {
    this.targetTheme = Math.min(Math.max(darkRatio, 0), 1);
  }

  setIntroProgress(val) {
    this.introProgress = Math.min(Math.max(val, 0), 1);
  }

  _animate() {
    this._rafId = requestAnimationFrame(() => this._animate());
    if (!this.isVisible || !this.isAvailable) return;

    const now = performance.now();
    const dt = (now - this._lastTime) / 1000;
    this._lastTime = now;

    this.cursor.update(dt);

    // Smooth theme interpolation (chalk <-> obsidian)
    this.currentTheme += (this.targetTheme - this.currentTheme) * Math.min(1, dt * 5.0);

    const u = this.material.uniforms;
    u.uTime.value = now * 0.001;
    u.uMouse.value.set(this.cursor.smoothX, this.cursor.smoothY);
    u.uTrail.value.set(this.cursor.trailX, this.cursor.trailY);
    u.uVelocity.value.set(this.cursor.vx, this.cursor.vy);
    u.uEnergy.value = this.cursor.energy;
    u.uTheme.value = this.currentTheme;
    u.uIntroProgress.value = this.introProgress;

    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibility);
    this.cursor.destroy();
    if (this.geometry) this.geometry.dispose();
    if (this.material) this.material.dispose();
    if (this.renderer) this.renderer.dispose();
  }
}
