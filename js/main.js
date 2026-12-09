import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { VoxelMaterialLibrary } from './voxel/VoxelMaterialLibrary.js';
import { VoxelGeometryFactory } from './voxel/VoxelGeometryFactory.js';
import { VoxelSceneBuilder } from './voxel/VoxelSceneBuilder.js';
import { PixelRenderer } from './voxel/PixelRenderer.js';
import { PixelCursor } from './voxel/PixelCursor.js';
import { MotionSystem } from './motion/MotionSystem.js';

const PROJECTS = {
  kloten: {
    code: 'MONOGRAPH 01 · RESIDENTIAL · ZURICH',
    title: 'Haus Kloten',
    desc: 'Anchored into a sloped moraine site overlooking Lake Zurich, Haus Kloten balances an eight-metre post-tensioned concrete cantilever above a tranquil basalt water court.',
    specs: [
      ['Location', 'Kloten, Zurich, Switzerland'],
      ['Completion', '2024'],
      ['Gross Floor Area', '640 m²'],
      ['Primary Structure', 'Fair-Faced Concrete C40/50'],
      ['Formwork', 'Rough-Sawn Douglas Fir']
    ]
  },
  vespera: {
    code: 'MONOGRAPH 02 · CULTURAL · BASEL',
    title: 'Vespera Pavilion',
    desc: 'A quiet civic chamber for sculpture and architectural exhibitions pairing load-bearing Jura limestone colonnades with a continuous wafer-thin roof plane and structural glass.',
    specs: [
      ['Location', 'Basel, Switzerland'],
      ['Completion', '2025'],
      ['Gross Floor Area', '1,420 m²'],
      ['Primary Structure', 'Honed Limestone & Steel Core'],
      ['Clear Span', '18.5 m Column-Free']
    ]
  },
  foundry: {
    code: 'MONOGRAPH 03 · ADAPTIVE REUSE · LONDON',
    title: 'The Foundry Loft',
    desc: 'A 1920s cast-iron workshop in Clerkenwell re-engineered into an interdisciplinary studio with restored steel trusses, sawtooth daylight bays, and acoustic concrete slabs.',
    specs: [
      ['Location', 'Clerkenwell, London, UK'],
      ['Completion', '2023'],
      ['Gross Floor Area', '1,180 m²'],
      ['Primary Structure', 'Restored Steel & Cast Concrete'],
      ['Daylight Factor', '4.8% Studio Floor']
    ]
  },
  solis: {
    code: 'MONOGRAPH 04 · COMMERCIAL · MUNICH',
    title: 'Solis Tower',
    desc: 'An eleven-storey engineering headquarters wrapped in precision-extruded anodised aluminium solar louvers calibrated to seasonal solar azimuth angles.',
    specs: [
      ['Location', 'Munich, Germany'],
      ['Completion', '2026'],
      ['Gross Floor Area', '8,900 m²'],
      ['Primary Structure', 'Composite Core & Unitised Facade'],
      ['Facade System', 'Anodised Brushed Aluminium']
    ]
  }
};

document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Initialize Pixel Cursor & Single Shared Pixel-Upscaled WebGL Renderer
  const pixelCursor = new PixelCursor({ reducedMotion });
  const voxelCanvas = document.getElementById('voxel-canvas');
  const pixelRenderer = new PixelRenderer(voxelCanvas, { reducedMotion });

  const matLib = new VoxelMaterialLibrary();
  const geoFactory = new VoxelGeometryFactory(matLib);
  const builder = new VoxelSceneBuilder(geoFactory);

  let pointerX = 0;
  let pointerY = 0;
  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / (window.innerWidth || 1)) - 0.5;
    pointerY = (e.clientY / (window.innerHeight || 1)) - 0.5;
  }, { passive: true });

  // 2. Hero Voxel World
  const heroWorld = builder.buildHeroWorld();
  const heroCam = pixelRenderer.createIsoCamera(13.5);
  heroCam.position.set(26, 22, 26);
  heroCam.lookAt(0, 4.5, 0);
  pixelRenderer.addView({
    id: 'hero',
    element: document.getElementById('voxel-hero'),
    scene: heroWorld.scene,
    camera: heroCam,
    onUpdate: (dt, elapsed) => {
      if (reducedMotion) return;
      heroWorld.craneJib.rotation.y = Math.sin(elapsed * 0.35) * 0.28;
      heroWorld.worldGroup.rotation.y = pointerX * 0.14;
      heroWorld.worldGroup.rotation.x = pointerY * 0.05;
    }
  });

  // 3. Studio HQ Voxel World
  const studioWorld = builder.buildStudioHQ();
  const studioCam = pixelRenderer.createIsoCamera(8.5);
  pixelRenderer.addView({
    id: 'studio',
    element: document.getElementById('voxel-studio'),
    scene: studioWorld.scene,
    camera: studioCam,
    onUpdate: (dt, elapsed) => {
      if (reducedMotion) return;
      studioWorld.group.rotation.y = Math.sin(elapsed * 0.25) * 0.15 + pointerX * 0.12;
    }
  });

  // 4. Disciplines: 4 Voxel Worlds switched inside #voxel-discipline
  const disciplineWorlds = [0, 1, 2, 3].map((idx) => builder.buildDisciplineWorld(idx));
  const discCam = pixelRenderer.createIsoCamera(7.8);
  const discView = pixelRenderer.addView({
    id: 'discipline',
    element: document.getElementById('voxel-discipline'),
    scene: disciplineWorlds[0].scene,
    camera: discCam,
    onUpdate: (dt, elapsed) => {
      if (reducedMotion) return;
      const activeIdx = discView.activeIdx || 0;
      disciplineWorlds[activeIdx].group.rotation.y = elapsed * 0.22 + pointerX * 0.2;
    }
  });
  discView.activeIdx = 0;

  const discTabs = document.querySelectorAll('.discipline-tab');
  const discSpecText = document.getElementById('discipline-spec-text');
  discTabs.forEach((tab) => {
    const activate = () => {
      const idx = Number(tab.dataset.disc);
      discTabs.forEach((t) => {
        const active = Number(t.dataset.disc) === idx;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      discView.activeIdx = idx;
      discView.scene = disciplineWorlds[idx].scene;
      if (discSpecText) discSpecText.textContent = tab.dataset.spec || '';
    };
    tab.addEventListener('click', activate);
    tab.addEventListener('mouseenter', activate);
  });

  // 5. Selected Works: 4 Voxel Dioramas
  const projectKeys = ['kloten', 'vespera', 'foundry', 'solis'];
  const projectViews = {};
  projectKeys.forEach((key) => {
    const diorama = builder.buildProjectDiorama(key);
    const cam = pixelRenderer.createIsoCamera(key === 'solis' ? 9.5 : 7.8);
    let hovered = false;
    const el = document.getElementById(`voxel-work-${key}`);
    el?.addEventListener('mouseenter', () => { hovered = true; });
    el?.addEventListener('mouseleave', () => { hovered = false; });

    projectViews[key] = diorama;
    pixelRenderer.addView({
      id: `work-${key}`,
      element: el,
      scene: diorama.scene,
      camera: cam,
      onUpdate: (dt, elapsed) => {
        if (reducedMotion) return;
        const targetRot = hovered ? elapsed * 0.45 : Math.sin(elapsed * 0.3) * 0.14;
        diorama.group.rotation.y += (targetRot - diorama.group.rotation.y) * Math.min(1, dt * 4);
      }
    });
  });

  // 6. Construction Process: 6-Stage Voxel Formation
  const processWorld = builder.buildProcessWorld();
  const processCam = pixelRenderer.createIsoCamera(8.5);
  pixelRenderer.addView({
    id: 'process',
    element: document.getElementById('voxel-process'),
    scene: processWorld.scene,
    camera: processCam,
    onUpdate: (dt, elapsed) => {
      if (reducedMotion) return;
      processWorld.worldGroup.rotation.y = Math.sin(elapsed * 0.2) * 0.16 + pointerX * 0.14;
    }
  });

  const processBtns = document.querySelectorAll('.process-stage-btn');
  const processCounter = document.getElementById('process-counter');
  const setProcessStage = (stageNum) => {
    processBtns.forEach((btn) => {
      const active = Number(btn.dataset.stage) === stageNum;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (processCounter) processCounter.textContent = `STAGE 0${stageNum} / 06`;

    for (let s = 1; s <= 6; s++) {
      const grp = processWorld.stageGroups[s];
      if (!grp) continue;
      const visible = s <= stageNum;
      if (typeof gsap !== 'undefined' && !reducedMotion) {
        if (visible) grp.visible = true;
        gsap.to(grp.position, {
          y: visible ? 0 : -10,
          duration: 0.45,
          ease: 'steps(5)',
          onComplete: () => { if (!visible) grp.visible = false; }
        });
      } else {
        grp.visible = visible;
      }
    }
  };
  setProcessStage(1);
  processBtns.forEach((btn) => {
    btn.addEventListener('click', () => setProcessStage(Number(btn.dataset.stage)));
  });

  // 7. Materiality: 5 Voxel Material Samples
  ['concrete', 'limestone', 'glass', 'steel', 'timber'].forEach((matKey, i) => {
    const sample = builder.buildMaterialSample(matKey);
    const cam = pixelRenderer.createIsoCamera(4.2);
    cam.lookAt(0, 0, 0);
    pixelRenderer.addView({
      id: `mat-${matKey}`,
      element: document.getElementById(`voxel-mat-${matKey}`),
      scene: sample.scene,
      camera: cam,
      onUpdate: (dt, elapsed) => {
        if (reducedMotion) return;
        sample.group.rotation.y = elapsed * 0.35 + i * 0.6;
      }
    });
  });

  // 8. Enquiry Site Office
  const enquiryWorld = builder.buildEnquiryOffice();
  const enquiryCam = pixelRenderer.createIsoCamera(8.0);
  pixelRenderer.addView({
    id: 'enquiry',
    element: document.getElementById('voxel-enquiry'),
    scene: enquiryWorld.scene,
    camera: enquiryCam,
    onUpdate: (dt, elapsed) => {
      if (reducedMotion) return;
      enquiryWorld.group.rotation.y = Math.sin(elapsed * 0.22) * 0.14;
    }
  });

  // 9. Dossier Modal with Live Voxel Preview
  const modal = document.getElementById('case-modal');
  const caseClose = document.getElementById('case-close');
  const caseCode = document.getElementById('case-code');
  const caseTitle = document.getElementById('case-title');
  const caseDesc = document.getElementById('case-desc');
  const caseSpecs = document.getElementById('case-specs');
  const dossierCam = pixelRenderer.createIsoCamera(8.0);
  const dossierView = pixelRenderer.addView({
    id: 'dossier',
    element: document.getElementById('voxel-dossier-preview'),
    scene: projectViews.kloten.scene,
    camera: dossierCam,
    onUpdate: (dt, elapsed) => {
      if (!modal?.classList.contains('is-open') || reducedMotion) return;
      const activeDiorama = projectViews[dossierView.activeKey || 'kloten'];
      if (activeDiorama) activeDiorama.group.rotation.y = elapsed * 0.35;
    }
  });
  dossierView.activeKey = 'kloten';

  let lastTriggerEl = null;
  const openCase = (key, triggerEl) => {
    const data = PROJECTS[key];
    if (!data || !modal) return;
    lastTriggerEl = triggerEl || document.activeElement;
    caseCode.textContent = data.code;
    caseTitle.textContent = data.title;
    caseDesc.textContent = data.desc;
    caseSpecs.innerHTML = data.specs
      .map(([k, v]) => `<div class="work-spec-row"><span>${k}</span><span>${v}</span></div>`)
      .join('');
    dossierView.activeKey = key;
    dossierView.scene = projectViews[key].scene;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    pixelRenderer.setSoloView('dossier');
    motion.lenis?.stop();
    caseClose?.focus();
  };

  const closeCase = () => {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    pixelRenderer.setSoloView(null);
    motion.lenis?.start();
    lastTriggerEl?.focus?.();
  };

  document.querySelectorAll('[data-open-case]').forEach((el) => {
    el.addEventListener('click', () => openCase(el.getAttribute('data-open-case'), el));
  });
  caseClose?.addEventListener('click', closeCase);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeCase(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('is-open')) closeCase();
  });

  // 10. Motion System
  const motion = new MotionSystem({
    heroStageGroups: heroWorld.stageGroups,
    onProcessStageChange: setProcessStage,
    reducedMotion
  });
  motion.init();

  // 11. Mobile Drawer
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

  // 12. Honest Enquiry Validation
  const form = document.getElementById('enquire-form');
  const statusEl = document.getElementById('form-status');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.querySelector('#client-name')?.value.trim();
    const email = form.querySelector('#client-email')?.value.trim();
    const brief = form.querySelector('#project-brief')?.value.trim();
    if (!name || !email || !brief || !email.includes('@')) {
      statusEl.textContent = 'ERR: COMPLETE ALL REQUIRED BRIEF FIELDS WITH A VALID EMAIL.';
      return;
    }
    statusEl.textContent = 'BRIEF VALIDATED. NOTE: LIVE SUBMISSION ENDPOINT IS UNCONFIGURED IN THIS STATIC BUILD.';
  });

  window.addEventListener('beforeunload', () => {
    motion.destroy();
    pixelCursor.destroy();
    pixelRenderer.dispose();
    geoFactory.dispose();
    matLib.dispose();
  });
});
