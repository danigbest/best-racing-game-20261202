// Senja Grand Prix — car physics.
// One job: move one car a step forward — throttle, brake, steering, grip,
// drift, grass slowdown and the boost pad — and report how hard it slides.

import { CAR_LENGTH, CAR_WIDTH } from "./config.js";
import { isOnTrack, isOnBoostPad } from "./track.js";

export function createCar(driver, x, y, angle) {
  return {
    driver,
    x, y,
    angle,
    vx: 0, vy: 0,
    speed: 0,
    drift: 0,
    offTrack: false,
    boosting: false,
    sampleIndex: 0,
    progress: 0,
    lap: 1,
    nextGate: 1,
    finished: false,
    finishTime: null,
    skid: 0,
  };
}

export function placeOnTrack(car, track, sampleIndex, lateral) {
  const s = track.samples[sampleIndex];
  const nx = -Math.sin(s.angle);
  const ny = Math.cos(s.angle);
  car.x = s.x + nx * lateral;
  car.y = s.y + ny * lateral;
  car.angle = s.angle;
  car.vx = 0;
  car.vy = 0;
  car.speed = 0;
  car.sampleIndex = sampleIndex;
}

export function stepCar(car, track, controls, dt) {
  const d = car.driver;
  const forwardX = Math.cos(car.angle);
  const forwardY = Math.sin(car.angle);
  const forwardSpeed = car.vx * forwardX + car.vy * forwardY;
  const lateralSpeed = -car.vx * forwardY + car.vy * forwardX;

  car.offTrack = !isOnTrack(track, car.sampleIndex, car.x, car.y);
  car.boosting = isOnBoostPad(track, car.sampleIndex) && forwardSpeed > 60;

  let topSpeed = d.topSpeed;
  if (car.offTrack) topSpeed = Math.min(topSpeed, 250);
  if (car.boosting) topSpeed += 190;

  let accel = 0;
  if (controls.up) accel += d.accel + (car.boosting ? 320 : 0);
  if (controls.down) accel -= d.accel * 0.55;
  if (controls.brake) accel -= 720;
  if (!controls.up && !controls.down) accel -= forwardSpeed * 0.25;

  // Rolling drag grows with speed so top speed is a soft cap, not a wall.
  accel -= forwardSpeed * 0.22;
  if (car.offTrack) accel -= forwardSpeed * 0.9;

  let newForward = forwardSpeed + accel * dt;
  if (newForward > topSpeed) newForward = topSpeed;
  if (newForward < -190) newForward = -190;

  // Steering bites harder the faster you go, then washes out at the top end.
  const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 320);
  const steerInput = (controls.left ? -1 : 0) + (controls.right ? 1 : 0);
  const turnRate = steerInput * 2.7 * speedFactor * (forwardSpeed < 0 ? -1 : 1);
  car.angle += turnRate * dt;

  // Grip pulls the velocity vector back toward the heading; what is left
  // over is drift, and hard drift leaves skid marks.
  const grip = car.offTrack ? 3.0 : 7.5 * d.grip;
  const newLateral = lateralSpeed * Math.exp(-grip * dt);
  const nx = Math.cos(car.angle);
  const ny = Math.sin(car.angle);
  car.vx = nx * newForward - ny * newLateral;
  car.vy = ny * newForward + nx * newLateral;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);
  car.drift = Math.abs(newLateral) / Math.max(60, car.speed);
  car.skid = car.drift > 0.32 && car.speed > 260 ? 1 : 0;
}

export function carCorners(car) {
  const c = Math.cos(car.angle);
  const s = Math.sin(car.angle);
  const hl = CAR_LENGTH / 2;
  const hw = CAR_WIDTH / 2;
  return [
    [car.x + c * hl - s * hw, car.y + s * hl + c * hw],
    [car.x + c * hl + s * hw, car.y + s * hl - c * hw],
    [car.x - c * hl + s * hw, car.y - s * hl - c * hw],
    [car.x - c * hl - s * hw, car.y - s * hl + c * hw],
  ];
}
