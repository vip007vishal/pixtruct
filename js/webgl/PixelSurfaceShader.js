import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

export const pixelSurfaceVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const pixelSurfaceFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec2 uTrail;
  uniform vec2 uVelocity;
  uniform float uEnergy;
  uniform float uTheme; // 0.0 = chalk light, 1.0 = obsidian dark
  uniform float uIntroProgress; // 0..1 opening sequence reveal

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  // Procedural architectural blueprint layer (structural grid, datum lines, crosshairs)
  float blueprintLayer(vec2 uv, float aspect) {
    vec2 p = vec2(uv.x * aspect, uv.y);

    // Major structural bays
    vec2 majorGrid = abs(fract(p * 4.0 - 0.5) - 0.5) / fwidth(p * 4.0);
    float majorLine = 1.0 - min(min(majorGrid.x, majorGrid.y), 1.0);

    // Minor drafting subdivisions
    vec2 minorGrid = abs(fract(p * 16.0 - 0.5) - 0.5) / fwidth(p * 16.0);
    float minorLine = (1.0 - min(min(minorGrid.x, minorGrid.y), 1.0)) * 0.35;

    // Diagonal structural truss / section line
    float diag = abs(fract((p.x + p.y) * 2.0) - 0.5);
    float diagLine = 1.0 - smoothstep(0.0, 0.012, diag);

    // Architectural elevation datum markers at grid intersections
    vec2 cell = fract(p * 4.0) - 0.5;
    float crossH = (1.0 - smoothstep(0.0, 0.012, abs(cell.y))) * step(abs(cell.x), 0.06);
    float crossV = (1.0 - smoothstep(0.0, 0.012, abs(cell.x))) * step(abs(cell.y), 0.06);
    float crossHair = max(crossH, crossV);

    return clamp(majorLine * 0.65 + minorLine * 0.45 + diagLine * 0.22 + crossHair * 0.85, 0.0, 1.0);
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 uv = vUv;

    // Aspect-corrected coordinates for physically coherent radial fields
    vec2 p = vec2(uv.x * aspect, uv.y);
    vec2 m = vec2(uMouse.x * aspect, uMouse.y);
    vec2 tr = vec2(uTrail.x * aspect, uTrail.y);

    // Fine pixel cell lattice (rectangular architectural proportions)
    float cellDensity = uResolution.x < 768.0 ? 32.0 : 54.0;
    vec2 gridRes = vec2(cellDensity * aspect, cellDensity);
    vec2 cellId = floor(uv * gridRes);
    vec2 cellUv = fract(uv * gridRes);
    vec2 cellCenter = (cellId + 0.5) / gridRes;
    vec2 cellP = vec2(cellCenter.x * aspect, cellCenter.y);

    float rnd = hash21(cellId);

    // 3-Tier Layered Deformation Field
    float dPrimary = length(cellP - m);
    float dTrail = length(cellP - tr);

    // Tier 1: Immediate directional push away from pointer + along velocity
    float radius1 = 0.14;
    float tier1 = smoothstep(radius1, 0.0, dPrimary) * uEnergy;
    vec2 pushDir = normalize(cellP - m + vec2(0.0001));
    vec2 velDir = uVelocity * 0.045;

    // Tier 2: Secondary outward ripple wave
    float radius2 = 0.28;
    float ripplePhase = sin(dPrimary * 34.0 - uTime * 3.8) * 0.5 + 0.5;
    float tier2 = smoothstep(radius2, 0.03, dPrimary) * ripplePhase * 0.55 * uEnergy;

    // Tier 3: Trailing velocity wake
    float radius3 = 0.22;
    float tier3 = smoothstep(radius3, 0.0, dTrail) * 0.48 * uEnergy;

    float totalField = clamp(tier1 * 0.95 + tier2 * 0.55 + tier3 * 0.45, 0.0, 1.0);

    // Physical displacement of sampling coordinates (damped, directional)
    vec2 dispOffset = (pushDir * tier1 * 0.014 + velDir * (tier1 + tier3) * 0.16) * (0.65 + 0.7 * rnd);
    vec2 displacedUv = uv - dispOffset;

    // Base architectural surface colours
    vec3 chalkBase = vec3(0.9647, 0.9608, 0.9451);     // #F6F5F1
    vec3 chalkSubtle = vec3(0.9216, 0.9098, 0.8784);   // #EBE8E0
    vec3 obsidianBase = vec3(0.0706, 0.0706, 0.0627);  // #121210
    vec3 obsidianSubtle = vec3(0.1059, 0.1059, 0.0941);// #1B1B18
    vec3 bronzeAccent = vec3(0.6196, 0.3529, 0.2314);  // #9E5A3B

    vec3 baseCol = mix(chalkBase, obsidianBase, uTheme);
    vec3 elevatedCol = mix(chalkSubtle, obsidianSubtle, uTheme);
    vec3 lineCol = mix(vec3(0.082, 0.082, 0.075), vec3(0.965, 0.961, 0.945), uTheme);

    // Subtle idle architectural grain & hairline cell border (barely visible at rest)
    float cellBorder = smoothstep(0.0, 0.045, cellUv.x) * smoothstep(0.0, 0.045, cellUv.y)
                     * smoothstep(1.0, 0.955, cellUv.x) * smoothstep(1.0, 0.955, cellUv.y);
    float idleGrid = (1.0 - cellBorder) * (0.022 + 0.015 * uIntroProgress);

    // Subtle elevation & directional shading on displaced pixel cells
    float cellLift = totalField * (0.35 + 0.65 * rnd);
    float cellEdge = (1.0 - cellBorder) * totalField * 0.16;

    // Ambient breathing only very subtly in idle
    float ambientShift = sin(uTime * 0.65 + cellId.x * 0.25 + cellId.y * 0.18) * 0.5 + 0.5;
    vec3 surface = mix(baseCol, elevatedCol, cellLift * 0.85 + ambientShift * 0.06);

    // Underlying architectural blueprint revealed inside displaced pixel field
    float bp = blueprintLayer(displacedUv, aspect);
    float revealMask = smoothstep(0.08, 0.72, totalField);

    // Combine idle grid, active cell edges, and revealed blueprint
    surface = mix(surface, lineCol, idleGrid);
    surface = mix(surface, lineCol, cellEdge * 0.6);
    surface = mix(surface, mix(lineCol, bronzeAccent, 0.38), bp * revealMask * 0.48);

    // Very subtle architectural vignette for depth without heavy gradients
    float distCenter = length(uv - 0.5);
    surface *= 1.0 - distCenter * (uTheme > 0.5 ? 0.14 : 0.035);

    gl_FragColor = vec4(surface, 1.0);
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
      uTheme: { value: options.theme ?? 0.0 },
      uIntroProgress: { value: 0.0 }
    },
    vertexShader: pixelSurfaceVertexShader,
    fragmentShader: pixelSurfaceFragmentShader,
    depthWrite: false,
    depthTest: false
  });
}
