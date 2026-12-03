// Senja Grand Prix — main game loop and race state.
// One job: own the race — menu, countdown, laps, positions, finish — and
// drive the renderer, HUD and audio once per frame.

import { DRIVERS, TOTAL_LAPS, GATE_COUNT } from "./config.js";
import { buildTrackSamples, nearestSample, gateIndexForSample, sampleIndexForGate } from "./track.js";
import { createCar, placeOnTrack, stepCar } from "./physics.js";
import { createRival, stepRival } from "./rival.js";
import { createInput } from "./input.js";
import { createRenderer } from "./render.js";
import { drawHud, drawCountdown, drawMenu, drawResults } from "./hud.js";
import { createAudio } from "./audio.js";
import { applyShotPose } from "./shots.js";

const canvas = document.getElementById("game");
const renderer = createRenderer(canvas);
const input = createInput();
const audio = createAudio();
const track = buildTrackSamples();

const state = {
  track,
  cars: [],
  player: null,
  rivals: [],
  camera: { x: 0, y: 0, zoom: 0.6 },
  phase: "menu",
  countdownText: "3",
  countdownLeft: 3,
  raceTime: 0,
  lapStartTime: 0,
  bestLap: null,
  results: [],
  muted: false,
};

function resetRace() {
  state.cars = [];
  state.rivals = [];
  const n = track.samples.length;
  DRIVERS.forEach((driver, i) => {
    const car = createCar(driver, 0, 0, 0);
    const gridSample = (n - 26 - Math.floor(i / 2) * 26 + n) % n;
    placeOnTrack(car, track, gridSample, i % 2 === 0 ? -48 : 48);
    car.sampleIndex = gridSample;
    car.lap = 1;
    car.nextGate = 1;
    state.cars.push(car);
    if (i > 0) {
      const skill = [
        { lineOffset: -38, lookAhead: 30 },
        { lineOffset: 42, lookAhead: 34 },
        { lineOffset: 8, lookAhead: 28 },
      ][i - 1];
      state.rivals.push(createRival(car, skill));
    }
  });
  state.player = state.cars[0];
  state.raceTime = 0;
  state.lapStartTime = 0;
  state.bestLap = null;
  state.results = [];
  state.phase = "menu";
  state.countdownText = "3";
  state.countdownLeft = 3;
  const start = track.samples[0];
  state.camera.x = start.x;
  state.camera.y = start.y;
  state.camera.zoom = 0.52;
}

function racePosition() {
  const ranked = [...state.cars].sort((a, b) => raceProgress(b) - raceProgress(a));
  return ranked.indexOf(state.player) + 1;
}

function raceProgress(car) {
  const lapPart = (car.lap - 1) * track.length;
  const sample = track.samples[car.sampleIndex];
  return lapPart + sample.dist;
}

function updateLap(car, dt) {
  car.sampleIndex = nearestSample(track, car.x, car.y, car.sampleIndex);
  const gate = gateIndexForSample(track, car.sampleIndex, GATE_COUNT);
  if (gate === car.nextGate) {
    car.nextGate = (car.nextGate + 1) % GATE_COUNT;
    if (gate === 0) {
      // Crossed the start line: a lap is done.
      const lapTime = state.raceTime - state.lapStartTime;
      if (car.lap > 1 || lapTime > 5) {
        if (car === state.player && lapTime > 5) {
          if (state.bestLap === null || lapTime < state.bestLap) state.bestLap = lapTime;
          state.lapStartTime = state.raceTime;
        }
        car.lap += 1;
        if (car.lap > TOTAL_LAPS && !car.finished) {
          car.finished = true;
          car.finishTime = state.raceTime;
          if (car === state.player) finishRace();
        }
      }
    }
  }
}

function finishRace() {
  state.phase = "results";
  const ranked = [...state.cars].sort((a, b) => (a.finishTime ?? Infinity) - (b.finishTime ?? Infinity));
  state.results = ranked.map((car) => ({
    name: car === state.player ? `${car.driver.name} (YOU)` : car.driver.name,
    time: car.finishTime ?? state.raceTime + 8 + Math.random() * 6,
    isPlayer: car === state.player,
  }));
  audio.beep(880, 0.4);
}

function updateCamera(dt) {
  const target = state.player;
  const lookX = target.x + Math.cos(target.angle) * 120;
  const lookY = target.y + Math.sin(target.angle) * 120;
  const blend = 1 - Math.exp(-4 * dt);
  state.camera.x += (lookX - state.camera.x) * blend;
  state.camera.y += (lookY - state.camera.y) * blend;
  const targetZoom = state.phase === "menu" ? 0.52 : 0.62;
  state.camera.zoom += (targetZoom - state.camera.zoom) * blend;
}

function step(dt) {
  if (input.consume("mute")) {
    state.muted = audio.toggleMute();
  }
  if (input.consume("restart") && (state.phase === "racing" || state.phase === "results")) {
    resetRace();
    state.phase = "countdown";
    state.countdownLeft = 3;
    state.countdownText = "3";
  }
  if (state.phase === "menu") {
    if (input.consume("confirm")) {
      state.phase = "countdown";
      state.countdownLeft = 3;
      state.countdownText = "3";
      audio.start();
    }
    return;
  }
  if (state.phase === "countdown") {
    state.countdownLeft -= dt;
    const shown = Math.ceil(state.countdownLeft);
    const text = state.countdownLeft <= 0 ? "GO!" : String(shown);
    if (text !== state.countdownText) {
      state.countdownText = text;
      audio.beep(text === "GO!" ? 880 : 440, 0.15);
    }
    if (state.countdownLeft <= -0.6) {
      state.phase = "racing";
      state.raceTime = 0;
      state.lapStartTime = 0;
    }
    return;
  }
  if (state.phase === "results") return;

  // Racing.
  state.raceTime += dt;
  const player = state.player;
  stepCar(player, track, input.held, dt);
  updateLap(player, dt);
  const leaderProgress = Math.max(...state.cars.map(raceProgress));
  for (const rival of state.rivals) {
    stepRival(rival, track, state.raceTime, dt, raceProgress(player), leaderProgress);
    updateLap(rival.car, dt);
  }
  audio.setEngine(player.speed, player.boosting);
  updateCamera(dt);
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  step(dt);
  const ctx = renderer.render(state);
  if (state.phase === "menu") drawMenu(ctx, canvas);
  if (state.phase === "countdown") drawCountdown(ctx, canvas, state.countdownText);
  if (state.phase === "racing" || state.phase === "countdown") {
    drawHud(ctx, canvas, {
      ...state,
      position: racePosition(),
    });
  }
  if (state.phase === "results") {
    drawResults(ctx, canvas, {
      ...state,
      position: racePosition(),
    });
  }
  if (state.phase !== "shot") requestAnimationFrame(frame);
}
frame.last = 0;

function drawStaticFrame() {
  renderer.render(state);
  const ctx = canvas.getContext("2d");
  if (state.phase === "countdown") {
    drawCountdown(ctx, canvas, state.countdownText);
    drawHud(ctx, canvas, { ...state, position: racePosition() });
  } else if (state.phase === "results") {
    drawResults(ctx, canvas, { ...state, position: racePosition() });
  } else {
    drawHud(ctx, canvas, { ...state, position: racePosition() });
  }
}

function start() {
  resetRace();
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (shot) {
    // Screenshot mode: pose once, render one frame, never start the loop.
    state.phase = "shot";
    applyShotPose(state, Number(shot), renderer);
    drawStaticFrame();
    document.title = `Senja Grand Prix — shot ${shot}`;
    return;
  }
  canvas.addEventListener("click", () => {
    if (state.phase === "menu") {
      state.phase = "countdown";
      state.countdownLeft = 3;
      state.countdownText = "3";
      audio.start();
    }
  });
  requestAnimationFrame(frame);
}

start();
