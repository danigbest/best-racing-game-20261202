// Senja Grand Prix — heads-up display.
// One job: draw lap, position, speed, timers and the minimap on top of the
// race, kept at the screen edges so the road stays visible.

import { PALETTE, TOTAL_LAPS } from "./config.js";

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !isFinite(seconds)) return "--:--.--";
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, "0")}`;
}

function positionLabel(position) {
  return position === 1 ? "1st" : position === 2 ? "2nd" : position === 3 ? "3rd" : `${position}th`;
}

export function drawHud(ctx, canvas, state) {
  const { player, position, raceTime, lapStartTime, bestLap, muted } = state;
  const speedKmh = Math.round(Math.abs(player.speed) * 0.36);

  // Lap counter, top left — big and readable at a glance.
  panel(ctx, 16, 14, 196, 64);
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.font = "bold 30px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 30, 40);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = "15px sans-serif";
  ctx.fillText(`Race ${formatTime(raceTime)}`, 30, 64);

  // Race position, top centre.
  panel(ctx, canvas.width / 2 - 70, 14, 140, 64);
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.font = "bold 32px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(positionLabel(position), canvas.width / 2, 42);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = "13px sans-serif";
  ctx.fillText("POSITION", canvas.width / 2, 64);

  // Speed readout, bottom right — the biggest number on screen.
  panel(ctx, canvas.width - 216, canvas.height - 96, 200, 82);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(String(speedKmh), canvas.width - 76, canvas.height - 58);
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.font = "bold 16px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("km/h", canvas.width - 68, canvas.height - 58);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(player.boosting ? "BOOST!" : player.offTrack ? "OFF TRACK — SLOW" : "SENJA GRAND PRIX", canvas.width - 116, canvas.height - 26);

  // Lap timer + best lap, stacked above the minimap so nothing overlaps.
  panel(ctx, 16, canvas.height - 202, 210, 56);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = "14px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Lap time  ${formatTime(raceTime - lapStartTime)}`, 28, canvas.height - 180);
  ctx.fillText(`Best lap  ${formatTime(bestLap)}`, 28, canvas.height - 158);

  // Minimap, bottom left corner.
  const mapW = 210;
  const mapH = 118;
  const mapX = 16;
  const mapY = canvas.height - mapH - 14;
  panel(ctx, mapX - 6, mapY - 6, mapW + 12, mapH + 12);
  drawMinimap(ctx, state, mapX, mapY, mapW, mapH);

  // Mute state, tiny, top right.
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(muted ? "MUTED (M)" : "SOUND ON (M)", canvas.width - 16, 96);
}

function drawMinimap(ctx, state, x, y, w, h) {
  const { track, cars } = state;
  const scaleX = w / 2800;
  const scaleY = h / 1900;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  track.samples.forEach((s, i) => {
    const px = s.x * scaleX;
    const py = s.y * scaleY;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  for (const car of cars) {
    ctx.fillStyle = car.driver.color;
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(car.x * scaleX, car.y * scaleY, car === state.player ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCountdown(ctx, canvas, countText) {
  ctx.fillStyle = "rgba(8, 10, 20, 0.45)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = countText === "GO!" ? "#37c978" : PALETTE.hudAccent;
  ctx.font = "bold 120px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(countText, canvas.width / 2, canvas.height / 2 - 20);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("SENJA GRAND PRIX — 3 LAPS", canvas.width / 2, canvas.height / 2 + 70);
  ctx.font = "17px sans-serif";
  ctx.fillText("Arrows / WASD to drive — brake early for the hairpin!", canvas.width / 2, canvas.height / 2 + 104);
}

export function drawMenu(ctx, canvas) {
  ctx.fillStyle = "rgba(10, 14, 26, 0.55)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.font = "bold 64px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SENJA GRAND PRIX", canvas.width / 2, canvas.height / 2 - 90);
  ctx.fillStyle = "#ffffff";
  ctx.font = "22px sans-serif";
  ctx.fillText("Sunset beach circuit — 3 laps against 3 rivals", canvas.width / 2, canvas.height / 2 - 36);
  ctx.font = "18px sans-serif";
  ctx.fillText("Drive: Arrow keys or WASD  •  Brake: Space  •  Mute: M  •  Restart: R", canvas.width / 2, canvas.height / 2 + 8);
  ctx.fillStyle = "#37c978";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("Press ENTER or click to start", canvas.width / 2, canvas.height / 2 + 64);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = "15px sans-serif";
  ctx.fillText("Hit the orange boost pad on the main straight — mind the grass, it slows you down.", canvas.width / 2, canvas.height / 2 + 102);
}

export function drawResults(ctx, canvas, state) {
  const { player, position, raceTime, bestLap, results } = state;
  ctx.fillStyle = "rgba(8, 10, 20, 0.72)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  panel(ctx, canvas.width / 2 - 260, 130, 520, 430);
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.font = "bold 44px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(position === 1 ? "YOU WIN!" : `FINISH — ${positionLabel(position)}`, canvas.width / 2, 195);
  ctx.fillStyle = "#ffffff";
  ctx.font = "20px sans-serif";
  ctx.fillText(`Total time  ${formatTime(raceTime)}`, canvas.width / 2, 245);
  ctx.fillText(`Best lap  ${formatTime(bestLap)}`, canvas.width / 2, 278);
  ctx.font = "18px sans-serif";
  results.forEach((row, i) => {
    ctx.fillStyle = row.isPlayer ? PALETTE.hudAccent : "#ffffff";
    ctx.textAlign = "left";
    ctx.fillText(`${positionLabel(i + 1)}  ${row.name}`, canvas.width / 2 - 200, 330 + i * 32);
    ctx.textAlign = "right";
    ctx.fillText(formatTime(row.time), canvas.width / 2 + 200, 330 + i * 32);
  });
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Press R to race again", canvas.width / 2, 520);
}

export { formatTime, positionLabel };
