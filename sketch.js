// See README.md for all the landmarks, categories, and advanced options you can use.

// make a variable for the webcam video
let video;

function setup() {
  createCanvas(640, 480);

  // turn on and use the webcam
  video = createCapture(VIDEO, { flipped: true });
  video.size(width, height);
  video.hide();

  // start FaceLandmarker and give it the webcam video as input
  startFaceLandmarker(video, { flipped: true });
}

function draw() {
  background(220);

  // optionally display the video
  image(video, 0, 0);

  noStroke();

  // draw the eyes using simple X and Y landmark variables
  fill(0, 255, 255);
  circle(rightEyeX, rightEyeY, 40);
  circle(leftEyeX, leftEyeY, 40);

  // draw a circle at the mouth that grows as you open your jaw (0 to 1)
  fill(255, 255, 0);
  circle(mouthX, mouthY, jawOpen * 120);
}
