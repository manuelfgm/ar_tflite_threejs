// Custom TFLite semantic segmentation model (DeepLabV3+ / MobileNet, trained on Cityscapes).
// `import.meta.env.BASE_URL` keeps this working both in dev ('/') and on GitHub
// Pages (where the app is served from a '/ar_tflite_threejs/' sub-path).
export const MODEL_URL = `${import.meta.env.BASE_URL}model/containerV8_deeplabv3plus_mobilenet_cityscapes_os16_fp16_640x640.tflite`

// Square input resolution expected by the model (from its filename: 640x640)
export const MODEL_INPUT_SIZE = 640

// How the model was normalized during training/export. Most Cityscapes
// DeepLabV3+ exports expect pixels scaled to [0, 1] — adjust to [-1, 1]
// (subtract 127.5, divide by 127.5) if the output looks wrong/noisy.
export const NORMALIZE_INPUT = (tensor) => tensor.div(255)

// How often to run segmentation (milliseconds). 100ms = ~10 fps.
export const SEGMENTATION_INTERVAL_MS = 100

// Opacity of the colored class-mask overlay (0–1)
export const MASK_OPACITY = 0.5

// Cityscapes 19-class labels, in trainId order (0–18), matching the model's output channels
export const CITYSCAPES_CLASSES = [
  'road', 'sidewalk', 'building', 'wall', 'fence', 'pole', 'traffic light',
  'traffic sign', 'vegetation', 'terrain', 'sky', 'person', 'rider', 'car',
  'truck', 'bus', 'train', 'motorcycle', 'bicycle',
]

// Official Cityscapes color palette, indexed the same as CITYSCAPES_CLASSES
export const CITYSCAPES_COLORS = [
  [128, 64, 128], [244, 35, 232], [70, 70, 70], [102, 102, 156], [190, 153, 153],
  [153, 153, 153], [250, 170, 30], [220, 220, 0], [107, 142, 35], [152, 251, 152],
  [70, 130, 180], [220, 20, 60], [255, 0, 0], [0, 0, 142], [0, 0, 70],
  [0, 60, 100], [0, 80, 100], [0, 0, 230], [119, 11, 32],
]
