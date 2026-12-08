import { RendererManager } from './webgl/RendererManager.js';
import { ProcessModel3D } from './webgl/ProcessModel3D.js';
import { MotionSystem } from './motion/MotionSystem.js';

const PROJECTS = {
  kloten: {
    code: 'MONOGRAPH 01 · RESIDENTIAL · ZURICH',
    title: 'Haus Kloten',
    img: 'assets/images/project-kloten.jpg',
    desc: 'Anchored into a 22-degree moraine slope overlooking Lake Zurich, Haus Kloten balances an eight-metre post-tensioned concrete cantilever above a tranquil basalt reflection court. Interior daylight is calibrated through recessed north-facing clerestory apertures.',
    specs: [
      ['Location', 'Kloten, Zurich, Switzerland'],
      ['Completion', '2024'],
      ['Gross Floor Area', '640 m²'],
      ['Primary Structure', 'Fair-Faced Concrete C40/50'],
      ['Formwork', 'Rough-Sawn Douglas Fir'],
      ['Glazing', 'Triple Low-Iron Structural']
    ]
  },
  vespera: {
    code: 'MONOGRAPH 02 · CULTURAL · BASEL',
    title: 'Vespera Pavilion',
    img: 'assets/images/project-vespera.jpg',
    desc: 'Designed as a quiet civic chamber for sculpture and architectural exhibitions, Vespera pairs load-bearing Jura limestone colonnades with a continuous wafer-thin roof plane and frameless structural glass walls.',
    specs: [
      ['Location', 'Basel, Switzerland'],
      ['Completion', '2025'],
      ['Gross Floor Area', '1,420 m²'],
      ['Primary Structure', 'Honed Limestone & Steel Core'],
      ['Clear Span', '18.5 m Column-Free'],
      ['Acoustic Rating', 'Rw 48 dB']
    ]
  },
  foundry: {
    code: 'MONOGRAPH 03 · ADAPTIVE REUSE · LONDON',
    title: 'The Foundry Loft',
    img: 'assets/images/project-foundry.jpg',
    desc: 'A 1920s cast-iron workshop in Clerkenwell re-engineered into an interdisciplinary studio. Original riveted steel trusses were sandblasted and paired with new acoustic concrete floor plates and warm European oak soffits.',
    specs: [
      ['Location', 'Clerkenwell, London, UK'],
      ['Completion', '2023'],
      ['Gross Floor Area', '1,180 m²'],
      ['Primary Structure', 'Restored Steel & Cast Concrete'],
      ['Embodied Carbon', '42% Reduction vs New Build'],
      ['Daylight Factor', '4.8% Studio Floor']
    ]
  },
  solis: {
    code: 'MONOGRAPH 04 · COMMERCIAL · MUNICH',
    title: 'Solis Tower',
    img: 'assets/images/project-solis.jpg',
    desc: 'An eleven-storey engineering headquarters wrapped in 640 precision-extruded anodised aluminium solar louvers. Each fin is angled to eliminate summer solar gain while preserving unobstructed views across the Munich skyline.',
    specs: [
      ['Location', 'Munich, Germany'],
      ['Completion', '2026'],
      ['Gross Floor Area', '8,900 m²'],
      ['Primary Structure', 'Composite Core & Unitised Facade'],
      ['Facade System', 'Anodised Brushed Aluminium'],
      ['Energy Standard', 'Minergie-P / DGNB Platinum']
    ]
  }
};

const PROCESS_LABELS = {
  1: 'STAGE 01 — ARCHITECTURAL PLANNING & DATUM',
  2: 'STAGE 02 — SUBSTRUCTURE & FOUNDATION PILES',
  3: 'STAGE 03 — STRUCTURAL CONCRETE & STEEL FRAME',
  4: 'STAGE 04 — THERMAL ENVELOPE & LOW-IRON GLAZING',
  5: 'STAGE 05 — INTERIOR CRAFTSMANSHIP & JOINERY',
  6: 'STAGE 06 — COMPLETED ARCHITECTURE & HANDOVER'
};

document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Initialize Transparent WebGL Pixel-Displacement Overlay
  const pixelCanvas = document.getElementById('pixel-canvas');
  const rendererManager = new RendererManager(pixelCanvas, { reducedMotion });

  // 2. Initialize 2.5D Three.js 6-Stage Construction Process Model
  const processCanvas = document.getElementById('process-canvas');
  const processModel = new ProcessModel3D(processCanvas, { reducedMotion });

  const processStages = document.querySelectorAll('.process-stage');
  const processLabel = document.getElementById('process-diagram-label');
  const processCounter = document.getElementById('process-stage-counter');

  const setProcessStage = (stageNum) => {
    processStages.forEach((st) => {
      const active = Number(st.dataset.stage) === stageNum;
      st.classList.toggle('is-active', active);
      st.setAttribute('aria-selected', String(active));
    });
    if (processLabel && PROCESS_LABELS[stageNum]) {
      processLabel.textContent = PROCESS_LABELS[stageNum];
    }
    if (processCounter) {
      processCounter.textContent = `0${stageNum} / 06`;
    }
    processModel.setStage(stageNum);
  };

  processStages.forEach((stage) => {
    stage.addEventListener('click', () => setProcessStage(Number(stage.dataset.stage)));
  });

  // 3. Initialize Connected Motion System
  const motion = new MotionSystem({
    rendererManager,
    onProcessStageChange: setProcessStage,
    reducedMotion
  });
  motion.init();

  // 4. Preloaded Stacked Disciplines Index (Zero timeout race conditions)
  const disciplineItems = document.querySelectorAll('.discipline-item');
  const stageImages = document.querySelectorAll('.discipline-stage-img');
  const previewCode = document.getElementById('discipline-preview-code');
  const previewMeta = document.getElementById('discipline-preview-meta');

  const activateDiscipline = (item) => {
    const idx = Number(item.getAttribute('data-index'));
    disciplineItems.forEach((el) => el.classList.remove('is-active'));
    item.classList.add('is-active');

    stageImages.forEach((img, i) => {
      img.classList.toggle('is-active', i === idx);
    });

    const code = item.getAttribute('data-code');
    const meta = item.getAttribute('data-meta');
    if (previewCode && code) previewCode.textContent = code;
    if (previewMeta && meta) previewMeta.textContent = meta;
  };

  disciplineItems.forEach((item) => {
    item.addEventListener('mouseenter', () => activateDiscipline(item));
    item.addEventListener('focus', () => activateDiscipline(item));
    item.addEventListener('click', () => activateDiscipline(item));
  });

  // 5. Case Study Dossier Drawer (with Focus Management & Escape Handling)
  const modal = document.getElementById('case-modal');
  const drawer = modal?.querySelector('.case-drawer');
  const caseClose = document.getElementById('case-close');
  const caseCode = document.getElementById('case-code');
  const caseImg = document.getElementById('case-img');
  const caseTitle = document.getElementById('case-title');
  const caseDesc = document.getElementById('case-desc');
  const caseSpecs = document.getElementById('case-specs');
  let lastTriggerEl = null;

  const openCase = (key, triggerEl) => {
    const data = PROJECTS[key];
    if (!data || !modal) return;
    lastTriggerEl = triggerEl || document.activeElement;
    caseCode.textContent = data.code;
    caseImg.src = data.img;
    caseImg.alt = data.title;
    caseTitle.textContent = data.title;
    caseDesc.textContent = data.desc;
    caseSpecs.innerHTML = data.specs
      .map(([k, v]) => `<div class="work-spec-row"><span>${k}</span><span>${v}</span></div>`)
      .join('');
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    motion.lenis?.stop();
    caseClose?.focus();
  };

  const closeCase = () => {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    motion.lenis?.start();
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  };

  document.querySelectorAll('[data-open-case]').forEach((el) => {
    el.addEventListener('click', () => openCase(el.getAttribute('data-open-case'), el));
  });
  caseClose?.addEventListener('click', closeCase);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeCase();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('is-open')) closeCase();
  });

  // 6. Art-Directed Mobile Navigation Drawer
  const navToggle = document.getElementById('nav-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const toggleDrawer = (open) => {
    const next = typeof open === 'boolean' ? open : !mobileDrawer.classList.contains('is-open');
    mobileDrawer.classList.toggle('is-open', next);
    mobileDrawer.setAttribute('aria-hidden', String(!next));
    navToggle.setAttribute('aria-expanded', String(next));
    navToggle.textContent = next ? 'Close' : 'Menu';
  };
  navToggle?.addEventListener('click', () => toggleDrawer());
  document.querySelectorAll('.drawer-link').forEach((link) => {
    link.addEventListener('click', () => toggleDrawer(false));
  });

  // 7. Honest Enquiry Form Validation (No fake backend submission)
  const form = document.getElementById('enquire-form');
  const statusEl = document.getElementById('form-status');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.querySelector('#client-name')?.value.trim();
    const email = form.querySelector('#client-email')?.value.trim();
    const brief = form.querySelector('#project-brief')?.value.trim();
    if (!name || !email || !brief || !email.includes('@')) {
      statusEl.textContent = 'Please complete all required architectural brief fields with a valid email.';
      return;
    }
    statusEl.textContent = 'Brief validated. Note: Live submission endpoint is unconfigured in this static build.';
  });

  // Clean disposal on page unload
  window.addEventListener('beforeunload', () => {
    motion.destroy();
    processModel.destroy();
    rendererManager.destroy();
  });
});
