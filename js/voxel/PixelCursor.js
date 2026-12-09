/**
 * PixelCursor — Architectural voxel selection reticle & grid coordinate readout
 */
export class PixelCursor {
  constructor(options = {}) {
    this.reducedMotion = Boolean(options.reducedMotion);
    this.isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (this.reducedMotion || this.isTouch) return;

    this.el = document.createElement('div');
    this.el.className = 'pixel-cursor';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = '<span class="pixel-cursor-box"></span><span class="pixel-cursor-coords">X:00 Y:00</span>';
    document.body.appendChild(this.el);

    this.coordsEl = this.el.querySelector('.pixel-cursor-coords');

    this._onMove = (e) => {
      this.el.style.opacity = '1';
      this.el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      const gx = String(Math.floor(e.clientX / 16)).padStart(2, '0');
      const gy = String(Math.floor(e.clientY / 16)).padStart(2, '0');
      if (this.coordsEl) this.coordsEl.textContent = `X:${gx} Y:${gy}`;

      const target = e.target.closest('button, a, .voxel-viewport, .work-diorama');
      this.el.classList.toggle('is-hover', Boolean(target));
    };

    this._onLeave = () => {
      this.el.style.opacity = '0';
    };

    window.addEventListener('pointermove', this._onMove, { passive: true });
    document.addEventListener('mouseleave', this._onLeave, { passive: true });
  }

  destroy() {
    if (this._onMove) window.removeEventListener('pointermove', this._onMove);
    if (this._onLeave) document.removeEventListener('mouseleave', this._onLeave);
    this.el?.remove();
  }
}
