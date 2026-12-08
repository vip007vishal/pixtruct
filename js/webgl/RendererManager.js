import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { CursorField } from './CursorField.js';
import { createPixelSurfaceMaterial } from './PixelSurfaceShader.js';
import { PIXEL_CONFIG } from './PixelConfig.js';

/**
 * RendererManager — Transparent WebGL overlay for GPU-driven pixel displacement.
 * CSS controls each section's surface colour; WebGL renders physical pixel motion and blueprint reveals.
 */
export class RendererManager {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.cursor = new CursorField({ reducedMotion: this.reducedMotion });
    this.isAvailable = false;
    this.isVisible = true;
    this.targetDarkMode = 0.0;
    this.currentDarkMode = 0.0;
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
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: 'high-performance'
      });
    } catch (err) {
      this.isAvailable = false;
      document.documentElement.classList.add('no-webgl');
      return;
    }

    this.isAvailable = true;
    const dpr = Math.min(window.devicePixelRatio || 1, PIXEL_CONFIG.maxDpr);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);

    const isMobile = window.innerWidth < 768;
    const [segX, segY] = isMobile ? PIXEL_CONFIG.meshSegmentsMobile : PIXEL_CONFIG.meshSegmentsDesktop;

    this.material = createPixelSurfaceMaterial({
      darkMode: 0.0,
      impulses: this.cursor.impulses,
      impulseDirs: this.cursor.impulseDirs
    });
    this.geometry = new THREE.PlaneGeometry(2, 2, segX, segY);
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);

    this._onResize = () => {
      if (!this.isAvailable) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PIXEL_CONFIG.maxDpr));
      this.renderer.setSize(w, h, false);
      this.material.uniforms.uResolution.value.set(w, h);
      this.material.uniforms.uCellSizePx.value = w < 768 ? PIXEL_CONFIG.mobileCellPx : PIXEL_CONFIG.desktopCellPx;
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

  setDarkMode(darkRatio) {
    this.targetDarkMode = Math.min(Math.max(darkRatio, 0), 1);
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
    this.currentDarkMode += (this.targetDarkMode - this.currentDarkMode) * Math.min(1, dt * 5.5);

    const u = this.material.uniforms;
    u.uTime.value = now * 0.001;
    u.uMouse.value.set(this.cursor.smoothX, this.cursor.smoothY);
    u.uTrail.value.set(this.cursor.trailX, this.cursor.trailY);
    u.uVelocity.value.set(this.cursor.vx, this.cursor.vy);
    u.uEnergy.value = this.cursor.energy;
    u.uDarkMode.value = this.currentDarkMode;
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
