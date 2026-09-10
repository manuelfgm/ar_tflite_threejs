// How often to run body segmentation (milliseconds). 100ms = ~10 fps.
export const SEGMENTATION_INTERVAL_MS = 100

// Minimum per-pixel confidence (0–1) to consider a pixel part of a person
export const SEGMENTATION_THRESHOLD = 0.7

// RGBA tint applied to segmented (person) pixels
export const MASK_COLOR = { r: 0, g: 255, b: 255, a: 120 }
