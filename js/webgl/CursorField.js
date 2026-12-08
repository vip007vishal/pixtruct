/**
 * CursorField — Physical pointer velocity, trailing wake, and damped recovery
 * Drives the 3-tier pixel displacement field without abrupt snapping.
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
    const followRate = 1.0 - Math.exp(-16.0 * clampedDt);
    const trailRate = 1.0 - Math.exp(-5.5 * clampedDt);

    this.prevX = this.smoothX;
    this.prevY = this.smoothY;

    this.smoothX += (this.targetX - this.smoothX) * followRate;
    this.smoothY += (this.targetY - this.smoothY) * followRate;

    this.trailX += (this.smoothX - this.trailX) * trailRate;
    this.trailY += (this.smoothY - this.trailY) * trailRate;

    const dx = this.smoothX - this.prevX;
    const dy = this.smoothY - this.prevY;
    const instVx = dx / Math.max(clampedDt, 0.004);
    const instVy = dy / Math.max(clampedDt, 0.004);

    // Damped velocity smoothing
    const velLerp = 1.0 - Math.exp(-11.0 * clampedDt);
    this.vx += (instVx - this.vx) * velLerp;
    this.vy += (instVy - this.vy) * velLerp;

    const rawSpeed = Math.hypot(this.vx, this.vy);
    this.speed = Math.min(rawSpeed * 0.42, 1.5);

    const idleMs = performance.now() - this._lastMoveTime;
    const targetEnergy = this.active && idleMs < 1400 ? Math.min(0.42 + this.speed * 0.72, 1.0) : 0.0;
    const energyRate = targetEnergy > this.energy
      ? 1.0 - Math.exp(-12.0 * clampedDt)
      : 1.0 - Math.exp(-2.6 * clampedDt);

    this.energy += (targetEnergy - this.energy) * energyRate;
  }

  destroy() {
    window.removeEventListener('pointermove', this._onPointerMove);
    document.removeEventListener('mouseleave', this._onPointerLeave);
  }
}
