import * as THREE from "three";

export interface BunkerTextureSet {
  floorAlbedo: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  ceilingAlbedo: THREE.CanvasTexture;
  wallHazardAlbedo: THREE.CanvasTexture;
  wallStencilAlbedo: THREE.CanvasTexture;
  wallBulkheadAlbedo: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  bulkheadScreenTex: THREE.CanvasTexture;
  medScreenTex: THREE.CanvasTexture;
  dustSpriteTex: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Generates an array of crisp `SYSTEM OFFLINE` / `SYSTEM ONLINE` kiosk
 * screen textures sized 512x1024 for vertical server & corridor panels.
 */
export function createConsoleScreenTexture(options: {
  online: boolean;
  code: string;
  subtitle?: string;
}): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  const { online, code, subtitle = "RED PILL SECTOR // KERNEL" } = options;

  // Screen base glow gradient (matches reference cyan offline kiosks & emerald online)
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  if (online) {
    bg.addColorStop(0, "#05382e");
    bg.addColorStop(0.5, "#0d7c66");
    bg.addColorStop(1, "#042f26");
  } else {
    bg.addColorStop(0, "#073c4a");
    bg.addColorStop(0.35, "#199cb8");
    bg.addColorStop(0.75, "#0d6b83");
    bg.addColorStop(1, "#062734");
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle LCD scanlines
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  for (let y = 0; y < canvas.height; y += 6) {
    ctx.fillRect(0, y, canvas.width, 2);
  }

  // Outer bezel frame
  ctx.strokeStyle = online ? "#34d399" : "#67e8f9";
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // Top telemetry header bar
  ctx.fillStyle = "rgba(3, 18, 28, 0.72)";
  ctx.fillRect(36, 44, canvas.width - 72, 128);
  ctx.fillStyle = online ? "#6ee7b7" : "#a5f3fc";
  ctx.font = "bold 30px monospace";
  ctx.textAlign = "left";
  ctx.fillText(code, 54, 92);
  ctx.font = "22px monospace";
  ctx.fillStyle = "rgba(220, 252, 255, 0.78)";
  ctx.fillText(subtitle, 54, 134);

  // Central Status Typography
  ctx.textAlign = "center";
  ctx.fillStyle = online ? "#ecfdf5" : "#e0faff";
  ctx.shadowColor = online ? "#10b981" : "#22d3ee";
  ctx.shadowBlur = 18;
  ctx.font = "bold 62px monospace";
  ctx.fillText("SYSTEM", canvas.width / 2, 345);
  ctx.fillText(online ? "ONLINE" : "OFFLINE", canvas.width / 2, 422);
  ctx.shadowBlur = 0;

  // Warning triangle / online checkmark badge
  const cx = canvas.width / 2;
  const cy = 620;
  ctx.lineWidth = 14;
  ctx.strokeStyle = online ? "#34d399" : "#071f2c";
  if (!online) {
    ctx.fillStyle = "#67e8f9";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 110);
    ctx.lineTo(cx + 124, cy + 95);
    ctx.lineTo(cx - 124, cy + 95);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = "#06212e";
    ctx.font = "bold 124px monospace";
    ctx.fillText("!", cx, cy + 72);
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 52, cy + 4);
    ctx.lineTo(cx - 12, cy + 44);
    ctx.lineTo(cx + 58, cy - 42);
    ctx.strokeStyle = "#a7f3d0";
    ctx.lineWidth = 18;
    ctx.stroke();
  }

  // Bottom bar indicator
  ctx.fillStyle = "rgba(4, 20, 29, 0.8)";
  ctx.fillRect(42, 815, canvas.width - 84, 135);
  ctx.fillStyle = online ? "#34d399" : "#f87171";
  ctx.font = "bold 28px monospace";
  ctx.fillText(online ? "[ LINK VERIFIED ]" : "[ PRESS E TO REBOOT ]", cx, 875);
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = "22px monospace";
  ctx.fillText(online ? "BUS LATENCY: 0.4ms" : "CORE FAULT // ERR_404", cx, 922);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawSteelBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number
) {
  ctx.fillStyle = "#1d242e";
  ctx.fillRect(0, 0, w, h);

  // Brushed directional metal grain & subtle griminess
  let s = seed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 30 + rand() * 140;
    const alpha = 0.02 + rand() * 0.04;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
    ctx.fillRect(x, y, len, 1.5);
  }

  // Weathering rust/soot splotches for haunted industrial tone
  for (let i = 0; i < 36; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 35 + rand() * 120;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const dark = rand() > 0.35;
    g.addColorStop(0, dark ? "rgba(8,10,14,0.34)" : "rgba(74,42,22,0.16)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRivets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const pad = 16;
  const pts = [
    [x + pad, y + pad],
    [x + w - pad, y + pad],
    [x + pad, y + h - pad],
    [x + w - pad, y + h - pad],
  ];
  for (const [rx, ry] of pts) {
    ctx.fillStyle = "#0e131a";
    ctx.beginPath();
    ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.arc(rx - 1, ry - 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Generates high-resolution (1024px) procedural PBR texture sets for all
 * bunker floors, grated walkways, bulkheads, stencils, and telemetry walls.
 */
export function createBunkerTextures(maxAnisotropy: number): BunkerTextureSet {
  const created: THREE.CanvasTexture[] = [];

  const register = (
    canvas: HTMLCanvasElement,
    repeatX: number,
    repeatY: number,
    srgb = true
  ) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // 1. Floor Industrial Grating Albedo + Bump (1024x1024)
  const floorCan = document.createElement("canvas");
  floorCan.width = 1024;
  floorCan.height = 1024;
  const fctx = floorCan.getContext("2d")!;
  drawSteelBase(fctx, 1024, 1024, 101);

  const floorBumpCan = document.createElement("canvas");
  floorBumpCan.width = 1024;
  floorBumpCan.height = 1024;
  const fbctx = floorBumpCan.getContext("2d")!;
  fbctx.fillStyle = "#666666";
  fbctx.fillRect(0, 0, 1024, 1024);

  // Tile 4x4 bolted deck squares with perforated floor grates
  const tile = 256;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const px = gx * tile;
      const py = gy * tile;
      fctx.strokeStyle = "#0a0e13";
      fctx.lineWidth = 6;
      fctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
      fbctx.strokeStyle = "#181818";
      fbctx.lineWidth = 6;
      fbctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);

      // Slotted floor grate center
      const isGrate = (gx + gy) % 2 === 0;
      if (isGrate) {
        fctx.fillStyle = "#11161d";
        fctx.fillRect(px + 34, py + 34, tile - 68, tile - 68);
        fbctx.fillStyle = "#303030";
        fbctx.fillRect(px + 34, py + 34, tile - 68, tile - 68);

        for (let sx = px + 46; sx < px + tile - 46; sx += 18) {
          fctx.fillStyle = "#06080b";
          fctx.fillRect(sx, py + 44, 8, tile - 88);
          fctx.fillStyle = "#313c4a";
          fctx.fillRect(sx + 8, py + 44, 4, tile - 88);

          fbctx.fillStyle = "#121212";
          fbctx.fillRect(sx, py + 44, 8, tile - 88);
          fbctx.fillStyle = "#c8c8c8";
          fbctx.fillRect(sx + 8, py + 44, 10, tile - 88);
        }
      } else {
        // Diamond/ribbed steel plate
        fctx.fillStyle = "#202833";
        fctx.fillRect(px + 24, py + 24, tile - 48, tile - 48);
        fbctx.fillStyle = "#929292";
        fbctx.fillRect(px + 24, py + 24, tile - 48, tile - 48);
        drawRivets(fctx, px + 8, py + 8, tile - 16, tile - 16);
      }
    }
  }

  // Twin steel guide rails down center edge subtle sheen
  fctx.fillStyle = "rgba(180, 210, 235, 0.14)";
  fctx.fillRect(360, 0, 18, 1024);
  fctx.fillRect(646, 0, 18, 1024);

  const floorAlbedo = register(floorCan, 1, 1, true);
  const floorBump = register(floorBumpCan, 1, 1, false);

  // 2. Ceiling Corrugated Ribbed Deck (512x512)
  const ceilCan = document.createElement("canvas");
  ceilCan.width = 512;
  ceilCan.height = 512;
  const cctx = ceilCan.getContext("2d")!;
  cctx.fillStyle = "#10151c";
  cctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    cctx.fillStyle = "#18202b";
    cctx.fillRect(0, y, 512, 18);
    cctx.fillStyle = "#080b0f";
    cctx.fillRect(0, y + 18, 512, 6);
  }
  cctx.strokeStyle = "#25303f";
  cctx.lineWidth = 8;
  cctx.strokeRect(12, 12, 488, 488);
  const ceilingAlbedo = register(ceilCan, 1, 1, true);

  // 3. Wall Bump Map (1024x1024) shared across wall variants
  const wallBumpCan = document.createElement("canvas");
  wallBumpCan.width = 1024;
  wallBumpCan.height = 1024;
  const wbctx = wallBumpCan.getContext("2d")!;
  wbctx.fillStyle = "#7a7a7a";
  wbctx.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 256) {
    wbctx.strokeStyle = "#1c1c1c";
    wbctx.lineWidth = 8;
    wbctx.strokeRect(x + 4, 16, 248, 992);
    // Upper recessed duct grille
    for (let vy = 85; vy < 245; vy += 18) {
      wbctx.fillStyle = "#222222";
      wbctx.fillRect(x + 36, vy, 184, 8);
    }
    // Wainscot seam
    wbctx.fillStyle = "#bdbdbd";
    wbctx.fillRect(x, 665, 256, 22);
  }
  const wallBump = register(wallBumpCan, 1, 1, false);

  // 4. Wall Hazard Variant (weathered steel + yellow/black Dado hazard band like Ref 2 & Ref 3)
  const wHazCan = document.createElement("canvas");
  wHazCan.width = 1024;
  wHazCan.height = 1024;
  const whctx = wHazCan.getContext("2d")!;
  drawSteelBase(whctx, 1024, 1024, 202);
  for (let x = 0; x < 1024; x += 256) {
    whctx.strokeStyle = "#0c1016";
    whctx.lineWidth = 8;
    whctx.strokeRect(x + 4, 12, 248, 1000);

    // Upper ventilation louvers
    whctx.fillStyle = "#0e1319";
    whctx.fillRect(x + 34, 76, 188, 174);
    for (let vy = 86; vy < 242; vy += 18) {
      whctx.fillStyle = "#2b3646";
      whctx.fillRect(x + 42, vy, 172, 6);
    }
    drawRivets(whctx, x + 8, 16, 240, 640);
  }

  // Diagonal orange/yellow hazard stripe Dado along lower wall (`y: 675..785`)
  whctx.save();
  whctx.beginPath();
  whctx.rect(0, 680, 1024, 105);
  whctx.clip();
  whctx.fillStyle = "#d97706";
  whctx.fillRect(0, 680, 1024, 105);
  whctx.fillStyle = "#11161d";
  for (let sx = -160; sx < 1180; sx += 72) {
    whctx.beginPath();
    whctx.moveTo(sx, 785);
    whctx.lineTo(sx + 36, 785);
    whctx.lineTo(sx + 106, 680);
    whctx.lineTo(sx + 70, 680);
    whctx.closePath();
    whctx.fill();
  }
  whctx.restore();
  // Dark grime over hazard stripes so it looks weathered & industrial
  whctx.fillStyle = "rgba(10, 14, 18, 0.34)";
  whctx.fillRect(0, 680, 1024, 105);
  whctx.fillStyle = "#0c1015";
  whctx.fillRect(0, 785, 1024, 239);
  const wallHazardAlbedo = register(wHazCan, 1, 1, true);

  // 5. Wall Stencil Variant (`DECK C / B-07` centered cleanly inside 4.5m panel so text never clips)
  const wStenCan = document.createElement("canvas");
  wStenCan.width = 1024;
  wStenCan.height = 1024;
  const wsctx = wStenCan.getContext("2d")!;
  drawSteelBase(wsctx, 1024, 1024, 303);
  for (let x = 0; x < 1024; x += 256) {
    wsctx.strokeStyle = "#0b0f14";
    wsctx.lineWidth = 8;
    wsctx.strokeRect(x + 6, 14, 244, 996);
    drawRivets(wsctx, x + 12, 20, 232, 650);
  }
  // Thin amber safety stripe along mid-lower bulkhead
  wsctx.fillStyle = "#b45309";
  wsctx.fillRect(0, 700, 1024, 16);
  wsctx.fillStyle = "rgba(12, 17, 24, 0.78)";
  wsctx.fillRect(0, 716, 1024, 308);
  // Crisp centered module placard (wide outer margins guarantee zero edge clipping next to pilasters/archways)
  wsctx.fillStyle = "rgba(10, 16, 24, 0.78)";
  wsctx.fillRect(212, 320, 600, 210);
  wsctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
  wsctx.lineWidth = 4;
  wsctx.strokeRect(212, 320, 600, 210);
  wsctx.textAlign = "center";
  wsctx.fillStyle = "rgba(216, 226, 238, 0.65)";
  wsctx.font = "bold 54px monospace";
  wsctx.fillText("DECK C // SEC-04", 512, 405);
  wsctx.font = "bold 30px monospace";
  wsctx.fillStyle = "rgba(245, 158, 11, 0.72)";
  wsctx.fillText("RESTRICTED CONTAINMENT", 512, 464);
  wsctx.font = "bold 20px monospace";
  wsctx.fillStyle = "rgba(148, 163, 184, 0.55)";
  wsctx.fillText("RED PILL INFRASTRUCTURE", 512, 502);
  wsctx.textAlign = "left";
  const wallStencilAlbedo = register(wStenCan, 1, 1, true);

  // 6. Bulkhead Vault End Wall (`AIRLOCK // CONTAINMENT DOOR`)
  const wBulkCan = document.createElement("canvas");
  wBulkCan.width = 1024;
  wBulkCan.height = 1024;
  const wbk = wBulkCan.getContext("2d")!;
  drawSteelBase(wbk, 1024, 1024, 404);
  // Heavy recessed armored bulkhead door motif
  wbk.fillStyle = "#11161d";
  wbk.fillRect(212, 110, 600, 880);
  wbk.strokeStyle = "#334155";
  wbk.lineWidth = 14;
  wbk.strokeRect(212, 110, 600, 880);
  wbk.fillStyle = "#080b10";
  wbk.fillRect(508, 110, 8, 880);
  wbk.fillStyle = "#eab308";
  wbk.fillRect(230, 890, 564, 18);
  wbk.fillStyle = "rgba(248, 113, 113, 0.72)";
  wbk.font = "bold 52px monospace";
  wbk.textAlign = "center";
  wbk.fillText("BULKHEAD SEALED", 512, 510);
  wbk.fillStyle = "rgba(148, 163, 184, 0.65)";
  wbk.font = "28px monospace";
  wbk.fillText("MANUAL OVERRIDE LOCKED // 404", 512, 565);
  const wallBulkheadAlbedo = register(wBulkCan, 1, 1, true);

  // 7. System Shock Style Telemetry Panel (`BULKHEAD / PRESSURE / O2` from Ref 1)
  const blkScreen = document.createElement("canvas");
  blkScreen.width = 512;
  blkScreen.height = 512;
  const bsc = blkScreen.getContext("2d")!;
  bsc.fillStyle = "#051923";
  bsc.fillRect(0, 0, 512, 512);
  bsc.strokeStyle = "#22d3ee";
  bsc.lineWidth = 8;
  bsc.strokeRect(14, 14, 484, 484);
  bsc.fillStyle = "#a5f3fc";
  bsc.font = "bold 44px monospace";
  bsc.textAlign = "center";
  bsc.fillText("BULKHEAD", 256, 76);
  // Emblem ring
  bsc.strokeStyle = "#38bdf8";
  bsc.lineWidth = 6;
  bsc.beginPath();
  bsc.arc(256, 200, 74, 0, Math.PI * 2);
  bsc.stroke();
  bsc.fillStyle = "#22d3ee";
  bsc.beginPath();
  bsc.arc(256, 200, 44, 0, Math.PI * 2);
  bsc.fill();
  // Telemetry bars
  bsc.textAlign = "left";
  bsc.font = "bold 26px monospace";
  bsc.fillStyle = "#ef4444";
  bsc.fillRect(58, 305, 180, 26);
  bsc.fillStyle = "#22d3ee";
  bsc.fillRect(256, 305, 198, 26);
  bsc.fillStyle = "#4ade80";
  bsc.fillText("PRESSURE: 101.2 kPa", 58, 382);
  bsc.fillText("ATMOSPHERE: N2/O2", 58, 422);
  bsc.fillText("BREACH ALERTS: 03", 58, 462);
  const bulkheadScreenTex = register(blkScreen, 1, 1, true);

  // 8. Med/Bio Station Screen (`Ref 2`)
  const medCan = document.createElement("canvas");
  medCan.width = 512;
  medCan.height = 512;
  const mctx = medCan.getContext("2d")!;
  mctx.fillStyle = "#042619";
  mctx.fillRect(0, 0, 512, 512);
  mctx.strokeStyle = "#34d399";
  mctx.lineWidth = 10;
  mctx.strokeRect(16, 16, 480, 480);
  mctx.fillStyle = "#6ee7b7";
  mctx.textAlign = "center";
  mctx.font = "bold 50px monospace";
  mctx.fillText("MED STATION", 256, 110);
  // Cross + waveform
  mctx.fillStyle = "#10b981";
  mctx.fillRect(228, 158, 56, 148);
  mctx.fillRect(182, 204, 148, 56);
  mctx.strokeStyle = "#a7f3d0";
  mctx.lineWidth = 5;
  mctx.beginPath();
  mctx.moveTo(42, 395);
  mctx.lineTo(145, 395);
  mctx.lineTo(185, 330);
  mctx.lineTo(220, 445);
  mctx.lineTo(255, 395);
  mctx.lineTo(470, 395);
  mctx.stroke();
  const medScreenTex = register(medCan, 1, 1, true);

  // 9. Floating Haunted Dust Mote Sprite
  const dustCan = document.createElement("canvas");
  dustCan.width = 64;
  dustCan.height = 64;
  const dctx = dustCan.getContext("2d")!;
  const dg = dctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  dg.addColorStop(0, "rgba(210, 235, 255, 0.9)");
  dg.addColorStop(0.35, "rgba(148, 195, 225, 0.38)");
  dg.addColorStop(1, "rgba(0, 0, 0, 0)");
  dctx.fillStyle = dg;
  dctx.fillRect(0, 0, 64, 64);
  const dustSpriteTex = register(dustCan, 1, 1, true);

  return {
    floorAlbedo,
    floorBump,
    ceilingAlbedo,
    wallHazardAlbedo,
    wallStencilAlbedo,
    wallBulkheadAlbedo,
    wallBump,
    bulkheadScreenTex,
    medScreenTex,
    dustSpriteTex,
    dispose: () => {
      for (const tex of created) tex.dispose();
    },
  };
}
