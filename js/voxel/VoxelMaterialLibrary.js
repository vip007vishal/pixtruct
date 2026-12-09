import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * VoxelMaterialLibrary — Procedural 16x16 crisp pixel-art architectural materials
 * Uses NearestFilter sampling for razor-sharp voxel textures without smooth blurring.
 */
export class VoxelMaterialLibrary {
  constructor() {
    this.materials = {};
    this.textures = [];
    this._buildAll();
  }

  _hash(x, y, seed = 1) {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  _makePixelTexture(drawFn) {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    drawFn(ctx);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.textures.push(tex);
    return tex;
  }

  _noisePaletteTex(palette, seed, extraFn) {
    return this._makePixelTexture((ctx) => {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = this._hash(x, y, seed);
          const idx = Math.min(palette.length - 1, Math.floor(r * palette.length));
          ctx.fillStyle = palette[idx];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      if (extraFn) extraFn(ctx);
    });
  }

  _buildAll() {
    // 1. Fair-Faced Concrete (tie holes + subtle formwork grain)
    const concreteTex = this._noisePaletteTex(['#d5d1c7', '#ccc7bc', '#c3beb2', '#dedad0'], 11, (ctx) => {
      ctx.fillStyle = '#aba69b';
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillStyle = '#8b877d';
      ctx.fillRect(3, 3, 2, 2);
      ctx.fillRect(11, 3, 2, 2);
      ctx.fillRect(3, 11, 2, 2);
      ctx.fillRect(11, 11, 2, 2);
    });
    this.materials.concrete = new THREE.MeshLambertMaterial({ map: concreteTex });

    // 2. Dark Architectural Concrete
    const darkConcreteTex = this._noisePaletteTex(['#46443f', '#3d3b37', '#353430', '#4f4d47'], 22, (ctx) => {
      ctx.fillStyle = '#2a2926';
      ctx.fillRect(0, 15, 16, 1);
    });
    this.materials.darkConcrete = new THREE.MeshLambertMaterial({ map: darkConcreteTex });

    // 3. Honed Limestone (warm stone courses)
    const limestoneTex = this._noisePaletteTex(['#eae4d6', '#e2dbc9', '#d9d1bd', '#efeae0'], 33, (ctx) => {
      ctx.fillStyle = '#c8c0ac';
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(7, 0, 1, 7);
      ctx.fillRect(15, 8, 1, 8);
    });
    this.materials.limestone = new THREE.MeshLambertMaterial({ map: limestoneTex });

    // 4. Striated Travertine
    const travertineTex = this._makePixelTexture((ctx) => {
      const rows = ['#dfd6c3', '#d7ccb6', '#e6decb', '#cfc3ac'];
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = this._hash(x * 0.4, y * 2.2, 44);
          ctx.fillStyle = rows[Math.floor(r * rows.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
    this.materials.travertine = new THREE.MeshLambertMaterial({ map: travertineTex });

    // 5. Structural Steel
    const steelTex = this._noisePaletteTex(['#313336', '#282a2d', '#3a3d40', '#232528'], 55, (ctx) => {
      ctx.fillStyle = '#4c5055';
      ctx.fillRect(1, 1, 14, 1);
      ctx.fillRect(1, 1, 1, 14);
    });
    this.materials.steel = new THREE.MeshLambertMaterial({ map: steelTex });

    // 6. Anodised Aluminium (brushed vertical louver)
    const aluTex = this._makePixelTexture((ctx) => {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = x % 4 === 0 ? '#979a9d' : (x % 2 === 0 ? '#babdc0' : '#c9cccf');
        ctx.fillRect(x, 0, 1, 16);
      }
    });
    this.materials.aluminium = new THREE.MeshLambertMaterial({ map: aluTex });

    // 7. Architectural Glass (translucent pixel glazing with crisp diagonal highlight)
    const glassTex = this._makePixelTexture((ctx) => {
      ctx.fillStyle = '#9bb2b8';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#c8dce0';
      for (let i = 2; i < 9; i++) {
        ctx.fillRect(i, 12 - i, 2, 1);
      }
      ctx.fillStyle = '#6f878d';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
    });
    this.materials.glass = new THREE.MeshLambertMaterial({
      map: glassTex,
      transparent: true,
      opacity: 0.72
    });

    // 8. Natural Oak Timber
    const timberTex = this._makePixelTexture((ctx) => {
      const tones = ['#8e6b4f', '#815f44', '#9c785b', '#74543b'];
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const r = this._hash(x * 0.2, y * 1.5, 66);
          ctx.fillStyle = tones[Math.floor(r * tones.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
    this.materials.timber = new THREE.MeshLambertMaterial({ map: timberTex });

    // 9. Oxidised Bronze Accent (Crane / Architectural Highlight)
    const bronzeTex = this._noisePaletteTex(['#9e5a3b', '#8d4f32', '#ad6746', '#7d4429'], 77);
    this.materials.bronze = new THREE.MeshLambertMaterial({ map: bronzeTex });

    // 10. Muted Architectural Grass & Moss
    const grassTex = this._noisePaletteTex(['#6f7d5b', '#657352', '#798864', '#5b6849'], 88);
    this.materials.grass = new THREE.MeshLambertMaterial({ map: grassTex });

    // 11. Soil
    const soilTex = this._noisePaletteTex(['#5e4d3e', '#524335', '#695747', '#493b2f'], 99);
    this.materials.soil = new THREE.MeshLambertMaterial({ map: soilTex });

    // 12. Gravel
    const gravelTex = this._noisePaletteTex(['#9d9a91', '#8d8a81', '#aba89f', '#7d7a72'], 101);
    this.materials.gravel = new THREE.MeshLambertMaterial({ map: gravelTex });

    // 13. Asphalt Road
    const asphaltTex = this._noisePaletteTex(['#2d2d2b', '#262624', '#343431'], 111, (ctx) => {
      ctx.fillStyle = '#c5c1b6';
      ctx.fillRect(7, 2, 2, 5);
      ctx.fillRect(7, 10, 2, 5);
    });
    this.materials.asphalt = new THREE.MeshLambertMaterial({ map: asphaltTex });

    // 14. Reflecting Water
    const waterTex = this._noisePaletteTex(['#5c717a', '#647b84', '#536770'], 121);
    this.materials.water = new THREE.MeshLambertMaterial({
      map: waterTex,
      transparent: true,
      opacity: 0.85
    });

    // 15. Scaffolding Light Steel
    const scaffoldTex = this._makePixelTexture((ctx) => {
      ctx.fillStyle = '#b4b0a6';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#7b7870';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#b4b0a6';
      ctx.fillRect(4, 4, 8, 8);
    });
    this.materials.scaffold = new THREE.MeshLambertMaterial({ map: scaffoldTex });
  }

  get(name) {
    return this.materials[name] || this.materials.concrete;
  }

  dispose() {
    this.textures.forEach((t) => t.dispose());
    Object.values(this.materials).forEach((m) => m.dispose());
  }
}
