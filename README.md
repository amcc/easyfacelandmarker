# 🚀 MediaPipe easyFaceLandmarker

- [Use this code in the p5js editor](https://editor.p5js.org/amcc/sketches/ly90n2wk3)
- [See the demo](https://lab.amcc.io/easyfacelandmarker)

easyFaceLandmarker allows you to easily use [MediaPipe FaceLandmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) without worrying about the more advanced coding techniques and complexity. You can just have fun - then learn that stuff later. It can be used in 2 ways:

1. For the beginner you can use this just like detecting the mouse. In p5js you can use the mouse to control things by using the p5js system variables: `mouseX` and `mouseY`. With easyFaceLandmarker you use the same style for key parts of the face like `noseX` and `noseY`, and simple numbers from `0` to `1` for facial expressions like `jawOpen`, `mouthSmileLeft` or `eyeBlinkLeft`. No loops or `if` statements needed! See the full list of options below.
2. You can access all the face parts, expressions and landmarks using object notation. This might be seen as a bit more advanced - but its what you might want to eventually learn anyway. So to get the nose position this way use `face.nose.x` and `face.nose.y`, or `face.categories.jawOpen` for an expression.

This code does a few things to stop errors if there is no face detected: All variables, all 478 landmarks and all 52 expression categories have been created already with pre-filled values. If you want to see how this is done open the `easyFaceLandmarker.js` file.

How to use this sketch:

1. The simple way:

```js
circle(noseX, noseY, 40);
circle(mouthX, mouthY, jawOpen * 120);
```

2. The standard more feature rich way:

```js
circle(face.nose.x, face.nose.y, 40);
circle(face.mouth.x, face.mouth.y, face.categories.jawOpen * 120);
```

## Documentation

### Starting FaceLandmarker

Call `startFaceLandmarker()` in `setup()`:

```js
video = createCapture(VIDEO, { flipped: true });
video.size(width, height);
video.hide();

startFaceLandmarker(video, { flipped: true });
```

You can also call `startFaceLandmarker()` with no video (it will turn on the webcam for you), pass in a `p5.Image`, or pass options if you want to customise things later:

```js
startFaceLandmarker(video, {
  flipped: true, // mirror X coordinates to match a flipped webcam
  numFaces: 2, // track more than one face (default is 1)
  onReady: () => console.log("Ready!"), // optional callback when loaded
  onResults: (faces) => {}, // optional callback on each frame (or pass as 3rd argument)
});
```

### Full list of `X` and `Y` simple variables you can use:

```
noseX
noseY
noseBridgeX
noseBridgeY
foreheadX
foreheadY
chinX
chinY
leftEyeX
leftEyeY
rightEyeX
rightEyeY
leftIrisX
leftIrisY
rightIrisX
rightIrisY
leftEyebrowX
leftEyebrowY
rightEyebrowX
rightEyebrowY
mouthX
mouthY
upperLipX
upperLipY
lowerLipX
lowerLipY
mouthLeftX
mouthLeftY
mouthRightX
mouthRightY
leftCheekX
leftCheekY
rightCheekX
rightCheekY
leftEarX
leftEarY
rightEarX
rightEarY
```

### Full list of simple expression (category) variables you can use:

MediaPipe FaceLandmarker can detect 52 facial expressions (called blendshapes or categories). Each one gives you a number between `0` (relaxed) and `1` (full expression). You can use them directly as simple variables - no loops or `if` statements needed!

**Eyes & Gaze**

```
eyeBlinkLeft
eyeBlinkRight
eyeWideLeft
eyeWideRight
eyeSquintLeft
eyeSquintRight
eyeLookUpLeft
eyeLookUpRight
eyeLookDownLeft
eyeLookDownRight
eyeLookInLeft
eyeLookInRight
eyeLookOutLeft
eyeLookOutRight
```

**Eyebrows**

```
browInnerUp
browDownLeft
browDownRight
browOuterUpLeft
browOuterUpRight
```

**Mouth & Jaw**

```
jawOpen
jawForward
jawLeft
jawRight
mouthSmileLeft
mouthSmileRight
mouthFrownLeft
mouthFrownRight
mouthPucker
mouthFunnel
mouthClose
mouthLeft
mouthRight
mouthDimpleLeft
mouthDimpleRight
mouthPressLeft
mouthPressRight
mouthStretchLeft
mouthStretchRight
mouthLowerDownLeft
mouthLowerDownRight
mouthUpperUpLeft
mouthUpperUpRight
mouthRollLower
mouthRollUpper
mouthShrugLower
mouthShrugUpper
```

**Cheeks & Nose**

```
cheekPuff
cheekSquintLeft
cheekSquintRight
noseSneerLeft
noseSneerRight
```

_(MediaPipe's 52nd category, `_neutral`, is available on `face.categories._neutral` and inside `blendshapes`.)_

### Here are the variables you can use with the `face` object. Each part has an `x`, `y` and `z` value. For instance `face.nose.x` will give you a pixel value of the x position of the nose, and `face.nose.z` gives you its depth.

```
chin
forehead
leftCheek
leftEar
leftEye
leftEyebrow
leftIris
lowerLip
mouth
mouthLeft
mouthRight
nose
noseBridge
rightCheek
rightEar
rightEye
rightEyebrow
rightIris
upperLip
```

In addition the `face` object has:

- `face.detected` (also available as `faceDetected`) - `true` if a face can be seen on the camera, `false` if not.
- `face.box` - an object with `height`, `width`, `xMax`, `xMin`, `yMax` and `yMin` values.
- `face.categories` (also available as `categories`) - an object with all 52 expression scores by name, for instance `face.categories.jawOpen`.
- `face.landmarks` (also available as `landmarks`) - an array of all 478 face points with `x`, `y` and `z` values.
- `face.blendshapes` (also available as `blendshapes`) - an array of all 52 expression objects (`categoryName`, `score`, `index`).
- `face.matrix` - MediaPipe's 4x4 facial transformation matrix if you want to explore 3D head pose later.

Example of using `face.detected` to only draw a box if a face can be seen on the camera:

```js
if (face.detected) {
  noFill();
  rect(face.box.xMin, face.box.yMin, face.box.width, face.box.height);
}
```

Other objects:

```
landmarks
categories
blendshapes
faceConnections
```

`landmarks` is an array of all 478 points on the face. It is pre-filled with off-screen values so you can either grab a single point without an `if` statement (`circle(landmarks[10].x, landmarks[10].y, 20)`) or loop over all of them.

`faceConnections` holds MediaPipe's built-in point connections for drawing outlines and meshes: `lips`, `leftEye`, `rightEye`, `leftEyebrow`, `rightEyebrow`, `leftIris`, `rightIris`, `faceOval`, `tesselation` and `contours`.

## Can i use this like the original MediaPipe FaceLandmarker?

Yes! To access all detected faces (for instance with `startFaceLandmarker(video, { flipped: true, numFaces: 2 })`) use the `faces` array. To access the raw unmodified MediaPipe output use `faceResults` (which has `faceLandmarks`, `faceBlendshapes` and `facialTransformationMatrixes`), or `faceLandmarker` for the model itself. [See the original MediaPipe FaceLandmarker documentation in order to understand this](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js)

## What else can you do with keypoints, mesh and 3D?

Once you're comfortable with loops, having all 478 3D points (`landmarks`) and `faceConnections` lets you try out lots of fun things.

### Draw dots across the whole face

```js
for (let pt of landmarks) {
  circle(pt.x, pt.y, 2);
}
```

### Draw the full wireframe face mesh (`tesselation`)

Each item in `faceConnections.tesselation` gives you a `start` and `end` index so you can draw a line between them:

```js
stroke(0, 255, 180, 120);
for (let edge of faceConnections.tesselation) {
  let a = landmarks[edge.start];
  let b = landmarks[edge.end];
  line(a.x, a.y, b.x, b.y);
}
```

### Outline a single feature (lips, eyes, eyebrows or face outline)

Swap `lips` for `leftEye`, `rightEye`, `leftEyebrow`, `rightEyebrow`, `leftIris`, `rightIris`, `faceOval` or `contours`:

```js
stroke(255, 0, 100);
strokeWeight(3);
for (let edge of faceConnections.lips) {
  let a = landmarks[edge.start];
  let b = landmarks[edge.end];
  line(a.x, a.y, b.x, b.y);
}
```

### Measure face size and head tilt

Using two points lets drawings like glasses or hats grow as you lean closer and tilt when you tilt your head:

```js
// distance between outer eye corners
let eyeDist = dist(
  landmarks[33].x,
  landmarks[33].y,
  landmarks[263].x,
  landmarks[263].y,
);

// head tilt angle
let tilt = atan2(leftEyeY - rightEyeY, leftEyeX - rightEyeX);
```

### Fake 3D depth in a normal 2D canvas

Every point has a `z` depth value - in MediaPipe, negative `z` is closer to the camera (your nose) and positive `z` is further away (the sides of your face). You can map `pt.z` to dot size and colour for an instant 3D effect:

```js
let video;

function setup() {
  createCanvas(640, 480);
  video = createCapture(VIDEO, { flipped: true });
  video.size(width, height);
  video.hide();
  startFaceLandmarker(video, { flipped: true });
}

function draw() {
  background(15);
  noStroke();

  for (let pt of landmarks) {
    // nose (negative z) = bigger & brighter; sides of face (positive z) = smaller & dimmer
    let size = map(pt.z, -60, 60, 7, 1, true);
    let brightness = map(pt.z, -60, 60, 255, 40, true);
    fill(0, brightness, brightness);
    circle(pt.x, pt.y, size);
  }
}
```

### Real 3D face mesh in `WEBGL`

In p5js `WEBGL`, `(0, 0, 0)` is in the centre of the canvas and positive `z` comes toward you - so we subtract `width / 2` and `height / 2` and flip `-pt.z` so your nose pokes out instead of caving in. Drag with the mouse to spin your 3D face around!

```js
let video;

function setup() {
  createCanvas(640, 480, WEBGL);
  video = createCapture(VIDEO, { flipped: true });
  video.size(width, height);
  video.hide();
  startFaceLandmarker(video, { flipped: true });
}

function draw() {
  background(15);
  orbitControl(); // drag with the mouse to spin your 3D face

  if (!face.detected) return;

  stroke(0, 255, 180);
  strokeWeight(1);
  noFill();

  beginShape(LINES);
  for (let edge of faceConnections.tesselation) {
    let a = landmarks[edge.start];
    let b = landmarks[edge.end];
    vertex(a.x - width / 2, a.y - height / 2, -a.z);
    vertex(b.x - width / 2, b.y - height / 2, -b.z);
  }
  endShape();
}
```

### Multiple faces

Pass `{ numFaces: 2 }` (or more) to `startFaceLandmarker()`, then loop over `faces`:

```js
for (let personFace of faces) {
  for (let edge of faceConnections.faceOval) {
    let a = personFace.landmarks[edge.start];
    let b = personFace.landmarks[edge.end];
    line(a.x, a.y, b.x, b.y);
  }
}
```

## 🚀 Why did you make this and how does it work?

EasyFaceLandmarker was made because playing with face and expression detection is fun, its a lovely way to see how easily we can connect to code and be creative with it. But using MediaPipe FaceLandmarker is hard - to get it working and understand what is happening there is a high bar to just getting started.

Using FaceLandmarker or any machine learning detection code normally requires knowledge of ES modules, async loading, arrays, objects, conditionals and loops. Without understanding these it is hard to get started and it is very easy to run into errors when no face is detected.

What if we could access the nose, eyes or how wide our mouth is open, just like we access the mouse position? In p5js a lot of the complexity of many interactions is abstracted away, for instance `mouseX` gives us the mouse x position without setting up listeners, or worrying about why it works. EasyFaceLandmarker aims to do just that.

_🥐 Why are there both simple variables and the face object?_

Use variables like `noseX`, `noseY` and `jawOpen` for a quick start - almost no coding knowledge needed, or `face.nose.x`, `face.categories.jawOpen` and `landmarks` when you want to keep everything together and start to understand how machine learning models like FaceLandmarker really work.

_🍖 Why do we only track one face by default?_

Only tracking one face by default means we can really simplify the code - but you can pass `{ numFaces: 2 }` and use the `faces` variable whenever you want multi-face tracking. When you're getting started with this kind of code do you really care about doing that - and once you understand about loops and conditionals you can use `faces`, `faceResults` or the original [MediaPipe FaceLandmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js)!

_🍦 Why is the canvas in the centre of the screen?_

We wanted to add a tiny bit of styling - it looks horrible when the canvas is stuck in the top corner, so a tiny bit of CSS has been added - check out the `style.css` file where there's a comment about this.
