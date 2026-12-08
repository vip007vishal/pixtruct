import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * ProcessModel3D — Selective 2.5D Three.js axonometric architectural formation
 * Demonstrates 6 distinct construction stages from site datum to completed monolith.
 */
export class ProcessModel3D {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.isAvailable = false;
    this.isInView = false;
    this.currentStage = 1;
    this.targetRotY = -0.62;
    this.targetRotX = 0.42;
    this._rafId = null;
    this._stageGroups = {};

    this._init();
  }

  _init() {
    if (!this.canvas) return;
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      this.isAvailable = false;
      return;
    }

    this.isAvailable = true;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(rect.width, 320);
    const h = Math.max(rect.height, 260);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.setSize(w, h, false);
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    const aspect = w / h;
    const frustum = 4.2;
    this.camera = new THREE.OrthographicCamera(
      -frustum * aspect, frustum * aspect, frustum, -frustum, 0.1, 50
    );
    this.camera.position.set(0, 0.4, 12);

    // Architectural studio lighting
    const ambient = new THREE.AmbientLight(0xf6f5f1, 0.55);
    const keyLight = new THREE.DirectionalLight(0xfff8ef, 1.25);
    keyLight.position.set(6, 9, 7);
    const rimLight = new THREE.DirectionalLight(0x9e5a3b, 0.45);
    rimLight.position.set(-7, 3, -5);
    this.scene.add(ambient, keyLight, rimLight);

    this.root = new THREE.Group();
    this.root.rotation.set(this.targetRotX, this.targetRotY, 0);
    this.scene.add(this.root);

    this._buildStages();
    this.setStage(1, true);

    this._observer = new IntersectionObserver((entries) => {
      this.isInView = entries[0]?.isIntersecting ?? false;
    }, { threshold: 0.05 });
    this._observer.observe(this.canvas);

    this._onResize = () => {
      if (!this.isAvailable) return;
      const r = this.canvas.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) return;
      const a = r.width / r.height;
      this.camera.left = -frustum * a;
      this.camera.right = frustum * a;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(r.width, r.height, false);
    };

    this._onPointerMove = (e) => {
      if (this.reducedMotion || !this.isInView) return;
      const nx = (e.clientX / window.innerWidth) - 0.5;
      const ny = (e.clientY / window.innerHeight) - 0.5;
      this.targetRotY = -0.62 + nx * 0.24;
      this.targetRotX = 0.42 + ny * 0.12;
    };

    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });

    this._animate();
  }

  _buildStages() {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xdedad0, roughness: 0.85, metalness: 0.05, transparent: true });
    const darkConcreteMat = new THREE.MeshStandardMaterial({ color: 0x3b3a36, roughness: 0.9, metalness: 0.08, transparent: true });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x7a7872, roughness: 0.4, metalness: 0.72, transparent: true });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x9e5a3b, roughness: 0.45, metalness: 0.55, transparent: true });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdce4e6, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.34
    });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x8d6c52, roughness: 0.75, transparent: true });

    // STAGE 1: Architectural Planning (Datum grid + building footprint)
    const g1 = new THREE.Group();
    const grid = new THREE.GridHelper(6.6, 12, 0x9e5a3b, 0x3f3e3a);
    grid.position.y = -1.25;
    g1.add(grid);
    const footprintGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(4.4, 0.04, 2.8));
    const footprint = new THREE.LineSegments(footprintGeo, new THREE.LineBasicMaterial({ color: 0xf6f5f1, transparent: true, opacity: 0.6 }));
    footprint.position.y = -1.23;
    g1.add(footprint);
    this._stageGroups[1] = g1;

    // STAGE 2: Substructure (Foundation piles + transfer slab)
    const g2 = new THREE.Group();
    const baseSlab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, 2.8), darkConcreteMat.clone());
    baseSlab.position.set(0, -1.12, 0);
    g2.add(baseSlab);
    const pilePositions = [[-1.8, -1.0], [0, -1.0], [1.8, -1.0], [-1.8, 1.0], [0, 1.0], [1.8, 1.0]];
    pilePositions.forEach(([px, pz]) => {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.65, 12), darkConcreteMat.clone());
      pile.position.set(px, -1.55, pz);
      g2.add(pile);
    });
    this._stageGroups[2] = g2;

    // STAGE 3: Structural Frame (Columns + intermediate slab + cantilevered roof)
    const g3 = new THREE.Group();
    const colPositions = [[-1.85, -1.1], [0.25, -1.1], [-1.85, 1.1], [0.25, 1.1]];
    colPositions.forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.2, 0.18), steelMat.clone());
      col.position.set(cx, 0.1, cz);
      g3.add(col);
    });
    const midSlab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 2.5), concreteMat.clone());
    midSlab.position.set(-0.4, 0.05, 0);
    g3.add(midSlab);
    // Signature 8m cantilevered roof slab
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 2.9), concreteMat.clone());
    roofSlab.position.set(0.35, 1.28, 0);
    g3.add(roofSlab);
    this._stageGroups[3] = g3;

    // STAGE 4: Envelope (Glass curtain wall + aluminium mullions)
    const g4 = new THREE.Group();
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(3.7, 2.15, 0.04), glassMat.clone());
    frontGlass.position.set(-0.1, 0.1, 1.15);
    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.7, 2.15, 0.04), glassMat.clone());
    backGlass.position.set(-0.1, 0.1, -1.15);
    g4.add(frontGlass, backGlass);
    for (let x = -1.7; x <= 1.6; x += 0.66) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.15, 0.08), steelMat.clone());
      mullion.position.set(x, 0.1, 1.16);
      g4.add(mullion);
    }
    this._stageGroups[4] = g4;

    // STAGE 5: Interior Craftsmanship (Core wall + oak soffit + stair flight)
    const g5 = new THREE.Group();
    const coreWall = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.15, 1.6), bronzeMat.clone());
    coreWall.position.set(-1.1, 0.1, 0);
    const oakSoffit = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.05, 2.6), timberMat.clone());
    oakSoffit.position.set(0.35, 1.14, 0);
    g5.add(coreWall, oakSoffit);
    this._stageGroups[5] = g5;

    // STAGE 6: Completed Architecture (Monolithic limestone wing + reflecting court)
    const g6 = new THREE.Group();
    const stoneWing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.38, 2.82), concreteMat.clone());
    stoneWing.position.set(1.9, 0.18, 0);
    const waterCourt = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 2.4), glassMat.clone());
    waterCourt.position.set(1.2, -0.98, 0);
    g6.add(stoneWing, waterCourt);
    this._stageGroups[6] = g6;

    Object.values(this._stageGroups).forEach((grp) => this.root.add(grp));
  }

  setStage(stageNum, immediate = false) {
    this.currentStage = stageNum;
    for (let s = 1; s <= 6; s++) {
      const grp = this._stageGroups[s];
      if (!grp) continue;
      const visible = s <= stageNum;
      const targetY = visible ? 0 : -0.45;
      const targetScale = visible ? 1 : 0.94;

      if (immediate || typeof gsap === 'undefined') {
        grp.visible = visible;
        grp.position.y = targetY;
        grp.scale.setScalar(targetScale);
      } else {
        if (visible) grp.visible = true;
        gsap.to(grp.position, {
          y: targetY,
          duration: 0.65,
          ease: 'power3.out'
        });
        gsap.to(grp.scale, {
          x: targetScale,
          y: targetScale,
          z: targetScale,
          duration: 0.65,
          ease: 'power3.out',
          onComplete: () => {
            if (!visible) grp.visible = false;
          }
        });
      }
    }
  }

  _animate() {
    this._rafId = requestAnimationFrame(() => this._animate());
    if (!this.isAvailable || !this.isInView) return;

    this.root.rotation.y += (this.targetRotY - this.root.rotation.y) * 0.06;
    this.root.rotation.x += (this.targetRotX - this.root.rotation.x) * 0.06;
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._observer?.disconnect();
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    this.root?.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer?.dispose();
  }
}
