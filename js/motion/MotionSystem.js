/**
 * MotionSystem — Lenis + GSAP ScrollTrigger orchestration, Hero 5-phase sequence,
 * 2.5D cursor parallax, and dark-zone WebGL theme transitions.
 */
export class MotionSystem {
  constructor({ rendererManager, reducedMotion = false }) {
    this.rendererManager = rendererManager;
    this.reducedMotion = reducedMotion;
    this.lenis = null;
    this.ctx = null;
  }

  init() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    if (!this.reducedMotion && typeof Lenis !== 'undefined') {
      this.lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.5
      });

      this.lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => {
        this.lenis.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }

    this._setupAnchorScrolling();

    this.ctx = gsap.context(() => {
      this._initHeroSequence();
      this._initHero25DParallax();
      this._initHeaderScrollState();
      this._initDarkZoneTransition();
      this._initSectionReveals();
    });
  }

  _setupAnchorScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href');
        if (!id || id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (this.lenis) {
          this.lenis.scrollTo(target, { offset: -20 });
        } else {
          target.scrollIntoView({ behavior: this.reducedMotion ? 'auto' : 'smooth' });
        }
      });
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

    // Phase 1: Calm surface + grid emergence
    tl.to(introState, {
      val: 1,
      duration: 0.7,
      onUpdate: () => this.rendererManager?.setIntroProgress(introState.val)
    }, 0);

    // Phase 2: Architectural drafting lines draw
    tl.to(draftLines, {
      strokeDashoffset: 0,
      duration: 1.05,
      stagger: 0.08,
      ease: 'power2.inOut'
    }, 0.12);

    // Phase 3 & 4: 2.5D Architectural Stage & Spec Plate settle
    tl.from('#hero-image-frame', {
      clipPath: 'inset(12% 0% 12% 0%)',
      opacity: 0,
      duration: 0.95,
      ease: 'power3.out'
    }, 0.35);

    tl.from('.arch-layer-back', {
      opacity: 0,
      x: 16,
      y: -16,
      duration: 0.85
    }, 0.55);

    tl.from('.arch-layer-front', {
      opacity: 0,
      y: 22,
      duration: 0.75
    }, 0.72);

    // Phase 5: Editorial Masked Typography & Navigation Reveal
    tl.from('.hero-kicker', {
      opacity: 0,
      y: 12,
      duration: 0.55
    }, 0.45);

    tl.from('.hero-title .reveal-line', {
      yPercent: 105,
      opacity: 0,
      duration: 0.85,
      stagger: 0.1,
      ease: 'power4.out'
    }, 0.52);

    tl.from('.hero-lead, .hero-footer-bar', {
      opacity: 0,
      y: 16,
      duration: 0.65,
      stagger: 0.08
    }, 0.85);

    tl.from('#site-header', {
      opacity: 0,
      y: -10,
      duration: 0.6
    }, 0.85);
  }

  _initHero25DParallax() {
    if (this.reducedMotion) return;
    const stage = document.getElementById('hero-stage-25d');
    const heroImg = document.querySelector('#hero-image-frame img');
    if (!stage || !heroImg) return;

    const rotXTo = gsap.quickTo(stage, 'rotationX', { duration: 0.7, ease: 'power3.out' });
    const rotYTo = gsap.quickTo(stage, 'rotationY', { duration: 0.7, ease: 'power3.out' });
    const imgXTo = gsap.quickTo(heroImg, 'x', { duration: 0.8, ease: 'power3.out' });
    const imgYTo = gsap.quickTo(heroImg, 'y', { duration: 0.8, ease: 'power3.out' });

    window.addEventListener('pointermove', (e) => {
      if (window.innerWidth < 1024) return;
      const nx = (e.clientX / window.innerWidth) - 0.5;
      const ny = (e.clientY / window.innerHeight) - 0.5;
      rotYTo(nx * 4.5);
      rotXTo(-ny * 4.0);
      imgXTo(-nx * 14);
      imgYTo(-ny * 10);
    }, { passive: true });
  }

  _initHeaderScrollState() {
    const header = document.getElementById('site-header');
    if (!header) return;

    ScrollTrigger.create({
      start: 48,
      onUpdate: (self) => {
        header.classList.toggle('is-scrolled', self.scroll() > 48);
      }
    });
  }

  _initDarkZoneTransition() {
    const processSection = document.getElementById('process');
    const header = document.getElementById('site-header');
    if (!processSection) return;

    ScrollTrigger.create({
      trigger: processSection,
      start: 'top 52%',
      end: 'bottom 48%',
      onEnter: () => {
        this.rendererManager?.setTheme(1.0);
        header?.classList.add('is-dark-zone');
      },
      onLeave: () => {
        this.rendererManager?.setTheme(0.0);
        header?.classList.remove('is-dark-zone');
      },
      onEnterBack: () => {
        this.rendererManager?.setTheme(1.0);
        header?.classList.add('is-dark-zone');
      },
      onLeaveBack: () => {
        this.rendererManager?.setTheme(0.0);
        header?.classList.remove('is-dark-zone');
      }
    });
  }

  _initSectionReveals() {
    if (this.reducedMotion) return;

    gsap.utils.toArray('.section-header-bar').forEach((bar) => {
      gsap.from(bar, {
        opacity: 0,
        y: 18,
        duration: 0.7,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: bar,
          start: 'top 88%',
          once: true
        }
      });
    });

    gsap.utils.toArray('.work-entry').forEach((entry) => {
      const media = entry.querySelector('.work-media');
      const info = entry.querySelector('.work-info');
      if (media) {
        gsap.from(media, {
          clipPath: 'inset(8% 0% 8% 0%)',
          opacity: 0,
          duration: 0.9,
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
          y: 28,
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

    gsap.utils.toArray('.material-plate').forEach((plate, idx) => {
      gsap.from(plate, {
        y: 30,
        opacity: 0,
        duration: 0.8,
        delay: idx * 0.12,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: plate,
          start: 'top 86%',
          once: true
        }
      });
    });
  }

  destroy() {
    this.ctx?.revert();
    this.lenis?.destroy();
  }
}
