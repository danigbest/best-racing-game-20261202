// Senja Grand Prix — track and race configuration.
// One job: every tunable number for the sunset beach circuit lives here.

export const WORLD_WIDTH = 2800;
export const WORLD_HEIGHT = 1900;
export const TRACK_WIDTH = 230;
export const TOTAL_LAPS = 3;
export const GATE_COUNT = 30;
export const PIXELS_PER_KMH = 2.6;

// Closed loop of control points for the centreline. The loop runs clockwise:
// a long bottom straight with an S-curve past the start line, a climb up the
// right side, a fast top straight, then a tight hairpin U-turn at the far
// left end before the run back down to the start.
export const CONTROL_POINTS = [
  [500, 1480], [950, 1540], [1350, 1470], [1750, 1380], [2150, 1240],
  [2450, 1000], [2500, 700], [2300, 430], [1950, 300], [1500, 290],
  [1100, 330], [750, 420], [480, 600], [360, 850], [380, 1120], [430, 1330],
];

export const SAMPLES_PER_SEGMENT = 42;

// Boost pad on the main straight, just after the start line (sample range).
export const BOOST_START_SAMPLE = 14;
export const BOOST_END_SAMPLE = 46;

// The four drivers. The player is always index 0.
export const DRIVERS = [
  { name: "DENI", color: "#ffcf3d", dark: "#c79a12", number: "7", topSpeed: 660, accel: 430, grip: 0.92, style: "balanced" },
  { name: "SARI", color: "#e5484d", dark: "#a82e33", number: "12", topSpeed: 690, accel: 400, grip: 0.86, style: "straight-line" },
  { name: "BIMO", color: "#3d9bff", dark: "#2266b8", number: "23", topSpeed: 640, accel: 460, grip: 0.97, style: "cornering" },
  { name: "RARA", color: "#37c978", dark: "#1f8f52", number: "31", topSpeed: 655, accel: 435, grip: 0.90, style: "balanced" },
];

export const CAR_LENGTH = 46;
export const CAR_WIDTH = 24;

export const PALETTE = {
  sea: "#1d6f9e",
  seaDeep: "#155a82",
  sand: "#e8c98f",
  sandDark: "#d9b678",
  grass: "#2e6b34",
  grassDark: "#275c2d",
  asphalt: "#3a3d44",
  asphaltEdge: "#f2f2e8",
  kerbRed: "#d43d2f",
  kerbWhite: "#f5f2e6",
  lineYellow: "#f7c948",
  hudPanel: "rgba(12, 16, 28, 0.72)",
  hudText: "#ffffff",
  hudAccent: "#ffcf3d",
};
