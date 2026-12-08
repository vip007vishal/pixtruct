import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import { PIXEL_CONFIG } from './PixelConfig.js';

export const pixelSurfaceVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying float vVertexLift;

  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec2 uVelocity;
  uniform float uEnergy;
  uniform vec4 uImpulses[6];

  void main() {
    vUv = uv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vec2(uv.x * aspect, uv.y);
    vec2 m = vec2(uMouse.x * aspect, uMouse.y);

    float d = length(p - m);
    float falloff = (1.0 - smoothstep(0.0, 0.22, d)) * uEnergy;

    // Subtle memory wave lift
    float memLift = 0.0;
    for (int i = 0; i < 6; i++) {
      vec4 imp = uImpulses[i];
      float age = imp.w;
      float active = 1.0 - smoothstep(0.0, 1.0, age);
      vec2 ip = vec2(imp.x * aspect, imp.y);
      float id = length(p - ip);
      memLift += (1.0 - smoothstep(0.0, 0.18, id)) * imp.z * active * 0.45;
    }

    vec3 pos = position;
    vec2 push = normalize(p - m + vec2(0.0001));
    pos.xy += (push * falloff * 0.018 + uVelocity * falloff * 0.012);
    pos.z += (falloff + memLift) * 0.04;

    vVertexLift = clamp(falloff + memLift, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const pixelSurfaceFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying float vVertexLift;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec2 uTrail;
  uniform vec2 uVelocity;
  uniform float uEnergy;
  uniform float uDarkMode;      // 0.0 = light CSS surfaces, 1.0 = dark obsidian section
  uniform float uIntroProgress; // 0..1 opening sequence
  uniform float uCellSizePx;    // Screen-space pixel cell size
  uniform vec4 uImpulses[6];    // (x, y, strength, age)
  uniform vec2 uImpulseDirs[6];

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  // Crisp procedural architectural blueprint layer (structural grid, datum ticks, crosshairs)
  float blueprintLayer(vec2 uv, float aspect) {
    vec2 p = vec2(uv.x * aspect, uv.y);

    // Major architectural bays
    vec2 majorCoord = p * 3.5;
    vec2 majorDist = abs(fract(majorCoord - 0.5) - 0.5);
    vec2 majorFw = max(fwidth(majorCoord), vec2(0.0005));
    vec2 majorAA = 1.0 - smoothstep(vec2(0.0), majorFw * 1.4, majorDist);
    float majorLine = max(majorAA.x, majorAA.y);

    // Fine drafting subdivisions
    vec2 minorCoord = p * 14.0;
    vec2 minorDist = abs(fract(minorCoord - 0.5) - 0.5);
    vec2 minorFw = max(fwidth(minorCoord), vec2(0.0005));
    vec2 minorAA = 1.0 - smoothstep(vec2(0.0), minorFw * 1.3, minorDist);
    float minorLine = max(minorAA.x, minorAA.y) * 0.35;

    // Diagonal structural bracing line
    float diagDist = abs(fract((p.x + p.y) * 1.75) - 0.5);
    float diagLine = (1.0 - smoothstep(0.0, 0.01, diagDist)) * 0.25;

    // Crosshairs at bay intersections
    vec2 cell = fract(majorCoord) - 0.5;
    float crossH = (1.0 - smoothstep(0.0, 0.018, abs(cell.y))) * (1.0 - smoothstep(0.055, 0.065, abs(cell.x)));
    float crossV = (1.0 - smoothstep(0.0, 0.018, abs(cell.x))) * (1.0 - smoothstep(0.055, 0.065, abs(cell.y)));
    float crossHair = max(crossH, crossV);

    return clamp(majorLine * 0.7 + minorLine + diagLine + crossHair * 0.85, 0.0, 1.0);
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 uv = vUv;
    vec2 p = vec2(uv.x * aspect, uv.y);
    vec2 m = vec2(uMouse.x * aspect, uMouse.y);
    vec2 tr = vec2(uTrail.x * aspect, uTrail.y);

    // Screen-space adaptive grid
    vec2 baseGrid = max(uResolution / max(uCellSizePx, 8.0), vec2(12.0));

    // Dynamic cell sizing: slightly larger / separated near active cursor
    float dCursor = length(p - m);
    float localExpand = (1.0 - smoothstep(0.0, 0.19, dCursor)) * uEnergy;
    vec2 activeGrid = mix(baseGrid, baseGrid * 0.72, localExpand * 0.55);

    vec2 gridCoord = uv * activeGrid;
    vec2 cellId = floor(gridCoord);
    vec2 cellCenter = (cellId + 0.5) / activeGrid;
    vec2 cellP = vec2(cellCenter.x * aspect, cellCenter.y);
    float rnd = hash21(cellId);

    // --- Layer 1: Immediate Pointer Push (directional) ---
    float d1 = length(cellP - m);
    float tier1 = (1.0 - smoothstep(0.0, 0.14, d1)) * uEnergy;
    vec2 pushDir = normalize(cellP - m + vec2(0.0001));
    vec2 velVec = clamp(uVelocity, vec2(-2.5), vec2(2.5));

    // --- Layer 2: Secondary Outward Displacement Wave ---
    float wavePhase = sin(d1 * 30.0 - uTime * 3.6) * 0.5 + 0.5;
    float tier2 = (1.0 - smoothstep(0.02, 0.27, d1)) * wavePhase * 0.6 * uEnergy;

    // --- Layer 3: Trailing Velocity Wake + 6-Slot Interaction Memory ---
    float dTrail = length(cellP - tr);
    float tier3 = (1.0 - smoothstep(0.0, 0.21, dTrail)) * 0.45 * uEnergy;

    float memField = 0.0;
    vec2 memOffset = vec2(0.0);
    for (int i = 0; i < 6; i++) {
      vec4 imp = uImpulses[i];
      float life = 1.0 - smoothstep(0.0, 1.0, imp.w);
      if (life > 0.01 && imp.z > 0.01) {
        vec2 ip = vec2(imp.x * aspect, imp.y);
        float id = length(cellP - ip);
        float mf = (1.0 - smoothstep(0.0, 0.16, id)) * imp.z * life;
        memField += mf * 0.42;
        memOffset += uImpulseDirs[i] * mf * 0.012;
      }
    }

    float totalField = clamp(tier1 * 0.95 + tier2 * 0.55 + tier3 * 0.45 + memField, 0.0, 1.0);

    // True Spatial Pixel Cell Displacement
    vec2 cellDisplacement = (pushDir * tier1 * 0.016 + velVec * (tier1 + tier3) * 0.012 + memOffset) * (0.6 + 0.8 * rnd);
    vec2 displacedUv = uv - cellDisplacement;
    vec2 cellUv = fract(displacedUv * activeGrid);

    // Cell border & fragmentation gap (cells separate slightly under pressure)
    float gap = 0.03 + totalField * 0.11 * (0.5 + 0.5 * rnd);
    float cellMaskX = smoothstep(0.0, gap, cellUv.x) * (1.0 - smoothstep(1.0 - gap, 1.0, cellUv.x));
    float cellMaskY = smoothstep(0.0, gap, cellUv.y) * (1.0 - smoothstep(1.0 - gap, 1.0, cellUv.y));
    float cellInside = cellMaskX * cellMaskY;
    float cellEdge = 1.0 - cellInside;

    // Colours calibrated to Chalk (#F6F5F1) and Obsidian (#121210)
    vec3 darkInk = vec3(0.082, 0.082, 0.075);
    vec3 lightInk = vec3(0.965, 0.961, 0.945);
    vec3 bronzeAccent = vec3(0.6196, 0.3529, 0.2314);
    vec3 inkCol = mix(darkInk, lightInk, uDarkMode);

    // Subtle elevation tint inside displaced cells
    vec3 cellFillCol = mix(
      vec3(0.89, 0.875, 0.84),
      vec3(0.18, 0.18, 0.165),
      uDarkMode
    );

    // Architectural blueprint revealed inside displaced zones
    float bp = blueprintLayer(displacedUv, aspect);
    float revealMask = smoothstep(0.06, 0.65, totalField);

    // Idle lattice is whisper-quiet; active displacement brings crisp edges, elevation, and blueprint
    float idleEdgeAlpha = cellEdge * (0.022 + 0.012 * uIntroProgress);
    float activeEdgeAlpha = cellEdge * totalField * 0.26;
    float cellFillAlpha = cellInside * totalField * (0.07 + 0.09 * rnd);
    float bpAlpha = bp * revealMask * 0.42;

    vec3 outCol = mix(inkCol, cellFillCol, cellFillAlpha / max(cellFillAlpha + activeEdgeAlpha + idleEdgeAlpha, 0.001));
    outCol = mix(outCol, mix(inkCol, bronzeAccent, 0.36), bpAlpha);

    float outAlpha = clamp(idleEdgeAlpha + activeEdgeAlpha + cellFillAlpha + bpAlpha + vVertexLift * 0.03, 0.0, 0.68);

    gl_FragColor = vec4(outCol, outAlpha);
  }
`;

export function createPixelSurfaceMaterial(options = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uTrail: { value: new THREE.Vector2(0.5, 0.5) },
      uVelocity: { value: new THREE.Vector2(0.0, 0.0) },
      uEnergy: { value: 0.0 },
      uDarkMode: { value: options.darkMode ?? 0.0 },
      uIntroProgress: { value: 0.0 },
      uCellSizePx: { value: window.innerWidth < 768 ? PIXEL_CONFIG.mobileCellPx : PIXEL_CONFIG.desktopCellPx },
      uImpulses: { value: options.impulses },
      uImpulseDirs: { value: options.impulseDirs }
    },
    vertexShader: pixelSurfaceVertexShader,
    fragmentShader: pixelSurfaceFragmentShader,
    transparent: true,
    depthWrite: false,
    depthTest: false
  });
}
