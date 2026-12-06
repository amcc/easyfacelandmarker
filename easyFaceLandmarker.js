// Run startFaceLandmarker() in setup() to load the model and start detection.

const EASY_FACE_OFFSCREEN = -10000;
const EASY_FACE_LANDMARK_COUNT = 478;
const EASY_FACE_VISION_VERSION = "0.10.14";
const EASY_FACE_MODULE_URL = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${EASY_FACE_VISION_VERSION}`;
const EASY_FACE_WASM_URL = `${EASY_FACE_MODULE_URL}/wasm`;
const EASY_FACE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";

// All 52 MediaPipe FaceLandmarker blendshape categories (in model output order)
const EASY_FACE_CATEGORIES = [
  "_neutral", "browDownLeft", "browDownRight", "browInnerUp", "browOuterUpLeft", "browOuterUpRight",
  "cheekPuff", "cheekSquintLeft", "cheekSquintRight", "eyeBlinkLeft", "eyeBlinkRight",
  "eyeLookDownLeft", "eyeLookDownRight", "eyeLookInLeft", "eyeLookInRight", "eyeLookOutLeft",
  "eyeLookOutRight", "eyeLookUpLeft", "eyeLookUpRight", "eyeSquintLeft", "eyeSquintRight",
  "eyeWideLeft", "eyeWideRight", "jawForward", "jawLeft", "jawOpen", "jawRight", "mouthClose",
  "mouthDimpleLeft", "mouthDimpleRight", "mouthFrownLeft", "mouthFrownRight", "mouthFunnel",
  "mouthLeft", "mouthLowerDownLeft", "mouthLowerDownRight", "mouthPressLeft", "mouthPressRight",
  "mouthPucker", "mouthRight", "mouthRollLower", "mouthRollUpper", "mouthShrugLower",
  "mouthShrugUpper", "mouthSmileLeft", "mouthSmileRight", "mouthStretchLeft", "mouthStretchRight",
  "mouthUpperUpLeft", "mouthUpperUpRight", "noseSneerLeft", "noseSneerRight",
];

// Named facial landmarks mapped to MediaPipe's 478-point face mesh (array = midpoint average)
const EASY_FACE_PARTS = {
  nose: 4,
  noseBridge: 168,
  forehead: 10,
  chin: 152,
  leftEye: [362, 263, 386, 374],
  rightEye: [33, 133, 159, 145],
  leftIris: 473,
  rightIris: 468,
  leftEyebrow: 334,
  rightEyebrow: 105,
  mouth: [13, 14],
  upperLip: 13,
  lowerLip: 14,
  mouthLeft: 291,
  mouthRight: 61,
  leftCheek: 280,
  rightCheek: 50,
  leftEar: 454,
  rightEar: 234,
};

const _emptyPoint = () => ({ x: EASY_FACE_OFFSCREEN, y: EASY_FACE_OFFSCREEN, z: 0 });
const _emptyBox = () => ({ xMin: 0, xMax: 0, yMin: 0, yMax: 0, width: 0, height: 0 });

function _createEmptyFace() {
  const emptyFace = {
    detected: false,
    box: _emptyBox(),
    landmarks: Array.from({ length: EASY_FACE_LANDMARK_COUNT }, _emptyPoint),
    categories: Object.fromEntries(EASY_FACE_CATEGORIES.map((name) => [name, 0])),
    blendshapes: EASY_FACE_CATEGORIES.map((categoryName, index) => ({
      index,
      score: 0,
      categoryName,
      displayName: "",
    })),
    matrix: null,
  };
  for (const part in EASY_FACE_PARTS) emptyFace[part] = _emptyPoint();
  return emptyFace;
}

// Public globals for p5.js sketches (all pre-initialized so draw() never crashes)
let faceDetected = false;
let face = _createEmptyFace();
let landmarks = face.landmarks;
let categories = face.categories;
let blendshapes = face.blendshapes;
let faces = [];
let faceResults = { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] };
let faceLandmarker = null;
let faceConnections = {
  lips: [], leftEye: [], rightEye: [], leftEyebrow: [], rightEyebrow: [],
  leftIris: [], rightIris: [], faceOval: [], tesselation: [], contours: [],
};

// Internal state
let _easyFaceFlipped = false;
let _easyFaceVideo = null;
let _easyFaceRafId = null;
let _easyFaceRunning = false;
let _easyFaceSessionId = 0;
let _easyFaceCallback = null;
let _easyFaceRuntimePromise = null;

function _loadEasyFaceRuntime(wasmPath = EASY_FACE_WASM_URL) {
  const isDefault = wasmPath === EASY_FACE_WASM_URL;
  if (isDefault && _easyFaceRuntimePromise) return _easyFaceRuntimePromise;

  const promise = (async () => {
    const { FaceLandmarker, FilesetResolver } = await import(EASY_FACE_MODULE_URL);
    const vision = await FilesetResolver.forVisionTasks(wasmPath);
    return { FaceLandmarker, vision };
  })().catch((err) => {
    if (isDefault) _easyFaceRuntimePromise = null;
    throw err;
  });

  if (isDefault) _easyFaceRuntimePromise = promise;
  return promise;
}

// Preload the MediaPipe module and WASM immediately in the browser to speed up startup
if (typeof window !== "undefined") {
  _loadEasyFaceRuntime().catch(() => {});
}

// Sync simple global variables (noseX, noseY, jawOpen, etc.) onto window/globalThis
function _syncSimpleVariables(currentFace) {
  faceDetected = currentFace.detected;
  landmarks = currentFace.landmarks;
  categories = currentFace.categories;
  blendshapes = currentFace.blendshapes;

  for (const part in EASY_FACE_PARTS) {
    globalThis[part + "X"] = currentFace[part].x;
    globalThis[part + "Y"] = currentFace[part].y;
  }
  for (const name of EASY_FACE_CATEGORIES) {
    if (name !== "_neutral") globalThis[name] = currentFace.categories[name];
  }
}

// Pre-fill all simple global variables immediately on script load
_syncSimpleVariables(face);

function _getPartPoint(scaled, idxOrList) {
  if (!Array.isArray(idxOrList)) return scaled[idxOrList] ? { ...scaled[idxOrList] } : _emptyPoint();
  let x = 0, y = 0, z = 0, n = 0;
  for (const idx of idxOrList) {
    if (scaled[idx]) { x += scaled[idx].x; y += scaled[idx].y; z += scaled[idx].z; n++; }
  }
  return n ? { x: x / n, y: y / n, z: z / n } : _emptyPoint();
}

function _computeFaceBox(points) {
  if (!points.length) return _emptyBox();
  let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
  for (const p of points) {
    if (p.x < xMin) xMin = p.x;
    if (p.x > xMax) xMax = p.x;
    if (p.y < yMin) yMin = p.y;
    if (p.y > yMax) yMax = p.y;
  }
  return { xMin, xMax, yMin, yMax, width: xMax - xMin, height: yMax - yMin };
}

function _buildFace(rawLandmarks, rawBlendshapes, rawMatrix, w, h, flipped) {
  const scaled = rawLandmarks.map((lm) => ({
    x: (flipped ? 1 - lm.x : lm.x) * w,
    y: lm.y * h,
    z: (lm.z ?? 0) * w,
  }));
  while (scaled.length < EASY_FACE_LANDMARK_COUNT) scaled.push(_emptyPoint());

  const faceCategories = Object.fromEntries(EASY_FACE_CATEGORIES.map((name) => [name, 0]));
  let faceBlendshapes = _createEmptyFace().blendshapes;
  if (rawBlendshapes?.categories) {
    faceBlendshapes = rawBlendshapes.categories.map((c) => ({
      index: c.index,
      score: c.score,
      categoryName: c.categoryName,
      displayName: c.displayName || "",
    }));
    for (const c of rawBlendshapes.categories) faceCategories[c.categoryName] = c.score;
  }

  const built = {
    detected: true,
    box: _computeFaceBox(scaled.slice(0, rawLandmarks.length)),
    landmarks: scaled,
    categories: faceCategories,
    blendshapes: faceBlendshapes,
    matrix: rawMatrix?.data ? Array.from(rawMatrix.data) : null,
  };
  for (const part in EASY_FACE_PARTS) built[part] = _getPartPoint(scaled, EASY_FACE_PARTS[part]);
  return built;
}

function _processFaceResults(results) {
  faceResults = results || { faceLandmarks: [], faceBlendshapes: [], facialTransformationMatrixes: [] };
  const detected = faceResults.faceLandmarks || [];
  if (detected.length === 0) {
    faces = [];
    Object.assign(face, _createEmptyFace());
    _syncSimpleVariables(face);
    _easyFaceCallback?.(faces, faceResults);
    return;
  }

  const w = typeof width === "number" && width > 0 ? width : 640;
  const h = typeof height === "number" && height > 0 ? height : 480;
  faces = detected.map((lms, i) =>
    _buildFace(
      lms,
      faceResults.faceBlendshapes?.[i],
      faceResults.facialTransformationMatrixes?.[i],
      w,
      h,
      _easyFaceFlipped
    )
  );
  Object.assign(face, faces[0]);
  faces[0] = face;
  _syncSimpleVariables(face);
  _easyFaceCallback?.(faces, faceResults);
}

function stopFaceLandmarker() {
  _easyFaceRunning = false;
  _easyFaceSessionId++;
  if (_easyFaceRafId !== null) {
    cancelAnimationFrame(_easyFaceRafId);
    _easyFaceRafId = null;
  }
}

async function startFaceLandmarker(videoOrImage, options = {}, callback = null) {
  if (typeof videoOrImage === "function") {
    callback = videoOrImage;
    videoOrImage = null;
    options = {};
  } else if (typeof options === "function") {
    callback = options;
    options = {};
  }

  const isPlainOptions =
    videoOrImage && typeof videoOrImage === "object" && !videoOrImage.elt && !videoOrImage.canvas &&
    !(typeof HTMLElement !== "undefined" && videoOrImage instanceof HTMLElement);
  if (isPlainOptions) {
    options = videoOrImage;
    videoOrImage = null;
  }

  stopFaceLandmarker();
  const sessionId = _easyFaceSessionId;
  _easyFaceFlipped = options.flipped ?? options.flipHorizontal ?? Boolean(videoOrImage?.flipped);
  _easyFaceCallback = callback || options.onResults || null;

  let input = videoOrImage;
  if (!input) {
    const w = typeof width === "number" && width > 0 ? width : 640;
    const h = typeof height === "number" && height > 0 ? height : 480;
    _easyFaceVideo = createCapture(VIDEO, { flipped: _easyFaceFlipped });
    _easyFaceVideo.size(w, h);
    _easyFaceVideo.hide();
    input = _easyFaceVideo;
  }

  const element = input.elt || input.canvas || input;
  const isVideo = element?.nodeName === "VIDEO";
  const runningMode = options.runningMode || (isVideo ? "VIDEO" : "IMAGE");

  const { FaceLandmarker, vision } = await _loadEasyFaceRuntime(options.wasmPath);
  if (sessionId !== _easyFaceSessionId) return;

  Object.assign(faceConnections, {
    lips: FaceLandmarker.FACE_LANDMARKS_LIPS || [],
    leftEye: FaceLandmarker.FACE_LANDMARKS_LEFT_EYE || [],
    rightEye: FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE || [],
    leftEyebrow: FaceLandmarker.FACE_LANDMARKS_LEFT_EYEBROW || [],
    rightEyebrow: FaceLandmarker.FACE_LANDMARKS_RIGHT_EYEBROW || [],
    leftIris: FaceLandmarker.FACE_LANDMARKS_LEFT_IRIS || [],
    rightIris: FaceLandmarker.FACE_LANDMARKS_RIGHT_IRIS || [],
    faceOval: FaceLandmarker.FACE_LANDMARKS_FACE_OVAL || [],
    tesselation: FaceLandmarker.FACE_LANDMARKS_TESSELATION || [],
    contours: FaceLandmarker.FACE_LANDMARKS_CONTOURS || [],
  });

  const landmarkerOptions = {
    baseOptions: {
      modelAssetPath: options.modelAssetPath || EASY_FACE_MODEL_URL,
      delegate: options.delegate || "GPU",
    },
    runningMode,
    numFaces: options.numFaces ?? 1,
    outputFaceBlendshapes: options.outputFaceBlendshapes ?? true,
    outputFacialTransformationMatrixes: options.outputFacialTransformationMatrixes ?? true,
    ...(typeof options.minFaceDetectionConfidence === "number" && { minFaceDetectionConfidence: options.minFaceDetectionConfidence }),
    ...(typeof options.minFacePresenceConfidence === "number" && { minFacePresenceConfidence: options.minFacePresenceConfidence }),
    ...(typeof options.minTrackingConfidence === "number" && { minTrackingConfidence: options.minTrackingConfidence }),
  };

  faceLandmarker?.close?.();
  try {
    faceLandmarker = await FaceLandmarker.createFromOptions(vision, landmarkerOptions);
  } catch (err) {
    if (landmarkerOptions.baseOptions.delegate !== "GPU") throw err;
    landmarkerOptions.baseOptions.delegate = "CPU";
    faceLandmarker = await FaceLandmarker.createFromOptions(vision, landmarkerOptions);
  }
  if (sessionId !== _easyFaceSessionId) return;

  console.log("😀 FaceLandmarker model loaded! Try noseX, noseY, jawOpen, face, landmarks, or faces.");
  options.onReady?.(faceLandmarker);

  if (runningMode === "IMAGE") {
    _processFaceResults(faceLandmarker.detect(element));
    return faceLandmarker;
  }

  _easyFaceRunning = true;
  let lastVideoTime = -1;
  let lastTimestamp = -1;

  const detectLoop = () => {
    if (!_easyFaceRunning || sessionId !== _easyFaceSessionId) return;
    if (element?.readyState >= 2 && element.videoWidth > 0 && element.currentTime !== lastVideoTime) {
      lastVideoTime = element.currentTime;
      const now = performance.now();
      lastTimestamp = now > lastTimestamp ? now : lastTimestamp + 1;
      _processFaceResults(faceLandmarker.detectForVideo(element, lastTimestamp));
    }
    _easyFaceRafId = requestAnimationFrame(detectLoop);
  };

  detectLoop();
  return faceLandmarker;
}
