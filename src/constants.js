// Classes from COCO-80 that map closest to "screen / monitor"
export const TARGET_CLASSES = ['tv', 'laptop']

// How often to run COCO-SSD detection (milliseconds). 100ms = ~10 fps.
export const DETECTION_INTERVAL_MS = 100

// Maximum number of simultaneous detections to consider
export const MAX_DETECTIONS = 5

// Minimum confidence score to accept a detection
export const MIN_SCORE = 0.5

// Number of pre-allocated Three.js meshes (pool). Must be >= MAX_DETECTIONS.
export const MESH_POOL_SIZE = MAX_DETECTIONS
