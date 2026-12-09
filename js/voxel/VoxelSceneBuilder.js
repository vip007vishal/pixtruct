import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * VoxelSceneBuilder — Constructs distinct architectural voxel worlds for every
 * zone of PIXTRUCT using instanced voxel geometry.
 */
export class VoxelSceneBuilder {
  constructor(factory) {
    this.factory = factory;
  }

  _createBaseScene(lightIntensity = 1.0) {
    const scene = new THREE.Scene();
    const ambient = new THREE.AmbientLight(0xf6f5f1, 0.72 * lightIntensity);
    const sun = new THREE.DirectionalLight(0xfff9ee, 1.05 * lightIntensity);
    sun.position.set(18, 28, 14);
    const fill = new THREE.DirectionalLight(0xd7d4ca, 0.35 * lightIntensity);
    fill.position.set(-16, 10, -12);
    scene.add(ambient, sun, fill);
    return scene;
  }

  /**
   * HERO: Full Voxel Construction World (4 staged groups + animated crane jib)
   */
  buildHeroWorld() {
    const scene = this._createBaseScene(1.0);
    const b = this.factory.createBuilder();

    // Stage 1: Terrain, soil strata, gravel pad & asphalt site road
    b.fillBox(-12, -2, -10, 12, -2, 10, 'soil', 1);
    b.fillBox(-12, -1, -10, 12, -1, 10, 'grass', 1);
    b.fillBox(-8, -1, -6, 8, -1, 5, 'gravel', 1);
    b.fillBox(-12, -1, 7, 12, -1, 9, 'asphalt', 1);

    // Stage 2: Deep Foundation & Transfer Slab
    b.fillBox(-6, -1, -4, 6, 0, 3, 'darkConcrete', 2);

    // Stage 3: Structural Frame, Cantilever Slabs & Scaffolding
    const cols = [[-5, -3], [0, -3], [5, -3], [-5, 2], [0, 2], [5, 2]];
    cols.forEach(([cx, cz]) => b.addColumn(cx, 1, 8, cz, 'steel', 3));

    // Floor 1 & 2 Slabs + Dramatic Cantilevered Roof
    b.fillBox(-6, 4, -4, 7, 4, 3, 'concrete', 3);
    b.fillBox(-7, 8, -4, 5, 8, 3, 'concrete', 3);

    // Scaffolding on right wing
    for (let y = 1; y <= 7; y += 2) {
      b.fillBox(7, y, -3, 7, y, 2, 'scaffold', 3);
    }
    b.addColumn(7, 1, 8, -3, 'scaffold', 3);
    b.addColumn(7, 1, 8, 2, 'scaffold', 3);

    // Tower Crane Mast (Bronze & Steel)
    b.fillBox(-9, 0, -6, -8, 1, -5, 'darkConcrete', 3);
    b.addColumn(-9, 2, 14, -6, 'bronze', 3);

    // Stage 4: Architectural Enclosure, Glass, Limestone Core, Trees & Material Stacks
    b.fillBox(-5, 1, -3, -1, 3, 2, 'limestone', 4);
    b.fillBox(1, 1, 2, 4, 3, 2, 'glass', 4);
    b.fillBox(-4, 5, 2, 3, 7, 2, 'glass', 4);
    b.fillBox(-4, 5, -3, 3, 7, -3, 'limestone', 4);
    b.fillBox(-6, 7, -3, 4, 7, 2, 'timber', 4);

    // Material stacks on gravel pad
    b.fillBox(8, 0, -5, 10, 1, -3, 'limestone', 4);
    b.fillBox(8, 0, 0, 10, 0, 2, 'timber', 4);

    // Landscaping trees
    b.addTree(-10, 0, 3, 4);
    b.addTree(10, 0, -8, 4);
    b.addTree(-4, 0, -8, 4);

    const stageGroups = b.buildByStage();
    const worldGroup = new THREE.Group();
    Object.values(stageGroups).forEach((g) => worldGroup.add(g));

    // Separate rotating Crane Jib assembly (Stage 3)
    const jibBuilder = this.factory.createBuilder();
    jibBuilder.fillBox(-4, 0, 0, 11, 0, 0, 'bronze', 3);
    jibBuilder.fillBox(-4, 1, 0, -2, 1, 0, 'darkConcrete', 3); // counterweight
    jibBuilder.addColumn(7, -4, -1, 0, 'steel', 3); // cable
    jibBuilder.fillBox(6, -5, -1, 8, -4, 1, 'concrete', 3); // suspended slab
    const craneJib = jibBuilder.buildSingleGroup();
    craneJib.position.set(-9, 14, -6);
    if (stageGroups[3]) {
      stageGroups[3].add(craneJib);
    } else {
      worldGroup.add(craneJib);
    }

    scene.add(worldGroup);
    return { scene, worldGroup, stageGroups, craneJib };
  }

  /**
   * STUDIO HQ: Cutaway Architectural Headquarters
   */
  buildStudioHQ() {
    const scene = this._createBaseScene(1.0);
    const b = this.factory.createBuilder();

    b.fillBox(-8, -1, -7, 8, -1, 7, 'gravel', 1);
    b.fillBox(-8, -1, 5, 8, -1, 7, 'asphalt', 1);

    // Main L-shaped studio building with cutaway front-right corner
    b.fillBox(-6, 0, -5, 6, 0, 3, 'darkConcrete', 1);
    b.fillBox(-6, 1, -5, -6, 6, 3, 'limestone', 1);
    b.fillBox(-6, 1, -5, 6, 6, -5, 'concrete', 1);
    b.fillBox(-5, 3, -4, 5, 3, 0, 'timber', 1); // mezzanine
    b.fillBox(-6, 7, -5, 6, 7, 3, 'concrete', 1); // roof slab

    // Glass front facade on left wing
    b.fillBox(-5, 1, 3, -1, 6, 3, 'glass', 1);
    // Interior architectural model tables visible in cutaway
    b.fillBox(1, 1, -2, 3, 1, 0, 'timber', 1);
    b.setBlock(2, 2, -1, 'limestone', 1);
    b.addTree(6, 0, -2, 1);

    const group = b.buildSingleGroup();
    scene.add(group);
    return { scene, group };
  }

  /**
   * DISCIPLINES: 4 Distinct Architectural Voxel Environments
   */
  buildDisciplineWorld(index) {
    const scene = this._createBaseScene(1.0);
    const b = this.factory.createBuilder();

    if (index === 0) {
      // 01: Structural Architecture (Cantilevered Post-Tensioned Frame)
      b.fillBox(-6, -1, -5, 6, -1, 5, 'darkConcrete', 1);
      [[-4, -3], [0, -3], [-4, 3], [0, 3]].forEach(([x, z]) => b.addColumn(x, 0, 7, z, 'concrete', 1));
      b.fillBox(-5, 3, -4, 5, 3, 4, 'concrete', 1);
      b.fillBox(-5, 7, -4, 6, 7, 4, 'limestone', 1);
      b.fillBox(-2, 0, -2, -1, 6, 2, 'bronze', 1); // structural core
    } else if (index === 1) {
      // 02: Precision Construction (Active Site + Crane + Scaffolding)
      b.fillBox(-6, -1, -5, 6, -1, 5, 'gravel', 1);
      b.fillBox(-3, 0, -3, 3, 0, 3, 'darkConcrete', 1);
      b.fillBox(-2, 1, -2, 2, 4, 2, 'concrete', 1);
      b.fillBox(3, 1, -2, 3, 4, 2, 'scaffold', 1);
      b.addColumn(-5, 0, 9, -4, 'bronze', 1);
      b.fillBox(-6, 9, -4, 2, 9, -4, 'bronze', 1);
      b.fillBox(4, 0, 2, 5, 1, 4, 'timber', 1);
    } else if (index === 2) {
      // 03: Facade & Envelope Systems (Layered Glass & Aluminium Fins)
      b.fillBox(-6, -1, -4, 6, -1, 4, 'darkConcrete', 1);
      b.fillBox(-4, 0, -2, 4, 6, -2, 'concrete', 1);
      b.fillBox(-4, 0, 0, 4, 6, 0, 'glass', 1);
      for (let x = -4; x <= 4; x += 2) {
        b.addColumn(x, 0, 6, 2, 'aluminium', 1);
      }
      b.fillBox(-5, 7, -3, 5, 7, 3, 'concrete', 1);
    } else {
      // 04: Interior Spatial Engineering (Cutaway Staircase + Timber Soffit)
      b.fillBox(-6, -1, -5, 6, -1, 5, 'limestone', 1);
      b.fillBox(-6, 0, -5, -6, 6, 5, 'concrete', 1);
      b.fillBox(-6, 0, -5, 6, 6, -5, 'concrete', 1);
      b.fillBox(-5, 6, -4, 5, 6, 4, 'timber', 1);
      // Voxel staircase
      for (let s = 0; s < 5; s++) {
        b.fillBox(-3 + s, s, -2, -3 + s, s, 0, 'steel', 1);
      }
      b.fillBox(1, 0, 1, 4, 1, 3, 'travertine', 1);
      b.fillBox(-2, 5, -4, 3, 5, -4, 'bronze', 1);
    }

    const group = b.buildSingleGroup();
    scene.add(group);
    return { scene, group };
  }

  /**
   * SELECTED WORKS: 4 Unique Voxel Architectural Dioramas
   */
  buildProjectDiorama(key) {
    const scene = this._createBaseScene(1.0);
    const b = this.factory.createBuilder();

    if (key === 'kloten') {
      // Haus Kloten: Sloped hillside + water court + 8m concrete cantilever
      b.fillBox(-7, -2, -5, 7, -1, 5, 'soil', 1);
      b.fillBox(-7, 0, -5, 0, 1, 5, 'grass', 1);
      b.fillBox(1, -1, -3, 6, -1, 4, 'water', 1);
      b.fillBox(-5, 1, -3, 0, 3, 3, 'concrete', 1);
      b.fillBox(-4, 4, -3, 6, 6, 3, 'concrete', 1);
      b.fillBox(0, 4, -2, 5, 4, 2, 'timber', 1);
      b.fillBox(5, 5, -2, 5, 5, 2, 'glass', 1);
    } else if (key === 'vespera') {
      // Vespera Pavilion: Limestone colonnade + reflecting court + flat roof
      b.fillBox(-7, -1, -6, 7, -1, 6, 'water', 1);
      b.fillBox(-5, 0, -4, 5, 0, 4, 'travertine', 1);
      for (let x = -4; x <= 4; x += 2) {
        b.addColumn(x, 1, 4, 3, 'limestone', 1);
        b.addColumn(x, 1, 4, -3, 'limestone', 1);
      }
      b.fillBox(-3, 1, -2, 3, 4, 2, 'glass', 1);
      b.fillBox(-6, 5, -5, 6, 5, 5, 'limestone', 1);
    } else if (key === 'foundry') {
      // The Foundry Loft: Industrial steel trusses + sawtooth roof
      b.fillBox(-7, -1, -5, 7, -1, 5, 'asphalt', 1);
      b.fillBox(-5, 0, -4, 5, 5, -4, 'darkConcrete', 1);
      b.fillBox(-5, 0, -4, -5, 5, 4, 'darkConcrete', 1);
      b.fillBox(-4, 0, 4, 4, 4, 4, 'glass', 1);
      [[-4, 4], [0, 4], [4, 4]].forEach(([x, z]) => b.addColumn(x, 0, 5, z, 'steel', 1));
      // Sawtooth roof profile
      b.fillBox(-5, 6, -4, -1, 7, 4, 'steel', 1);
      b.fillBox(0, 6, -4, 5, 8, 4, 'steel', 1);
    } else {
      // Solis Tower: Tall 11-storey commercial tower with rhythmic aluminium louvers
      b.fillBox(-6, -1, -6, 6, -1, 6, 'gravel', 1);
      b.fillBox(-3, 0, -3, 3, 11, 3, 'glass', 1);
      b.fillBox(-2, 0, -2, 2, 11, 2, 'darkConcrete', 1);
      for (let x = -3; x <= 3; x += 2) {
        b.addColumn(x, 0, 12, 3, 'aluminium', 1);
        b.addColumn(x, 0, 12, -3, 'aluminium', 1);
      }
      b.fillBox(-3, 12, -3, 3, 12, 3, 'concrete', 1);
    }

    const group = b.buildSingleGroup();
    scene.add(group);
    return { scene, group };
  }

  /**
   * CONSTRUCTION PROCESS: 6-Stage Block-by-Block Voxel Formation
   */
  buildProcessWorld() {
    const scene = this._createBaseScene(1.0);
    const b = this.factory.createBuilder();

    // Stage 1: Voxel Terrain & Construction Grid
    b.fillBox(-7, -2, -6, 7, -2, 6, 'soil', 1);
    b.fillBox(-7, -1, -6, 7, -1, 6, 'grass', 1);
    b.fillBox(-5, -1, -4, 5, -1, 4, 'gravel', 1);

    // Stage 2: Substructure Piles & Foundation Slab
    [[-4, -3], [0, -3], [4, -3], [-4, 2], [0, 2], [4, 2]].forEach(([px, pz]) => {
      b.fillBox(px, -3, pz, px, -1, pz, 'darkConcrete', 2);
    });
    b.fillBox(-4, 0, -3, 4, 0, 2, 'darkConcrete', 2);

    // Stage 3: Structural Columns, Slabs & Cantilever
    [[-4, -3], [0, -3], [-4, 2], [0, 2]].forEach(([cx, cz]) => b.addColumn(cx, 1, 6, cz, 'steel', 3));
    b.fillBox(-4, 3, -3, 3, 3, 2, 'concrete', 3);
    b.fillBox(-5, 7, -4, 5, 7, 3, 'concrete', 3);

    // Stage 4: Facade Glazing & Aluminium Envelope
    b.fillBox(-3, 1, 2, 2, 6, 2, 'glass', 4);
    b.fillBox(-3, 1, -3, 2, 6, -3, 'glass', 4);
    b.addColumn(-2, 1, 6, 2, 'aluminium', 4);
    b.addColumn(1, 1, 6, 2, 'aluminium', 4);

    // Stage 5: Interior Craftsmanship (Core, Timber Soffit, Bronze Stair)
    b.fillBox(-4, 1, -2, -3, 6, 1, 'limestone', 5);
    b.fillBox(-4, 6, -3, 4, 6, 2, 'timber', 5);
    b.setBlock(0, 1, 0, 'bronze', 5);
    b.setBlock(1, 2, 0, 'bronze', 5);

    // Stage 6: Completed Architecture (Limestone Wing, Road, Water Court & Trees)
    b.fillBox(3, 1, -3, 4, 6, 2, 'limestone', 6);
    b.fillBox(1, 0, 3, 5, 0, 5, 'water', 6);
    b.fillBox(-7, -1, 5, 7, -1, 6, 'asphalt', 6);
    b.addTree(-6, 0, -4, 6);
    b.addTree(6, 0, -4, 6);

    const stageGroups = b.buildByStage();
    const worldGroup = new THREE.Group();
    Object.values(stageGroups).forEach((g) => worldGroup.add(g));
    scene.add(worldGroup);
    return { scene, worldGroup, stageGroups };
  }

  /**
   * MATERIALITY: Tactile Voxel Material Assembly Samples
   */
  buildMaterialSample(matKey) {
    const scene = this._createBaseScene(1.05);
    const b = this.factory.createBuilder();

    b.fillBox(-2, -2, -2, 2, -2, 2, 'darkConcrete', 1);
    b.fillBox(-2, -1, -2, 2, 1, 2, matKey, 1);
    b.fillBox(-1, 2, -1, 2, 2, 1, matKey, 1);

    const group = b.buildSingleGroup();
    scene.add(group);
    return { scene, group };
  }

  /**
   * ENQUIRY: Completed PIXTRUCT Site Office & Courtyard
   */
  buildEnquiryOffice() {
    const scene = this._createBaseScene(1.0);
    const b = this.factory.createBuilder();

    b.fillBox(-7, -1, -5, 7, -1, 5, 'grass', 1);
    b.fillBox(-7, -1, 3, 7, -1, 5, 'asphalt', 1);
    b.fillBox(-5, 0, -3, 5, 0, 2, 'travertine', 1);
    b.fillBox(-4, 1, -2, 4, 4, 1, 'limestone', 1);
    b.fillBox(-3, 1, 1, 2, 3, 1, 'glass', 1);
    b.fillBox(3, 1, 1, 3, 3, 1, 'bronze', 1); // lit portal
    b.fillBox(-5, 5, -3, 5, 5, 2, 'concrete', 1);
    b.addTree(-6, 0, -3, 1);
    b.addTree(6, 0, -2, 1);

    const group = b.buildSingleGroup();
    scene.add(group);
    return { scene, group };
  }
}
