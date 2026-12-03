// Senja Grand Prix — track geometry.
// One job: turn the control points into a sampled centreline, answer
// "where on the track is this point", and own the lap gates + boost pad.

import {
  CONTROL_POINTS, SAMPLES_PER_SEGMENT, TRACK_WIDTH,
  BOOST_START_SAMPLE, BOOST_END_SAMPLE,
} from "./config.js";

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrackSamples() {
  const points = [];
  const n = CONTROL_POINTS.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      points.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
    }
  }
  // Cumulative distance along the loop, plus a tangent per sample.
  let total = 0;
  const samples = points.map((p, i) => {
    const next = points[(i + 1) % points.length];
    const dx = next[0] - p[0];
    const dy = next[1] - p[1];
    const seg = Math.hypot(dx, dy);
    const sample = { x: p[0], y: p[1], angle: Math.atan2(dy, dx), dist: total, seg };
    total += seg;
    return sample;
  });
  return { samples, length: total };
}

export function nearestSample(track, x, y, hintIndex) {
  const { samples } = track;
  let best = hintIndex ?? 0;
  let bestD = Infinity;
  // Local search around the hint keeps this cheap; fall back to a full scan
  // when the hint is stale (teleports, shot poses).
  const search = (from, to) => {
    for (let k = from; k < to; k++) {
      const i = ((k % samples.length) + samples.length) % samples.length;
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) { bestD = d; best = i; }
    }
  };
  if (hintIndex === undefined || hintIndex === null) {
    search(0, samples.length);
  } else {
    search(hintIndex - 40, hintIndex + 40);
    if (bestD > TRACK_WIDTH * TRACK_WIDTH * 4) search(0, samples.length);
  }
  return best;
}

export function lateralOffset(track, sampleIndex, x, y) {
  const s = track.samples[sampleIndex];
  const dx = x - s.x;
  const dy = y - s.y;
  // Signed distance from the centreline: positive = left of travel direction.
  return -dx * Math.sin(s.angle) + dy * Math.cos(s.angle);
}

export function isOnTrack(track, sampleIndex, x, y) {
  return Math.abs(lateralOffset(track, sampleIndex, x, y)) <= TRACK_WIDTH / 2;
}

export function isOnBoostPad(track, sampleIndex) {
  return sampleIndex >= BOOST_START_SAMPLE && sampleIndex <= BOOST_END_SAMPLE;
}

export function boostPadCenter(track) {
  const mid = track.samples[Math.floor((BOOST_START_SAMPLE + BOOST_END_SAMPLE) / 2)];
  return { x: mid.x, y: mid.y, angle: mid.angle };
}

// Gates split the loop into equal checkpoint slices. Gate 0 is the start line.
export function gateIndexForSample(track, sampleIndex, gateCount) {
  return Math.floor((sampleIndex / track.samples.length) * gateCount) % gateCount;
}

export function sampleIndexForGate(track, gate, gateCount) {
  return Math.floor((gate / gateCount) * track.samples.length);
}
