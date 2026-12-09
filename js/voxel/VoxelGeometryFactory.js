import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * VoxelGeometryFactory — Builds architectural voxel compositions into efficient
 * THREE.InstancedMesh batches grouped by material and optional construction stage.
 */
export class VoxelGeometryFactory {
  constructor(materialLibrary) {
    this.mats = materialLibrary;
    this.unitBox = new THREE.BoxGeometry(1, 1, 1);
  }

  createBuilder() {
    const blocks = new Map(); // key "x,y,z" -> { x, y, z, mat, stage }

    const setBlock = (x, y, z, mat = 'concrete', stage = 1) => {
      const ix = Math.round(x);
      const iy = Math.round(y);
      const iz = Math.round(z);
      blocks.set(`${ix},${iy},${iz}`, { x: ix, y: iy, z: iz, mat, stage });
    };

    const removeBlock = (x, y, z) => {
      blocks.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`);
    };

    const fillBox = (x0, y0, z0, x1, y1, z1, mat = 'concrete', stage = 1) => {
      const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
      const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
      const minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          for (let z = minZ; z <= maxZ; z++) {
            setBlock(x, y, z, mat, stage);
          }
        }
      }
    };

    const hollowBox = (x0, y0, z0, x1, y1, z1, mat = 'concrete', stage = 1) => {
      const minX = Math.min(x0, x1), maxX = Math.max(x0, x1);
      const minY = Math.min(y0, y1), maxY = Math.max(y0, y1);
      const minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          for (let z = minZ; z <= maxZ; z++) {
            if (x === minX || x === maxX || y === minY || y === maxY || z === minZ || z === maxZ) {
              setBlock(x, y, z, mat, stage);
            }
          }
        }
      }
    };

    const addColumn = (x, y0, y1, z, mat = 'steel', stage = 1) => {
      fillBox(x, y0, z, x, y1, z, mat, stage);
    };

    const addTree = (x, yBase, z, stage = 1) => {
      addColumn(x, yBase, yBase + 2, z, 'timber', stage);
      fillBox(x - 1, yBase + 3, z - 1, x + 1, yBase + 4, z + 1, 'grass', stage);
      setBlock(x, yBase + 5, z, 'grass', stage);
    };

    const buildByStage = () => {
      const stageGroups = {};
      const byStageMat = {};

      for (const b of blocks.values()) {
        const sKey = b.stage;
        if (!byStageMat[sKey]) byStageMat[sKey] = {};
        if (!byStageMat[sKey][b.mat]) byStageMat[sKey][b.mat] = [];
        byStageMat[sKey][b.mat].push(b);
      }

      const dummy = new THREE.Object3D();
      for (const [sKey, matMap] of Object.entries(byStageMat)) {
        const grp = new THREE.Group();
        for (const [matName, list] of Object.entries(matMap)) {
          const im = new THREE.InstancedMesh(this.unitBox, this.mats.get(matName), list.length);
          im.frustumCulled = false;
          im.castShadow = false;
          im.receiveShadow = false;
          list.forEach((b, idx) => {
            dummy.position.set(b.x, b.y, b.z);
            dummy.updateMatrix();
            im.setMatrixAt(idx, dummy.matrix);
          });
          im.instanceMatrix.needsUpdate = true;
          grp.add(im);
        }
        stageGroups[Number(sKey)] = grp;
      }
      return stageGroups;
    };

    const buildSingleGroup = () => {
      const root = new THREE.Group();
      const stageGroups = buildByStage();
      Object.values(stageGroups).forEach((g) => root.add(g));
      return root;
    };

    return {
      setBlock,
      removeBlock,
      fillBox,
      hollowBox,
      addColumn,
      addTree,
      buildByStage,
      buildSingleGroup
    };
  }

  dispose() {
    this.unitBox.dispose();
  }
}
