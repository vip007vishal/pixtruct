/**
 * PixelConfig — Centralized tuning for the screen-space WebGL pixel displacement system
 */
export const PIXEL_CONFIG = {
  desktopCellPx: 18.0,
  mobileCellPx: 24.0,
  meshSegmentsDesktop: [96, 54],
  meshSegmentsMobile: [48, 28],
  maxImpulses: 6,
  impulseIntervalMs: 65,
  impulseDecayRate: 1.35,
  maxDpr: 1.75
};
