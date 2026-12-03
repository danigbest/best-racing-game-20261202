// Senja Grand Prix — deterministic screenshot poses.
// One job: force the race into four fixed, repeatable moments so the
// screenshots can be retaken byte-identical and always show the game at
// its best: the grid, the hairpin drift, the boost straight, the finish.

import { placeOnTrack } from "./physics.js";
import { TOTAL_LAPS } from "./config.js";

const HAIRPIN_SAMPLE = 575;

function seedSkidTrail(renderer, car, count) {
  // Lay a trail of fading marks behind the car, as if it just drifted in.
  for (let k = count; k > 0; k--) {
    const back = k * 14;
    const x = car.x - Math.cos(car.angle) * back - Math.sin(car.angle) * 8;
    const y = car.y - Math.sin(car.angle) * back + Math.cos(car.angle) * 8;
    renderer.addSkidMarkForShot({ x, y, angle: car.angle + 0.12, life: 1 - k / (count + 4) });
    renderer.addSkidMarkForShot({ x: x - Math.sin(car.angle) * -16, y: y + Math.cos(car.angle) * -16, angle: car.angle + 0.12, life: 1 - k / (count + 4) });
  }
}

function setSpeedAlong(car, speed) {
  car.vx = Math.cos(car.angle) * speed;
  car.vy = Math.sin(car.angle) * speed;
  car.speed = speed;
}

export function applyShotPose(state, shotNumber, renderer) {
  const { track, cars, player, camera } = state;
  const n = track.samples.length;

  if (shotNumber === 1) {
    // Cover: the starting grid on the main straight, grandstand behind.
    // The player starts at the back of the grid (4th) — the honest spot.
    const grid = [
      { sample: n - 58, lateral: 48 },
      { sample: n - 26, lateral: -48 },
      { sample: n - 40, lateral: -48 },
      { sample: n - 26, lateral: 48 },
    ];
    cars.forEach((car, i) => {
      placeOnTrack(car, track, (grid[i].sample + n) % n, grid[i].lateral);
      car.lap = 1;
      car.nextGate = 1;
      car.sampleIndex = (grid[i].sample + n) % n;
    });
    state.phase = "countdown";
    state.countdownText = "3";
    state.raceTime = 0;
    state.lapStartTime = 0;
    state.bestLap = null;
    camera.x = track.samples[0].x;
    camera.y = track.samples[0].y + 40;
    camera.zoom = 0.52;
    return;
  }

  if (shotNumber === 2) {
    // Mid-race: the player drifting through the hairpin, lap 2 of 3.
    const order = [HAIRPIN_SAMPLE, HAIRPIN_SAMPLE - 55, HAIRPIN_SAMPLE - 110, HAIRPIN_SAMPLE + 40];
    const laterals = [30, -55, 55, -30];
    cars.forEach((car, i) => {
      const idx = (order[i] + n) % n;
      placeOnTrack(car, track, idx, laterals[i]);
      car.lap = 2;
      car.nextGate = 12;
      car.sampleIndex = idx;
      // Aim the player across the corner so the drift reads in one frame.
      if (i === 0) {
        car.angle = track.samples[idx].angle + 0.55;
        setSpeedAlong(car, 380);
        seedSkidTrail(renderer, car, 16);
      } else {
        setSpeedAlong(car, 300 + i * 25);
      }
    });
    state.phase = "racing";
    state.raceTime = 58.4;
    state.lapStartTime = 12.6;
    state.bestLap = 45.8;
    camera.x = player.x;
    camera.y = player.y;
    camera.zoom = 0.68;
    return;
  }

  if (shotNumber === 3) {
    // The boost straight: player flat out on the orange pad, rivals ahead.
    const order = [44, 78, 62, 20];
    const laterals = [0, -50, 45, -20];
    cars.forEach((car, i) => {
      const idx = order[i];
      placeOnTrack(car, track, idx, laterals[i]);
      car.lap = 2;
      car.nextGate = 4;
      car.sampleIndex = idx;
      if (i === 0) {
        car.boosting = true;
        setSpeedAlong(car, 780);
      } else {
        setSpeedAlong(car, 640);
      }
    });
    state.phase = "racing";
    state.raceTime = 96.2;
    state.lapStartTime = 50.1;
    state.bestLap = 45.8;
    camera.x = player.x + 160;
    camera.y = player.y;
    camera.zoom = 0.62;
    return;
  }

  // Shot 4: the finish — player takes the chequered flag, results on screen.
  const order = [8, n - 30, n - 64, n - 96];
  const laterals = [10, -45, 50, -10];
  cars.forEach((car, i) => {
    const idx = (order[i] + n) % n;
    placeOnTrack(car, track, idx, laterals[i]);
    // The player has finished all three laps (lap 4); the rivals are still
    // on lap 3, just short of the line — so the player ranks 1st.
    car.lap = i === 0 ? TOTAL_LAPS + 1 : TOTAL_LAPS;
    car.nextGate = 1;
    car.sampleIndex = idx;
    setSpeedAlong(car, i === 0 ? 520 : 480 - i * 20);
    car.finished = i === 0;
    car.finishTime = i === 0 ? 142.35 : null;
  });
  state.phase = "results";
  state.raceTime = 142.35;
  state.lapStartTime = 97.1;
  state.bestLap = 45.2;
  state.results = [
    { name: "DENI (YOU)", time: 142.35, isPlayer: true },
    { name: "SARI", time: 143.91, isPlayer: false },
    { name: "BIMO", time: 145.02, isPlayer: false },
    { name: "RARA", time: 147.44, isPlayer: false },
  ];
  camera.x = track.samples[0].x;
  camera.y = track.samples[0].y;
  camera.zoom = 0.55;
}
