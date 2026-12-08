/**
 * MotionSystem — Connected architectural motion choreography using GSAP, ScrollTrigger, and Lenis.
 * Includes full lifecycle cleanup of tickers, listeners, and ScrollTrigger contexts.
 */
export class MotionSystem {
  constructor({ rendererManager, onProcessStageChange, reducedMotion = false }) {
    this.rendererManager = rendererManager;
    this.onProcessStageChange = onProcessStageChange;
    this.reducedMotion = reducedMotion;
    this.lenis = null;
    this.ctx = null;
    this._tickerCb = null;
    this._onPointerMove = null;
    this._anchorListeners = [];
  }

  init() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    if (!this.reducedMotion && typeof Lenis !== 'undefined') {
      this.lenis = new Lenis({
        duration: 1.12,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.5
      });

      this.lenis.on('scroll', ScrollTrigger.update);
      this._tickerCb = (time) => this.lenis?.raf(time * 1000);
      gsap.ticker.add(this._tickerCb);
      gsap.ticker.lagSmoothing(0);
    }

    this._setupAnchorScrolling();

    this.ctx = gsap.context(() => {
      this._initHeroSequence();
      this._initHero25DParallax();
      this._initHeaderAndNavStates();
      this._initDarkZoneTransition();
      this._initSectionContinuity();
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
    const draftLines = document.querySelectorAll('.hero-drafting-svg .draft-line');
    draftLines.forEach((el) => {
      const len = typeof el.getTotalLength === 'function' ? el.getTotalLength() : 1400;
      el.style.strokeDasharray = `${len}`;
      el.style.strokeDashoffset = this.reducedMotion ? '0' : `${len}`;
    });

    if (this.reducedMotion) {
      this.rendererManager?.setIntroProgress(1);
      return;
    }

    const introState = { val: 0 };
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    // Phase 01 — The Datum & Pixel Surface
    tl.to(introState, {
      val: 1,
      duration: 0.65,
      onUpdate: () => this.rendererManager?.setIntroProgress(introState.val)
    }, 0);

    // Phase 02 — Structural Drawing
    tl.to(draftLines, {
      strokeDashoffset: 0,
      duration: 1.0,
      stagger: 0.07,
      ease: 'power2.inOut'
    }, 0.08);

    // Phase 03 — Architectural Formation (Clip-path + Image reveal)
    tl.from('#hero-image-frame', {
      clipPath: 'inset(14% 0% 14% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power3.out'
    }, 0.28);

    // Phase 04 — Dimensional Reveal (2.5D Datum & Facade Planes)
    tl.from('.arch-plane-datum', {
      opacity: 0,
      x: 24,
      y: -18,
      duration: 0.85
    }, 0.48);

    tl.from('.arch-plane-facade, .arch-annotation-bar', {
      opacity: 0,
      y: 16,
      duration: 0.75,
      stagger: 0.08
    }, 0.62);

    // Phase 05 — Typographic Composition & Navigation
    tl.from('.hero-kicker', {
      opacity: 0,
      y: 10,
      duration: 0.5
    }, 0.42);

    tl.from('.hero-title .reveal-line', {
      yPercent: 105,
      opacity: 0,
      duration: 0.85,
      stagger: 0.09,
      ease: 'power4.out'
    }, 0.48);

    tl.from('.hero-sub-row, .hero-footer-bar', {
      opacity: 0,
      y: 16,
      duration: 0.65,
      stagger: 0.08
    }, 0.82);

    tl.from('#site-header', {
      opacity: 0,
      y: -8,
      duration: 0.55
    }, 0.84);
  }

  _initHero25DParallax() {
    if (this.reducedMotion) return;
    const stage = document.getElementById('hero-stage-25d');
    const heroImg = document.querySelector('#hero-image-frame img');
    if (!stage || !heroImg) return;

    const rotXTo = gsap.quickTo(stage, 'rotationX', { duration: 0.75, ease: 'power3.out' });
    const rotYTo = gsap.quickTo(stage, 'rotationY', { duration: 0.75, ease: 'power3.out' });
    const imgXTo = gsap.quickTo(heroImg, 'x', { duration: 0.85, ease: 'power3.out' });
    const imgYTo = gsap.quickTo(heroImg, 'y', { duration: 0.85, ease: 'power3.out' });

    this._onPointerMove = (e) => {
      if (window.innerWidth < 1024) return;
      const nx = (e.clientX / window.innerWidth) - 0.5;
      const ny = (e.clientY / window.innerHeight) - 0.5;
      rotYTo(nx * 4.2);
      rotXTo(-ny * 3.6);
      imgXTo(-nx * 14);
      imgYTo(-ny * 10);
    };

    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
  }

  _initHeaderAndNavStates() {
    const header = document.getElementById('site-header');
    if (!header) return;

    ScrollTrigger.create({
      start: 40,
      onUpdate: (self) => {
        header.classList.toggle('is-scrolled', self.scroll() > 40);
      }
    });

    const sections = document.querySelectorAll('main > section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    sections.forEach((sec) => {
      const id = sec.getAttribute('id');
      const isLimestone = sec.classList.contains('surface-limestone');

      ScrollTrigger.create({
        trigger: sec,
        start: 'top 45%',
        end: 'bottom 45%',
        onToggle: (self) => {
          if (!self.isActive) return;
          header.classList.toggle('is-limestone', isLimestone);
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('data-nav') === id);
          });
        }
      });
    });
  }

  _initDarkZoneTransition() {
    const processSection = document.getElementById('process');
    const header = document.getElementById('site-header');
    if (!processSection) return;

    ScrollTrigger.create({
      trigger: processSection,
      start: 'top 50%',
      end: 'bottom 50%',
      onEnter: () => {
        this.rendererManager?.setDarkMode(1.0);
        header?.classList.add('is-dark-zone');
      },
      onLeave: () => {
        this.rendererManager?.setDarkMode(0.0);
        header?.classList.remove('is-dark-zone');
      },
      onEnterBack: () => {
        this.rendererManager?.setDarkMode(1.0);
        header?.classList.add('is-dark-zone');
      },
      onLeaveBack: () => {
        this.rendererManager?.setDarkMode(0.0);
        header?.classList.remove('is-dark-zone');
      }
    });
  }

  _initSectionContinuity() {
    if (this.reducedMotion) return;

    // Studio plan-to-photograph clip reveal
    const studioWrap = document.getElementById('studio-photo-wrap');
    if (studioWrap) {
      gsap.from(studioWrap, {
        clipPath: 'inset(16% 0% 16% 0%)',
        duration: 1.0,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: studioWrap,
          start: 'top 80%',
          once: true
        }
      });
    }

    // Studio metric count-up
    document.querySelectorAll('.metric-val[data-count]').forEach((el) => {
      const target = Number(el.getAttribute('data-count'));
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 1.2,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true
        },
        onUpdate: () => {
          el.textContent = String(Math.round(obj.val));
        }
      });
    });

    // Selected Works masked editorial reveals
    gsap.utils.toArray('.work-entry').forEach((entry) => {
      const media = entry.querySelector('.work-media');
      const info = entry.querySelector('.work-info');
      if (media) {
        gsap.from(media, {
          clipPath: 'inset(10% 0% 10% 0%)',
          opacity: 0,
          duration: 0.95,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: entry,
            start: 'top 82%',
            once: true
          }
        });
      }
      if (info) {
        gsap.from(info, {
          y: 26,
          opacity: 0,
          duration: 0.8,
          delay: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: entry,
            start: 'top 82%',
            once: true
          }
        });
      }
    });

    // Materiality 4-plate staggered reveal
    gsap.utils.toArray('.material-plate').forEach((plate, idx) => {
      gsap.from(plate, {
        y: 32,
        opacity: 0,
        duration: 0.85,
        delay: idx * 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: plate,
          start: 'top 86%',
          once: true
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
        const nextStage = Math.min(6, Math.max(1, Math.floor(self.progress * 6) + 1));
        if (nextStage !== lastStage) {
          lastStage = nextStage;
          this.onProcessStageChange(nextStage);
        }
      }
    });
  }

  destroy() {
    if (this._tickerCb && typeof gsap !== 'undefined') {
      gsap.ticker.remove(this._tickerCb);
    }
    if (this._onPointerMove) {
      window.removeEventListener('pointermove', this._onPointerMove);
    }
    this._anchorListeners.forEach(([el, fn]) => el.removeEventListener('click', fn));
    this._anchorListeners = [];
    this.ctx?.revert();
    this.lenis?.destroy();
  }
}
