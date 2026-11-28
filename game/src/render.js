// Every pixel the player sees: the autumn farm in three stages, the turkey,
// the farmer on its heels, the obstacles, the HUD and the four screens.
// All art is drawn with canvas paths — the game's own, no image files.

import { ESCAPE_DISTANCE, FIELD, LIVES, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, colour, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(42, 26, 14, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  // --- backgrounds ---------------------------------------------------------
  function drawSky(state, stage) {
    const sky = stage === 0 ? PALETTE.skyFarm : stage === 1 ? PALETTE.skyBarn : PALETTE.skyKitchen;
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, sky[0]);
    g.addColorStop(0.55, sky[1]);
    g.addColorStop(1, sky[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // Low autumn sun.
    ctx.fillStyle = stage === 2 ? 'rgba(255, 244, 214, 0.9)' : 'rgba(255, 214, 140, 0.95)';
    ellipse(ctx, 1080, 110, 52, 52);
    ctx.fillStyle = 'rgba(255, 236, 180, 0.35)';
    ellipse(ctx, 1080, 110, 78, 78);
    if (stage === 0) {
      // Slow clouds drifting over the farmyard.
      ctx.fillStyle = 'rgba(255, 240, 220, 0.5)';
      for (let i = 0; i < 4; i += 1) {
        const cx = ((i * 430 + 180 - state.scrollX * 0.08) % 1500 + 1500) % 1500 - 110;
        const cy = 90 + i * 62;
        ellipse(ctx, cx, cy, 66, 20);
        ellipse(ctx, cx + 44, cy + 8, 46, 16);
        ellipse(ctx, cx - 46, cy + 8, 40, 14);
      }
    }
  }

  function drawFarLayer(state) {
    const stage = state.stage;
    const off = (state.scrollX * 0.25) % 320;
    ctx.save();
    if (stage === 0) {
      // Rolling hills, bare trees and a red farmhouse.
      ctx.fillStyle = '#a35d2e';
      for (let i = -1; i < 6; i += 1) {
        ellipse(ctx, i * 320 - off + 160, FIELD.groundY + 30, 190, 90);
      }
      ctx.fillStyle = '#7c3f1d';
      for (let i = -1; i < 6; i += 1) {
        const x = i * 320 - off + 40;
        ctx.fillRect(x, FIELD.groundY - 120, 10, 120);
        ctx.beginPath();
        ctx.moveTo(x - 34, FIELD.groundY - 118);
        ctx.lineTo(x + 5, FIELD.groundY - 190);
        ctx.lineTo(x + 44, FIELD.groundY - 118);
        ctx.closePath();
        ctx.fill();
      }
      // Farmhouse.
      const hx = 760 - ((state.scrollX * 0.25) % 2560);
      if (hx > -260 && hx < FIELD.width + 260) {
        ctx.fillStyle = '#b3402f';
        ctx.fillRect(hx, FIELD.groundY - 170, 200, 170);
        ctx.fillStyle = '#7e2a1e';
        ctx.beginPath();
        ctx.moveTo(hx - 16, FIELD.groundY - 168);
        ctx.lineTo(hx + 100, FIELD.groundY - 250);
        ctx.lineTo(hx + 216, FIELD.groundY - 168);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffd76a';
        ctx.fillRect(hx + 30, FIELD.groundY - 120, 34, 40);
        ctx.fillRect(hx + 130, FIELD.groundY - 120, 34, 40);
      }
    } else if (stage === 1) {
      // Barn interior: timber beams and hanging lanterns.
      ctx.fillStyle = 'rgba(30, 16, 8, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, 150);
      ctx.fillStyle = '#4a2c17';
      for (let i = -1; i < 6; i += 1) {
        const x = i * 320 - off;
        ctx.fillRect(x, 0, 26, FIELD.groundY);
      }
      ctx.fillStyle = '#ffd76a';
      for (let i = 0; i < 3; i += 1) {
        const x = 220 + i * 420 - ((state.scrollX * 0.4) % 420);
        ellipse(ctx, x, 190, 16, 22);
        ctx.fillStyle = 'rgba(255, 215, 106, 0.18)';
        ellipse(ctx, x, 190, 60, 70);
        ctx.fillStyle = '#ffd76a';
      }
      ctx.fillStyle = '#6b4423';
      ellipse(ctx, 300 - ((state.scrollX * 0.4) % 1280), FIELD.groundY - 10, 260, 46);
      ellipse(ctx, 980 - ((state.scrollX * 0.4) % 1280), FIELD.groundY - 10, 260, 46);
    } else {
      // Kitchen: tiled wall, a window with evening light, hanging pots.
      ctx.fillStyle = '#e8c795';
      ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
      ctx.strokeStyle = 'rgba(180, 130, 70, 0.5)';
      ctx.lineWidth = 2;
      for (let y = 0; y < FIELD.groundY; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(FIELD.width, y);
        ctx.stroke();
      }
      for (let x = 0; x < FIELD.width; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, FIELD.groundY);
        ctx.stroke();
      }
      ctx.fillStyle = '#cfe8ff';
      rr(ctx, 880, 90, 220, 170, 12);
      ctx.fill();
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(880, 84, 220, 12);
      ctx.fillStyle = '#ffdf8a';
      ellipse(ctx, 990, 150, 34, 34);
      // Hanging copper pots.
      ctx.strokeStyle = '#5d4126';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        const x = 220 + i * 170;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 90);
        ctx.stroke();
        ctx.fillStyle = '#b87333';
        ellipse(ctx, x, 130, 42, 34);
        ctx.fillStyle = '#8a5a24';
        ellipse(ctx, x, 122, 42, 12);
      }
    }
    ctx.restore();
  }

  function drawGround(state) {
    const stage = state.stage;
    const groundColour = stage === 0 ? PALETTE.groundFarm : stage === 1 ? PALETTE.groundBarn : PALETTE.groundKitchen;
    ctx.fillStyle = groundColour;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
    // Scattered ground detail scrolling with the world.
    const off = state.scrollX % 90;
    ctx.fillStyle = stage === 2 ? 'rgba(120, 70, 30, 0.5)' : 'rgba(0, 0, 0, 0.22)';
    for (let i = -1; i < 16; i += 1) {
      const x = i * 90 - off + 30;
      ellipse(ctx, x, FIELD.groundY + 46, 14, 5);
    }
    if (stage === 0) {
      // Fence posts whipping past.
      const foff = state.scrollX % 180;
      ctx.fillStyle = '#8a5a2e';
      for (let i = -1; i < 9; i += 1) {
        const x = i * 180 - foff;
        ctx.fillRect(x, FIELD.groundY - 52, 12, 52);
      }
      ctx.fillRect(0, FIELD.groundY - 46, FIELD.width, 8);
      ctx.fillRect(0, FIELD.groundY - 26, FIELD.width, 8);
    }
  }

  // --- characters ----------------------------------------------------------
  function drawTurkey(state, x, y, sliding, running) {
    const t = state.turkey;
    const blink = state.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0;
    ctx.save();
    ctx.translate(x, y);
    if (blink) ctx.globalAlpha = 0.35;
    const legSwing = running ? Math.sin(t.runPhase * 2) * 10 : 0;
    const bodyY = sliding ? -16 : -30;
    // Legs.
    ctx.strokeStyle = '#e8912d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, bodyY + 16);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, bodyY + 16);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Tail fan.
    const tailColours = ['#a0522d', '#d2691e', '#e8a33c', '#c96a1e', '#8a5a2e'];
    for (let i = 0; i < 5; i += 1) {
      const a = -0.9 + i * 0.45;
      ctx.save();
      ctx.translate(-26, bodyY - 6);
      ctx.rotate(a);
      ctx.fillStyle = tailColours[i];
      ctx.beginPath();
      ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7ead1';
      ctx.beginPath();
      ctx.ellipse(0, -40, 6, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8a5230';
    ellipse(ctx, 0, bodyY, 34, sliding ? 18 : 26);
    ctx.fillStyle = '#a5683a';
    ellipse(ctx, 6, bodyY - 6, 22, 16);
    // Wing.
    ctx.fillStyle = '#6e3f22';
    ctx.save();
    ctx.translate(-4, bodyY - 2);
    ctx.rotate(running ? Math.sin(t.runPhase * 2) * 0.25 - 0.2 : -0.2);
    ctx.beginPath();
    ctx.ellipse(-8, 0, 18, 10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Head and neck.
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(24, bodyY - 34, 10, 30);
    ctx.fillStyle = '#e8e0d0';
    ellipse(ctx, 30, bodyY - 40, 13, 12);
    // Beak and wattle.
    ctx.fillStyle = '#f2a541';
    ctx.beginPath();
    ctx.moveTo(40, bodyY - 42);
    ctx.lineTo(54, bodyY - 37);
    ctx.lineTo(40, bodyY - 33);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e5534b';
    ellipse(ctx, 34, bodyY - 28, 5, 8);
    // Eye.
    ctx.fillStyle = '#1c1c1c';
    ellipse(ctx, 33, bodyY - 43, 3, 3.6);
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, 34, bodyY - 44.5, 1.2, 1.2);
    // Feather shield ring.
    if (state.shield) {
      ctx.strokeStyle = 'rgba(255, 243, 196, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, bodyY - 14, 52, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFarmer(state) {
    const gap = state.gap;
    const x = TURKEY.x - 90 - gap;
    if (x < -140) return;
    const runPhase = state.turkey.runPhase * 1.15;
    const y = FIELD.groundY;
    ctx.save();
    ctx.translate(x, y);
    const legSwing = Math.sin(runPhase * 2) * 12;
    // Legs and overalls.
    ctx.strokeStyle = '#2e4a7a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -52);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    ctx.fillStyle = '#2e4a7a';
    ctx.fillRect(-14, -78, 28, 30);
    // Shirt and arms.
    ctx.fillStyle = '#c94f3d';
    ctx.fillRect(-16, -104, 32, 30);
    ctx.strokeStyle = '#c94f3d';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(12, -96);
    ctx.lineTo(30, -78 + Math.sin(runPhase * 2) * 6);
    ctx.stroke();
    // Pitchfork in hand.
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, -60);
    ctx.lineTo(44, -128);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(44 + i * 7, -128);
      ctx.lineTo(44 + i * 7, -146);
      ctx.stroke();
    }
    // Head, beard and straw hat.
    ctx.fillStyle = '#e8b88a';
    ellipse(ctx, 0, -116, 13, 13);
    ctx.fillStyle = '#e8e0d0';
    ellipse(ctx, 0, -104, 12, 8);
    ctx.fillStyle = '#f2c94c';
    ellipse(ctx, 0, -128, 24, 6);
    ctx.fillStyle = '#e8b93c';
    ctx.beginPath();
    ctx.moveTo(-13, -128);
    ctx.lineTo(0, -152);
    ctx.lineTo(13, -128);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ellipse(ctx, 6, -118, 2.4, 2.8);
    // Angry brows.
    ctx.strokeStyle = '#1c1c1c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(2, -124);
    ctx.lineTo(10, -121);
    ctx.stroke();
    ctx.restore();
    // Shout when close.
    if (gap < 45) {
      text(ctx, 'GET BACK HERE!', x + 60, FIELD.groundY - 190, 22, '#ffd76a');
    }
  }

  // --- obstacles and pickups -------------------------------------------------
  function drawObstacle(o, state) {
    const { x, y, w, h } = o;
    ctx.save();
    if (o.kind === 'fence') {
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(x, y, 10, h);
      ctx.fillRect(x + w - 10, y, 10, h);
      ctx.fillRect(x - 6, y + 8, w + 12, 9);
      ctx.fillRect(x - 6, y + 34, w + 12, 9);
      ctx.fillStyle = '#a06a38';
      ctx.fillRect(x - 6, y + 8, w + 12, 3);
    } else if (o.kind === 'bale') {
      ctx.fillStyle = '#d9a441';
      rr(ctx, x, y, w, h, 14);
      ctx.fill();
      ctx.strokeStyle = '#b07f2a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 12, y + 4);
      ctx.lineTo(x + w / 2 - 12, y + h - 4);
      ctx.moveTo(x + w / 2 + 12, y + 4);
      ctx.lineTo(x + w / 2 + 12, y + h - 4);
      ctx.stroke();
      ctx.fillStyle = '#e8c25e';
      ellipse(ctx, x + w / 2, y + 14, 16, 5);
    } else if (o.kind === 'pumpkin') {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(o.roll || 0);
      ctx.fillStyle = '#e8710a';
      ellipse(ctx, 0, 0, w / 2, h / 2);
      ctx.strokeStyle = '#c25e08';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(0, 0, w / 2 - 8, h / 2, i * 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#4a7c2e';
      ctx.fillRect(-3, -h / 2 - 8, 7, 12);
      ctx.restore();
    } else if (o.kind === 'branch') {
      ctx.strokeStyle = '#5d4126';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 10);
      ctx.lineTo(x + w + 10, y + 10);
      ctx.stroke();
      ctx.fillStyle = '#5a7d2a';
      for (let i = 0; i < 6; i += 1) {
        ellipse(ctx, x + 8 + i * 16, y + 22 + (i % 2) * 8, 12, 7);
      }
      ctx.fillStyle = '#e5534b';
      ellipse(ctx, x + 30, y + 30, 5, 5);
      ellipse(ctx, x + 64, y + 26, 5, 5);
    } else if (o.kind === 'puddle') {
      ctx.fillStyle = '#6fb7e8';
      ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2 + 4);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ellipse(ctx, x + w / 2 - 18, y + h / 2 - 2, 20, 3);
    } else if (o.kind === 'oven') {
      ctx.fillStyle = '#2b2b30';
      rr(ctx, x, y, w, h, 8);
      ctx.fill();
      ctx.fillStyle = '#45454c';
      ctx.fillRect(x + 8, y + 8, w - 16, 22);
      ctx.fillStyle = '#ff9a3c';
      ellipse(ctx, x + w / 2, y + 44, 22, 12);
      ctx.fillStyle = '#ffd76a';
      ellipse(ctx, x + w / 2, y + 46, 12, 7);
      ctx.fillStyle = '#1c1c22';
      rr(ctx, x + 14, y + 58, w - 28, 30, 4);
      ctx.fill();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 14, y + 58, w - 28, 30);
      // Flames licking out of the top.
      const flick = Math.sin(state.time * 12 + x) * 4;
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 2);
      ctx.quadraticCurveTo(x + w / 2, y - 26 - flick, x + w - 16, y + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath();
      ctx.moveTo(x + 30, y + 2);
      ctx.quadraticCurveTo(x + w / 2, y - 14 - flick, x + w - 30, y + 2);
      ctx.closePath();
      ctx.fill();
      text(ctx, 'HOT!', x + w / 2, y - 34, 20, '#ff9a3c');
    } else if (o.kind === 'knife') {
      const glint = 0.5 + 0.5 * Math.sin(state.time * 10 + x);
      ctx.fillStyle = '#7a4a26';
      ctx.fillRect(x + w / 2 - 5, y - 16, 10, 20);
      ctx.fillStyle = '#dfe4ea';
      ctx.beginPath();
      ctx.moveTo(x + 2, y);
      ctx.lineTo(x + w / 2, y + h);
      ctx.lineTo(x + w - 2, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + glint * 0.6})`;
      ctx.beginPath();
      ctx.moveTo(x + 6, y + 8);
      ctx.lineTo(x + w / 2 - 2, y + h - 8);
      ctx.lineTo(x + w / 2 + 2, y + h - 8);
      ctx.lineTo(x + 10, y + 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPickup(p, state) {
    const bob = Math.sin(p.bob) * 4;
    const y = p.y + bob;
    ctx.save();
    if (p.kind === 'corn') {
      ctx.translate(p.x, y);
      ctx.rotate(Math.sin(p.bob * 0.5) * 0.12);
      ctx.fillStyle = '#f2c94c';
      rr(ctx, -9, -14, 18, 28, 8);
      ctx.fill();
      ctx.fillStyle = '#d9a441';
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(i * 6 - 1, -12, 2, 24);
      }
      ctx.fillStyle = '#5a7d2a';
      ctx.beginPath();
      ctx.moveTo(-9, 10);
      ctx.lineTo(-16, 22);
      ctx.lineTo(-4, 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(9, 10);
      ctx.lineTo(16, 22);
      ctx.lineTo(4, 14);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'golden') {
      ctx.translate(p.x, y);
      ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
      ellipse(ctx, 0, 0, 24, 24);
      ctx.fillStyle = '#ffd700';
      rr(ctx, -10, -15, 20, 30, 9);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(-2, -13, 4, 26);
      ctx.fillStyle = '#5a7d2a';
      ctx.beginPath();
      ctx.moveTo(-10, 11);
      ctx.lineTo(-18, 24);
      ctx.lineTo(-4, 15);
      ctx.closePath();
      ctx.fill();
    } else {
      // Feather: a soft white plume with a golden quill.
      ctx.translate(p.x, y);
      ctx.rotate(Math.sin(p.bob * 0.7) * 0.3);
      ctx.fillStyle = '#fff8ec';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 20, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f2c94c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(0, -20);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- HUD -------------------------------------------------------------------
  function drawHeart(x, y, full) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = full ? '#e5534b' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-12, -4, -8, -14, 0, -7);
    ctx.bezierCurveTo(8, -14, 12, -4, 0, 8);
    ctx.fill();
    ctx.restore();
  }

  function drawHUD(state, best) {
    const stage = state.stage;
    // Top-left: score and corn.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 16, 14, 250, 64, 12);
    ctx.fill();
    text(ctx, `SCORE ${Math.floor(state.score)}`, 30, 34, 26, PALETTE.text, 'left');
    text(ctx, `CORN ${state.corn}   BEST ${Math.max(best, Math.floor(state.score))}`, 30, 60, 16, PALETTE.muted, 'left', 700);
    // Top-right: lives.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, FIELD.width - 196, 14, 180, 64, 12);
    ctx.fill();
    for (let i = 0; i < LIVES; i += 1) drawHeart(FIELD.width - 164 + i * 46, 46, i < state.lives);
    // Distance progress bar.
    const barX = 300;
    const barW = FIELD.width - 600;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, barX - 10, 20, barW + 20, 52, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    rr(ctx, barX, 34, barW, 12, 6);
    ctx.fill();
    const prog = clamp(state.distance / ESCAPE_DISTANCE, 0, 1);
    const g = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    g.addColorStop(0, '#f2c94c');
    g.addColorStop(1, '#7fb069');
    ctx.fillStyle = g;
    rr(ctx, barX, 34, Math.max(12, barW * prog), 12, 6);
    ctx.fill();
    // Stage ticks.
    ctx.fillStyle = PALETTE.text;
    STAGES.forEach((s) => {
      const tx = barX + (s.from / ESCAPE_DISTANCE) * barW;
      ctx.fillRect(tx - 1, 30, 2, 20);
    });
    // Turkey marker and forest flag.
    const mx = barX + prog * barW;
    ellipse(ctx, mx, 28, 9, 9);
    ctx.fillStyle = '#8a5230';
    ellipse(ctx, mx, 28, 9, 9);
    ctx.fillStyle = '#7fb069';
    ctx.fillRect(barX + barW - 3, 14, 4, 26);
    ctx.beginPath();
    ctx.moveTo(barX + barW + 1, 14);
    ctx.lineTo(barX + barW + 22, 20);
    ctx.lineTo(barX + barW + 1, 26);
    ctx.closePath();
    ctx.fill();
    text(ctx, `${Math.floor(state.distance)}m / ${ESCAPE_DISTANCE}m — ${STAGES[stage].name}`, barX + barW / 2, 60, 15, PALETTE.text, 'center', 700);
    // Farmer proximity meter.
    const fx = 16;
    const fy = FIELD.height - 92;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, fx, fy, 220, 74, 12);
    ctx.fill();
    text(ctx, 'FARMER', fx + 14, fy + 16, 14, state.gap < 35 ? '#ff9a8a' : PALETTE.muted, 'left');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    rr(ctx, fx + 14, fy + 30, 192, 12, 6);
    ctx.fill();
    ctx.fillStyle = state.gap < 35 ? '#e5534b' : '#f2c94c';
    rr(ctx, fx + 14, fy + 30, Math.max(8, 192 * (state.gap / 100)), 12, 6);
    ctx.fill();
    text(ctx, state.gap < 35 ? 'HE IS RIGHT BEHIND YOU!' : 'keep running…', fx + 14, fy + 58, 13, PALETTE.muted, 'left', 700);
    // Dash cooldown.
    if (state.dashCooldown > 0) {
      ctx.fillStyle = PALETTE.panel;
      rr(ctx, FIELD.width - 196, FIELD.height - 92, 180, 40, 10);
      ctx.fill();
      text(ctx, `DASH ${state.dashCooldown.toFixed(1)}s`, FIELD.width - 106, FIELD.height - 71, 16, PALETTE.muted);
    } else {
      ctx.fillStyle = PALETTE.panel;
      rr(ctx, FIELD.width - 196, FIELD.height - 92, 180, 40, 10);
      ctx.fill();
      text(ctx, 'DASH READY  [SHIFT]', FIELD.width - 106, FIELD.height - 71, 16, '#ffd76a');
    }
    // Stage banner.
    if (state.banner > 0) {
      const a = clamp(state.banner, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      text(ctx, state.bannerText, FIELD.width / 2, 150, 44, '#ffd76a');
      text(ctx, state.stage === 2 ? 'The oven is hot. The knives are out. RUN!' : state.stage === 1 ? 'Through the barn — watch the rafters!' : 'Out of the coop — run for the forest!', FIELD.width / 2, 190, 20, PALETTE.text, 'center', 700);
      ctx.restore();
    }
  }

  // --- screens -----------------------------------------------------------------
  function drawTitle(state, best) {
    drawSky(state, 0);
    drawFarLayer(state);
    drawGround(state);
    // A hero turkey standing on the fence line.
    drawTurkey({ ...state, turkey: { ...state.turkey, runPhase: 0.6 } }, FIELD.width / 2 + 300, FIELD.groundY, false, false);
    ctx.fillStyle = 'rgba(42, 26, 14, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'GOBBLE DASH', FIELD.width / 2, 150, 92, '#ffd76a');
    text(ctx, 'THE GREAT TURKEY ESCAPE', FIELD.width / 2, 218, 30, PALETTE.text);
    text(ctx, 'Thanksgiving is coming. The farmer is coming faster.', FIELD.width / 2, 262, 22, PALETTE.muted, 'center', 700);
    text(ctx, 'Outrun the farmer from the farmyard, through the barn,', FIELD.width / 2, 300, 22, PALETTE.text, 'center', 700);
    text(ctx, 'past the oven and the carving knives — and reach the forest!', FIELD.width / 2, 330, 22, PALETTE.text, 'center', 700);
    const controls = [
      'SPACE / ↑ / CLICK — jump (twice for a double jump)',
      '↓ / S — slide under low branches',
      'SHIFT — dash away from the farmer',
      'P — pause      M — mute      R — restart',
    ];
    controls.forEach((line, i) => text(ctx, line, FIELD.width / 2, 396 + i * 32, 20, PALETTE.text, 'center', 700));
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.save();
    ctx.globalAlpha = pulse;
    text(ctx, 'PRESS SPACE OR CLICK TO START', FIELD.width / 2, 560, 30, '#ffd76a');
    ctx.restore();
    if (best > 0) text(ctx, `BEST SCORE ${best}`, FIELD.width / 2, 606, 18, PALETTE.muted);
    text(ctx, '3 lives • corn scores • feathers shield • 2200m to freedom', FIELD.width / 2, 640, 17, PALETTE.muted, 'center', 700);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'PAUSED', FIELD.width / 2, 300, 64, PALETTE.text);
    text(ctx, 'Press P or SPACE to keep running', FIELD.width / 2, 370, 22, PALETTE.muted, 'center', 700);
  }

  function drawOver(state, best) {
    const escaped = state.over === 'escaped';
    if (escaped) {
      // A forest clearing at dusk: the turkey is free.
      const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
      g.addColorStop(0, '#1d4020');
      g.addColorStop(0.6, '#2e5d2a');
      g.addColorStop(1, '#1a3018');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = '#ffd76a';
      for (let i = 0; i < 24; i += 1) {
        const fx = (i * 173 + 60) % FIELD.width;
        const fy = 60 + ((i * 97) % 380);
        ctx.globalAlpha = 0.35 + 0.3 * Math.sin(state.time * 2 + i);
        ellipse(ctx, fx, fy, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#1e4d24';
      for (let i = 0; i < 8; i += 1) {
        const x = 70 + i * 170;
        const h = 220 + ((i * 53) % 90);
        ctx.beginPath();
        ctx.moveTo(x - 70, FIELD.groundY + 100);
        ctx.lineTo(x, FIELD.groundY + 100 - h);
        ctx.lineTo(x + 70, FIELD.groundY + 100);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(0, FIELD.groundY + 60, FIELD.width, FIELD.height - FIELD.groundY - 60);
      drawTurkey({ ...state, turkey: { ...state.turkey, runPhase: 0.6 } }, FIELD.width / 2 + 330, FIELD.groundY + 40, false, false);
      text(ctx, 'ESCAPED!', FIELD.width / 2, 180, 76, '#ffd76a');
      text(ctx, state.overReason, FIELD.width / 2, 250, 24, PALETTE.text, 'center', 700);
    } else {
      // Caught: the barn goes dark, the farmer looms.
      const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
      g.addColorStop(0, '#3a1408');
      g.addColorStop(1, '#1c0a04');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ellipse(ctx, FIELD.width / 2, FIELD.groundY + 60, 420, 60);
      text(ctx, 'CAUGHT!', FIELD.width / 2, 180, 76, '#ff9a8a');
      text(ctx, state.overReason, FIELD.width / 2, 250, 24, PALETTE.text, 'center', 700);
      text(ctx, 'The farmer is already sharpening the carving knife…', FIELD.width / 2, 288, 20, PALETTE.muted, 'center', 700);
    }
    const score = Math.floor(state.score);
    const lines = [
      `SCORE  ${score}`,
      `DISTANCE  ${Math.floor(state.distance)}m of ${ESCAPE_DISTANCE}m`,
      `CORN  ${state.corn}     DODGED  ${state.dodged}     BEST COMBO  x${state.bestCombo}`,
    ];
    lines.forEach((line, i) => text(ctx, line, FIELD.width / 2, 350 + i * 40, 24, PALETTE.text));
    if (score >= best && score > 0) text(ctx, '★ NEW BEST SCORE! ★', FIELD.width / 2, 480, 26, '#ffd76a');
    else if (best > 0) text(ctx, `BEST ${best}`, FIELD.width / 2, 480, 22, PALETTE.muted);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.save();
    ctx.globalAlpha = pulse;
    text(ctx, 'PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 560, 28, '#ffd76a');
    ctx.restore();
  }

  function draw(state, screen, best, muted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#11141b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * 14 * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * 10 * state.shake : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);

    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else {
      drawSky(state, state.stage);
      drawFarLayer(state);
      drawGround(state);
      // Knife warnings.
      for (const w of state.warnings) {
        const a = 0.45 + 0.45 * Math.sin(state.time * 16);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#e5534b';
        ctx.beginPath();
        ctx.moveTo(w.x - 16, FIELD.groundY - 96);
        ctx.lineTo(w.x + 16, FIELD.groundY - 96);
        ctx.lineTo(w.x, FIELD.groundY - 60);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(229, 83, 75, 0.25)';
        ellipse(ctx, w.x, FIELD.groundY - 4, 34, 8);
        text(ctx, '!', w.x, FIELD.groundY - 116, 30, '#ff6b5e');
      }
      // Obstacles, pickups, particles, floats.
      for (const o of state.obstacles) drawObstacle(o, state);
      for (const p of state.pickups) drawPickup(p, state);
      for (const pt of state.particles) {
        ctx.globalAlpha = clamp(pt.life / pt.max, 0, 1);
        ctx.fillStyle = pt.colour;
        ellipse(ctx, pt.x, pt.y, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
      drawFarmer(state);
      const t = state.turkey;
      drawTurkey(state, TURKEY.x, t.y, t.sliding, t.onGround);
      for (const f of state.floats) {
        ctx.save();
        ctx.globalAlpha = clamp(f.life, 0, 1);
        text(ctx, f.text, f.x, f.y, 20, f.colour);
        ctx.restore();
      }
      drawHUD(state, best);
      if (screen === SCREEN_PAUSED) drawPaused();
      else if (screen === SCREEN_OVER) drawOver(state, best);
    }
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(229, 83, 75, ${clamp(state.flash * 1.4, 0, 0.4)})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (muted) {
      text(ctx, 'MUTED (M)', FIELD.width - 20, 116, 15, PALETTE.muted, 'right', 700);
    }
    ctx.restore();
  }

  return { draw };
}
