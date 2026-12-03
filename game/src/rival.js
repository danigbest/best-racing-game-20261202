// Senja Grand Prix — rival AI drivers.
// One job: drive each AI car around the racing line — brake early for the
// hairpin, carry speed on the straights, and keep the field close.

import { stepCar } from "./physics.js";
import { nearestSample, lateralOffset } from "./track.js";

function curvatureAhead(track, sampleIndex, lookSamples) {
  const n = track.samples.length;
  const a0 = track.samples[sampleIndex].angle;
  const a1 = track.samples[(sampleIndex + lookSamples) % n].angle;
  let diff = a1 - a0;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  return Math.abs(diff) / lookSamples;
}

export function createRival(car, skill) {
  return {
    car,
    // Each driver holds a slightly different line through the corners.
    lineOffset: skill.lineOffset,
    // How far ahead they look when picking their corner speed.
    lookAhead: skill.lookAhead,
    wobbleSeed: Math.random() * Math.PI * 2,
  };
}

export function stepRival(rival, track, raceTime, dt, playerProgress, leaderProgress) {
  const car = rival.car;
  car.sampleIndex = nearestSample(track, car.x, car.y, car.sampleIndex);
  const n = track.samples.length;

  // Target: a point ahead on the racing line, pulled toward this driver's
  // preferred offset so the three AI cars do not stack on one line.
  // Short lookahead: a long one cuts corners and runs the car wide.
  // When the car is already wide of the line, aim close in so it is pulled
  // straight back onto the asphalt instead of across the next bend.
  const offLine = Math.abs(lateralOffset(track, car.sampleIndex, car.x, car.y));
  const look = offLine > 70 ? 10 : Math.floor(16 + Math.min(36, car.speed * 0.045));
  const targetIndex = (car.sampleIndex + look) % n;
  const target = track.samples[targetIndex];
  const wobble = Math.sin(raceTime * 0.7 + rival.wobbleSeed) * 12;
  const lineOffset = offLine > 70 ? 0 : rival.lineOffset;
  const tx = target.x - Math.sin(target.angle) * (lineOffset + wobble);
  const ty = target.y + Math.cos(target.angle) * (lineOffset + wobble);

  // Corner speed: the sharper the bend ahead, the earlier they lift off.
  const bend = curvatureAhead(track, car.sampleIndex, 60);
  let cornerSpeed = 640 - bend * 7000;
  if (car.driver.style === "cornering") cornerSpeed += 45;
  if (car.driver.style === "straight-line") cornerSpeed -= 25;
  cornerSpeed = Math.max(210, Math.min(car.driver.topSpeed, cornerSpeed));

  // Rubber band: a rival far behind the player finds a little extra pace,
  // one far ahead eases off, so the race stays close for all three laps.
  const gap = playerProgress - car.progress;
  let targetSpeed = cornerSpeed;
  if (gap > 700) targetSpeed *= 1.07;
  if (gap < -900) targetSpeed *= 0.94;
  if (leaderProgress !== undefined && car.progress > leaderProgress + 500) {
    targetSpeed *= 0.97;
  }

  const desiredAngle = Math.atan2(ty - car.y, tx - car.x);
  let angleDiff = desiredAngle - car.angle;
  while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
  while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;

  const forwardSpeed = car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
  const controls = {
    up: forwardSpeed < targetSpeed,
    down: false,
    left: angleDiff < -0.06,
    right: angleDiff > 0.06,
    brake: forwardSpeed > targetSpeed + 90,
  };
  // A rival pointed badly wrong at a corner brakes instead of spinning.
  if (Math.abs(angleDiff) > 0.9 && forwardSpeed > 200) {
    controls.up = false;
    controls.brake = true;
  }
  stepCar(car, track, controls, dt);

  // Keep the AI honest on the racing line: if it drifts wide off the track,
  // steer it back toward the centreline instead of cutting the grass.
  const off = Math.abs(lateralOffset(track, car.sampleIndex, car.x, car.y));
  if (off > 90) {
    const s = track.samples[car.sampleIndex];
    const backX = s.x - car.x;
    const backY = s.y - car.y;
    const pull = Math.atan2(backY, backX) - car.angle;
    if (Math.abs(pull) > 0.3) car.angle += Math.sign(pull) * 1.4 * dt;
  }
}
