/**
 * MotionSystem — Lenis + GSAP ScrollTrigger choreography for PIXTRUCT Voxel World
 */
export class MotionSystem {
  constructor({ heroStageGroups, onProcessStageChange, reducedMotion = false }) {
    this.heroStageGroups = heroStageGroups;
    this.onProcessStageChange = onProcessStageChange;
    this.reducedMotion = reducedMotion;
    this.lenis = null;
    this.ctx = null;
    this._tickerCb = null;
    this._anchorListeners = [];
  }

  init() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    if (!this.reducedMotion && typeof Lenis !== 'undefined') {
      this.lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.4
      });
      this.lenis.on('scroll', ScrollTrigger.update);
      this._tickerCb = (time) => this.lenis?.raf(time * 1000);
      gsap.ticker.add(this._tickerCb);
      gsap.ticker.lagSmoothing(0);
    }

    this._setupAnchorScrolling();

    this.ctx = gsap.context(() => {
      this._initHeroSequence();
      this._initHeaderAndNavStates();
      this._initProcessScrollSync();
    });
  }

  _setupAnchorScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      const handler = (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (this.lenis) {
          this.lenis.scrollTo(target, { offset: -16 });
        } else {
          target.scrollIntoView({ behavior: this.reducedMotion ? 'auto' : 'smooth' });
        }
      };
      anchor.addEventListener('click', handler);
      this._anchorListeners.push([anchor, handler]);
    });
  }

  _initHeroSequence() {
    const phaseLabel = document.getElementById('hero-phase-label');
    if (this.reducedMotion || !this.heroStageGroups) {
      if (phaseLabel) phaseLabel.textContent = 'PHASE 06 · IDLE SITE';
      return;
    }

    const stages = [1, 2, 3, 4];
    stages.forEach((s) => {
      const grp = this.heroStageGroups[s];
      if (grp) grp.position.y = -18;
    });

    const tl = gsap.timeline({ defaults: { ease: 'steps(6)' } });

    // Phase 1: Empty Terrain
    tl.call(() => { if (phaseLabel) phaseLabel.textContent = 'PHASE 01 · TERRAIN & GRID'; }, [], 0)
      .to(this.heroStageGroups[1]?.position || {}, { y: 0, duration: 0.45 }, 0.05);

    // Phase 2: Foundation
    tl.call(() => { if (phaseLabel) phaseLabel.textContent = 'PHASE 02 · FOUNDATION'; }, [], 0.45)
      .to(this.heroStageGroups[2]?.position || {}, { y: 0, duration: 0.45 }, 0.45);

    // Phase 3: Structural Frame & Crane
    tl.call(() => { if (phaseLabel) phaseLabel.textContent = 'PHASE 03 · FRAME & CRANE'; }, [], 0.85)
      .to(this.heroStageGroups[3]?.position || {}, { y: 0, duration: 0.55 }, 0.85);

    // Phase 4: Architectural Envelope & Landscaping
    tl.call(() => { if (phaseLabel) phaseLabel.textContent = 'PHASE 04 · ENVELOPE'; }, [], 1.35)
      .to(this.heroStageGroups[4]?.position || {}, { y: 0, duration: 0.55 }, 1.35);

    // Phase 5: PIXTRUCT Signboard Reveal
    tl.call(() => { if (phaseLabel) phaseLabel.textContent = 'PHASE 05 · PIXTRUCT REVEAL'; }, [], 1.75)
      .from('.hero-signboard', { x: -24, opacity: 0, duration: 0.45, ease: 'steps(5)' }, 1.65);

    // Phase 6: Idle World
    tl.call(() => { if (phaseLabel) phaseLabel.textContent = 'PHASE 06 · IDLE SITE'; }, [], 2.25);
  }

  _initHeaderAndNavStates() {
    const header = document.getElementById('site-header');
    const processSection = document.getElementById('process');
    if (!header) return;

    if (processSection) {
      ScrollTrigger.create({
        trigger: processSection,
        start: 'top 50%',
        end: 'bottom 50%',
        onEnter: () => header.classList.add('is-dark-zone'),
        onLeave: () => header.classList.remove('is-dark-zone'),
        onEnterBack: () => header.classList.add('is-dark-zone'),
        onLeaveBack: () => header.classList.remove('is-dark-zone')
      });
    }

    const sections = document.querySelectorAll('main > section[id]');
    const navLinks = document.querySelectorAll('.nav-link');
    sections.forEach((sec) => {
      const id = sec.getAttribute('id');
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 45%',
        end: 'bottom 45%',
        onToggle: (self) => {
          if (!self.isActive) return;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('data-nav') === id);
          });
        }
      });
    });
  }

  _initProcessScrollSync() {
    const processSection = document.getElementById('process');
    if (!processSection || !this.onProcessStageChange) return;

    let lastStage = 1;
    ScrollTrigger.create({
      trigger: processSection,
      start: 'top 55%',
      end: 'bottom 60%',
      onUpdate: (self) => {
        if (Math.abs(self.getVelocity()) < 2) return;
        const nextStage = Math.min(6, Math.max(1, Math.floor(self.progress * 6) + 1));
        if (nextStage !== lastStage) {
          lastStage = nextStage;
          this.onProcessStageChange(nextStage);
        }
      }
    });
  }

  destroy() {
    if (this._tickerCb && typeof gsap !== 'undefined') gsap.ticker.remove(this._tickerCb);
    this._anchorListeners.forEach(([el, fn]) => el.removeEventListener('click', fn));
    this.ctx?.revert();
    this.lenis?.destroy();
  }
}
