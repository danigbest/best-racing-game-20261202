// Senja Grand Prix — canvas renderer.
// One job: paint the sunset beach circuit, the cars, the skid marks and the
// speed effects, all from code — no image assets anywhere.

import { PALETTE, WORLD_WIDTH, WORLD_HEIGHT, TRACK_WIDTH, CAR_LENGTH, CAR_WIDTH } from "./config.js";
import { boostPadCenter } from "./track.js";

function drawCheckeredLine(ctx, x, y, angle, width, squares) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const sq = width / squares;
  for (let i = 0; i < squares; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#111111" : "#ffffff";
    ctx.fillRect(-sq / 2, -width / 2 + i * sq, sq, sq);
    ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#111111";
    ctx.fillRect(sq / 2, -width / 2 + i * sq, sq, sq);
  }
  ctx.restore();
}

function drawPalm(ctx, x, y, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.strokeStyle = "#7a5230";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(6, -26, 2, -46);
  ctx.stroke();
  ctx.strokeStyle = "#2f7d33";
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55;
    ctx.beginPath();
    ctx.moveTo(2, -46);
    ctx.quadraticCurveTo(2 + Math.cos(a) * 22, -46 + Math.sin(a) * 22, 2 + Math.cos(a) * 38, -46 + Math.sin(a) * 38 + 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGrandstand(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  for (let row = 0; row < 4; row++) {
    ctx.fillStyle = row % 2 === 0 ? "#c94f43" : "#e8e2d2";
    ctx.fillRect(-150, -70 + row * 34, 300, 30);
  }
  ctx.fillStyle = "#5b4636";
  ctx.fillRect(-160, 66, 320, 12);
  // Tiny crowd dots.
  for (let i = 0; i < 48; i++) {
    const px = -140 + ((i * 53) % 280);
    const py = -64 + Math.floor(i / 12) * 34 + ((i * 29) % 18);
    ctx.fillStyle = ["#ffd23e", "#3d9bff", "#e5484d", "#ffffff"][i % 4];
    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  const skidMarks = [];
  const dust = [];

  function addSkid(car) {
    if (!car.skid) return;
    const rearX = car.x - Math.cos(car.angle) * (CAR_LENGTH / 2 - 4);
    const rearY = car.y - Math.sin(car.angle) * (CAR_LENGTH / 2 - 4);
    const px = -Math.sin(car.angle);
    const py = Math.cos(car.angle);
    for (const side of [-1, 1]) {
      skidMarks.push({
        x: rearX + px * side * (CAR_WIDTH / 2 - 3),
        y: rearY + py * side * (CAR_WIDTH / 2 - 3),
        angle: car.angle,
        life: 1,
      });
    }
    if (skidMarks.length > 420) skidMarks.splice(0, skidMarks.length - 420);
  }

  function addDust(car) {
    if (car.speed < 300 || Math.random() > 0.35) return;
    dust.push({
      x: car.x - Math.cos(car.angle) * CAR_LENGTH * 0.6 + (Math.random() - 0.5) * 20,
      y: car.y - Math.sin(car.angle) * CAR_LENGTH * 0.6 + (Math.random() - 0.5) * 20,
      life: 1,
      size: 4 + Math.random() * 7,
    });
    if (dust.length > 160) dust.splice(0, dust.length - 160);
  }

  function drawCar(car) {
    const d = car.driver;
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);
    // Shadow.
    ctx.fillStyle = "rgba(0,0,0,0.30)";
    ctx.beginPath();
    ctx.roundRect(-CAR_LENGTH / 2 + 3, -CAR_WIDTH / 2 + 4, CAR_LENGTH, CAR_WIDTH, 7);
    ctx.fill();
    // Wheels.
    ctx.fillStyle = "#141414";
    for (const [wx, wy] of [[-14, -13], [12, -13], [-14, 13], [12, 13]]) {
      ctx.fillRect(wx - 6, wy - 3, 12, 6);
    }
    // Body with a nose stripe so each car reads by silhouette.
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.roundRect(-CAR_LENGTH / 2, -CAR_WIDTH / 2, CAR_LENGTH, CAR_WIDTH, 8);
    ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.fillRect(-CAR_LENGTH / 2 + 4, -3, CAR_LENGTH - 8, 6);
    // Cockpit + windshield.
    ctx.fillStyle = "#101418";
    ctx.beginPath();
    ctx.roundRect(-6, -8, 16, 16, 5);
    ctx.fill();
    ctx.fillStyle = "#9fd8ef";
    ctx.fillRect(6, -7, 5, 14);
    // Number on the roof.
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(d.number, -1, 0.5);
    // Boost flame.
    if (car.boosting) {
      ctx.fillStyle = "#ff9d2e";
      ctx.beginPath();
      ctx.moveTo(-CAR_LENGTH / 2 - 4, -7);
      ctx.lineTo(-CAR_LENGTH / 2 - 20 - Math.random() * 8, 0);
      ctx.lineTo(-CAR_LENGTH / 2 - 4, 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTrack(ctx, track) {
    const { samples } = track;
    // Asphalt ribbon.
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = PALETTE.asphalt;
    ctx.lineWidth = TRACK_WIDTH;
    ctx.beginPath();
    ctx.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
    ctx.closePath();
    ctx.stroke();
    // Edge lines.
    ctx.strokeStyle = PALETTE.asphaltEdge;
    ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= samples.length; i++) {
        const s = samples[i % samples.length];
        const nx = -Math.sin(s.angle) * side * (TRACK_WIDTH / 2 - 8);
        const ny = Math.cos(s.angle) * side * (TRACK_WIDTH / 2 - 8);
        if (i === 0) ctx.moveTo(s.x + nx, s.y + ny);
        else ctx.lineTo(s.x + nx, s.y + ny);
      }
      ctx.stroke();
    }
    // Centre dashes.
    ctx.strokeStyle = PALETTE.lineYellow;
    ctx.lineWidth = 4;
    ctx.setLineDash([26, 34]);
    ctx.beginPath();
    ctx.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i < samples.length; i++) ctx.lineTo(samples[i].x, samples[i].y);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    // Red-white kerbs around the hairpin (samples near the left end).
    for (let i = 560; i < 640; i += 8) {
      const s = samples[i % samples.length];
      ctx.fillStyle = (Math.floor(i / 8) % 2 === 0) ? PALETTE.kerbRed : PALETTE.kerbWhite;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillRect(-6, -TRACK_WIDTH / 2 - 12, 12, 12);
      ctx.fillRect(-6, TRACK_WIDTH / 2, 12, 12);
      ctx.restore();
    }
    // Boost pad: chevrons on the main straight.
    const pad = boostPadCenter(track);
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.rotate(pad.angle);
    ctx.fillStyle = "rgba(255, 157, 46, 0.85)";
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(k * 34 - 10, -46);
      ctx.lineTo(k * 34 + 10, 0);
      ctx.lineTo(k * 34 - 10, 46);
      ctx.lineTo(k * 34 - 22, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Start / finish line at gate 0.
    const start = samples[0];
    drawCheckeredLine(ctx, start.x, start.y, start.angle + Math.PI / 2, TRACK_WIDTH, 10);
  }

  function drawScenery(ctx, track) {
    // Grandstand beside the start straight, palms along the beach.
    const start = track.samples[0];
    drawGrandstand(ctx, start.x - 60, start.y + 260, 0.08);
    const palms = [
      [2650, 300, 0.2], [2620, 620, -0.15], [2660, 950, 0.3], [2600, 1280, -0.2],
      [2580, 1600, 0.15], [240, 300, -0.25], [180, 700, 0.2], [220, 1150, -0.1],
      [900, 180, 0.3], [1500, 150, -0.2], [2100, 170, 0.15],
    ];
    for (const [x, y, lean] of palms) drawPalm(ctx, x, y, lean);
    // Sun low over the sea, drawn as part of the world so it shows in shots.
    ctx.save();
    ctx.fillStyle = "#ff9d45";
    ctx.beginPath();
    ctx.arc(2700, 240, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffc46b";
    ctx.beginPath();
    ctx.arc(2700, 240, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBackground(ctx) {
    // Sea on the east, sand beach, grass infield.
    ctx.fillStyle = PALETTE.sea;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.fillStyle = PALETTE.seaDeep;
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(2560, 60 + i * 130, 240, 8);
    }
    ctx.fillStyle = PALETTE.sand;
    ctx.fillRect(2480, 0, 90, WORLD_HEIGHT);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 0, 2480, WORLD_HEIGHT);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i++) {
      const gx = (i * 373) % 2480;
      const gy = (i * 911) % 1900;
      ctx.beginPath();
      ctx.arc(gx, gy, 26 + (i % 3) * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sunset glow band across the top of the sky-side edge.
    const glow = ctx.createLinearGradient(0, 0, 0, 260);
    glow.addColorStop(0, "rgba(255, 157, 69, 0.35)");
    glow.addColorStop(1, "rgba(255, 157, 69, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WORLD_WIDTH, 260);
  }

  function render(state) {
    const { track, cars, camera, raceTime } = state;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);
    drawBackground(ctx);
    drawScenery(ctx, track);
    drawTrack(ctx, track);
    // Skid marks fade as the race goes on.
    for (const mark of skidMarks) {
      ctx.save();
      ctx.translate(mark.x, mark.y);
      ctx.rotate(mark.angle);
      ctx.fillStyle = `rgba(20, 20, 20, ${0.5 * mark.life})`;
      ctx.fillRect(-9, -3, 18, 6);
      ctx.restore();
    }
    for (const car of cars) {
      addSkid(car);
      addDust(car);
    }
    for (const p of dust) {
      ctx.fillStyle = `rgba(232, 201, 143, ${0.45 * p.life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const car of cars) drawCar(car);
    ctx.restore();
    // Fade old marks and dust after the frame.
    for (const mark of skidMarks) mark.life -= 0.004;
    for (let i = skidMarks.length - 1; i >= 0; i--) {
      if (skidMarks[i].life <= 0) skidMarks.splice(i, 1);
    }
    for (const p of dust) p.life -= 0.03;
    for (let i = dust.length - 1; i >= 0; i--) {
      if (dust[i].life <= 0) dust.splice(i, 1);
    }
    return ctx;
  }

  return { render, drawCar, addSkidMarkForShot(mark) { skidMarks.push(mark); } };
}
