import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { PIXEL_CONFIG } from './PixelConfig.js';

/**
 * CursorField — Physical pointer velocity, trailing wake, damped recovery,
 * and a 6-slot interaction memory ring buffer with zero per-frame allocations.
 */
export class CursorField {
  constructor(options = {}) {
    this.reducedMotion = Boolean(options.reducedMotion);

    this.targetX = 0.5;
    this.targetY = 0.5;
    this.smoothX = 0.5;
    this.smoothY = 0.5;
    this.prevX = 0.5;
    this.prevY = 0.5;

    this.trailX = 0.5;
    this.trailY = 0.5;

    this.vx = 0;
    this.vy = 0;
    this.speed = 0;
    this.energy = 0;
    this.active = false;

    this._lastMoveTime = 0;
    this._lastImpulseTime = 0;
    this._impulseIdx = 0;

    // Pre-allocated Vector4 slots: (x, y, strength, ageProgress)
    this.impulses = Array.from(
      { length: PIXEL_CONFIG.maxImpulses },
      () => new THREE.Vector4(0.5, 0.5, 0.0, 1.0)
    );
    this.impulseDirs = Array.from(
      { length: PIXEL_CONFIG.maxImpulses },
      () => new THREE.Vector2(0.0, 0.0)
    );

    this._bindEvents();
  }

  _bindEvents() {
    this._onPointerMove = (e) => {
      if (this.reducedMotion) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = Math.min(Math.max(e.clientX / w, 0), 1);
      const ny = 1.0 - Math.min(Math.max(e.clientY / h, 0), 1);

      this.targetX = nx;
      this.targetY = ny;
      this.active = true;
      this._lastMoveTime = performance.now();
    };

    this._onPointerLeave = () => {
      this.active = false;
    };

    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    document.addEventListener('mouseleave', this._onPointerLeave, { passive: true });
  }

  update(dt = 0.016) {
    if (this.reducedMotion) {
      this.energy = 0;
      this.speed = 0;
      this.vx = 0;
      this.vy = 0;
      return;
    }

    const clampedDt = Math.min(dt, 0.05);
    const followRate = 1.0 - Math.exp(-15.0 * clampedDt);
    const trailRate = 1.0 - Math.exp(-4.8 * clampedDt);

    this.prevX = this.smoothX;
    this.prevY = this.smoothY;

    this.smoothX += (this.targetX - this.smoothX) * followRate;
    this.smoothY += (this.targetY - this.smoothY) * followRate;

    this.trailX += (this.smoothX - this.trailX) * trailRate;
    this.trailY += (this.smoothY - this.trailY) * trailRate;

    const dx = this.smoothX - this.prevX;
    const dy = this.smoothY - this.prevY;
    const invDt = 1.0 / Math.max(clampedDt, 0.004);
    const instVx = dx * invDt;
    const instVy = dy * invDt;

    const velLerp = 1.0 - Math.exp(-10.5 * clampedDt);
    this.vx += (instVx - this.vx) * velLerp;
    this.vy += (instVy - this.vy) * velLerp;

    const rawSpeed = Math.hypot(this.vx, this.vy);
    this.speed = Math.min(rawSpeed * 0.45, 1.6);

    const now = performance.now();
    const idleMs = now - this._lastMoveTime;
    const targetEnergy = this.active && idleMs < 1300
      ? Math.min(0.35 + this.speed * 0.78, 1.0)
      : 0.0;

    // Damped spring-like recovery
    const energyRate = targetEnergy > this.energy
      ? 1.0 - Math.exp(-13.0 * clampedDt)
      : 1.0 - Math.exp(-2.4 * clampedDt);
    this.energy += (targetEnergy - this.energy) * energyRate;

    // Record short-lived interaction memory impulses when moving
    if (this.active && this.speed > 0.14 && (now - this._lastImpulseTime) > PIXEL_CONFIG.impulseIntervalMs) {
      this._lastImpulseTime = now;
      const slot = this.impulses[this._impulseIdx];
      const dirSlot = this.impulseDirs[this._impulseIdx];
      slot.set(this.smoothX, this.smoothY, Math.min(0.35 + this.speed * 0.55, 1.0), 0.0);
      dirSlot.set(this.vx * 0.18, this.vy * 0.18);
      this._impulseIdx = (this._impulseIdx + 1) % PIXEL_CONFIG.maxImpulses;
    }

    // Decay all memory impulses smoothly
    for (let i = 0; i < PIXEL_CONFIG.maxImpulses; i++) {
      const imp = this.impulses[i];
      if (imp.w < 1.0) {
        imp.w = Math.min(1.0, imp.w + clampedDt * PIXEL_CONFIG.impulseDecayRate);
      }
    }
  }

  destroy() {
    window.removeEventListener('pointermove', this._onPointerMove);
    document.removeEventListener('mouseleave', this._onPointerLeave);
  }
}
