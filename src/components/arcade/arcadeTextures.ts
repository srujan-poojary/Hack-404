import * as THREE from "three";

export interface ArcadeTextureSet {
  carpetAlbedo: THREE.CanvasTexture;
  carpetBump: THREE.CanvasTexture;
  ceilingAlbedo: THREE.CanvasTexture;
  wallArcadeAlbedo: THREE.CanvasTexture;
  wallCheckerAlbedo: THREE.CanvasTexture;
  wallStorefrontAlbedo: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  cabinetMarqueeTex: THREE.CanvasTexture;
  clawMarqueeTex: THREE.CanvasTexture;
  crtNormalScreenTex: THREE.CanvasTexture;
  crtCursedScreenTex: THREE.CanvasTexture;
  crtPurgedScreenTex: THREE.CanvasTexture;
  fuseOfflineTex: THREE.CanvasTexture;
  fuseOnlineTex: THREE.CanvasTexture;
  shooterOfflineTex: THREE.CanvasTexture;
  posterTex: THREE.CanvasTexture;
  portalVortexTex: THREE.CanvasTexture;
  dustTex: THREE.CanvasTexture;
  dispose: () => void;
}

function drawArcadeCrtScreen(options: {
  title: string;
  subtitle: string;
  footer: string;
  bgTop: string;
  bgBot: string;
  accent: string;
  cursed?: boolean;
}): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, options.bgTop);
  g.addColorStop(1, options.bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Authentic 90s CRT scanlines
  ctx.fillStyle = "rgba(0,0,0,0.34)";
  for (let y = 0; y < 512; y += 5) {
    ctx.fillRect(0, y, 512, 2);
  }

  if (options.cursed) {
    // Glitch static bands
    ctx.fillStyle = "rgba(232, 121, 249, 0.22)";
    ctx.fillRect(0, 88, 512, 14);
    ctx.fillRect(0, 315, 512, 9);
    ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
    ctx.fillRect(28, 212, 420, 6);
  }

  ctx.strokeStyle = options.accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 476, 476);

  ctx.textAlign = "center";
  ctx.shadowColor = options.accent;
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 52px monospace";
  ctx.fillText(options.title, 256, 185);
  ctx.shadowBlur = 0;

  ctx.fillStyle = options.accent;
  ctx.font = "bold 30px monospace";
  ctx.fillText(options.subtitle, 256, 265);

  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "bold 24px monospace";
  ctx.fillText(options.footer, 256, 410);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-resolution 1994 abandoned neon arcade textures:
 * blacklight confetti carpet, grimy neon paneling, checkerboard hallways,
 * CRT screen states, fuse box UI, and dust motes.
 */
export function createArcadeTextures(maxAnisotropy: number): ArcadeTextureSet {
  const created: THREE.CanvasTexture[] = [];

  const reg = (canvas: HTMLCanvasElement, srgb = true) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  let seed = 1994;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // 1. Classic 90s Blacklight Cosmic Arcade Carpet (1024x1024)
  const carpCan = document.createElement("canvas");
  carpCan.width = 1024;
  carpCan.height = 1024;
  const cp = carpCan.getContext("2d")!;
  cp.fillStyle = "#0b0817";
  cp.fillRect(0, 0, 1024, 1024);

  const carpBumpCan = document.createElement("canvas");
  carpBumpCan.width = 512;
  carpBumpCan.height = 512;
  const cb = carpBumpCan.getContext("2d")!;
  cb.fillStyle = "#707070";
  cb.fillRect(0, 0, 512, 512);

  // Subtle dark carpet weave grain & grime patches
  for (let i = 0; i < 4500; i++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    cp.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.22)";
    cp.fillRect(x, y, 4, 4);
    if (i < 2200) {
      cb.fillStyle = rand() > 0.5 ? "#8b8b8b" : "#555555";
      cb.fillRect(x * 0.5, y * 0.5, 3, 3);
    }
  }

  // Faded blacklight neon triangles, cyan squiggles, star bursts & Saturn rings
  const neonColors = [
    "rgba(56, 189, 248, 0.42)",
    "rgba(192, 132, 252, 0.38)",
    "rgba(244, 114, 182, 0.36)",
    "rgba(45, 212, 191, 0.34)",
  ];
  for (let m = 0; m < 120; m++) {
    const mx = 40 + rand() * 944;
    const my = 40 + rand() * 944;
    const col = neonColors[m % neonColors.length];
    cp.strokeStyle = col;
    cp.fillStyle = col;
    cp.lineWidth = 4;
    const shape = m % 4;
    if (shape === 0) {
      // 90s Zig-zag squiggle
      cp.beginPath();
      cp.moveTo(mx, my);
      cp.lineTo(mx + 14, my - 10);
      cp.lineTo(mx + 28, my + 8);
      cp.lineTo(mx + 42, my - 8);
      cp.stroke();
    } else if (shape === 1) {
      // Confetti triangle
      cp.beginPath();
      cp.moveTo(mx, my);
      cp.lineTo(mx + 22, my + 12);
      cp.lineTo(mx + 6, my + 28);
      cp.closePath();
      cp.fill();
    } else if (shape === 2) {
      // Orbit ring / planet dot
      cp.beginPath();
      cp.arc(mx, my, 12, 0, Math.PI * 2);
      cp.stroke();
      cp.beginPath();
      cp.ellipse(mx, my, 24, 7, 0.4, 0, Math.PI * 2);
      cp.stroke();
    } else {
      // Tiny twinkle cross star
      cp.fillRect(mx - 10, my - 2, 20, 4);
      cp.fillRect(mx - 2, my - 10, 4, 20);
    }
  }
  // Moody worn foot-traffic grime vignette
  for (let s = 0; s < 26; s++) {
    const x = rand() * 1024;
    const y = rand() * 1024;
    const r = 60 + rand() * 140;
    const rg = cp.createRadialGradient(x, y, 4, x, y, r);
    rg.addColorStop(0, "rgba(4, 3, 10, 0.45)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    cp.fillStyle = rg;
    cp.beginPath();
    cp.arc(x, y, r, 0, Math.PI * 2);
    cp.fill();
  }
  const carpetAlbedo = reg(carpCan, true);
  const carpetBump = reg(carpBumpCan, false);

  // 2. Ceiling Drop-Grid Tiles (512x512)
  const ceilCan = document.createElement("canvas");
  ceilCan.width = 512;
  ceilCan.height = 512;
  const cctx = ceilCan.getContext("2d")!;
  cctx.fillStyle = "#0e0c18";
  cctx.fillRect(0, 0, 512, 512);
  cctx.strokeStyle = "#1f1b33";
  cctx.lineWidth = 8;
  for (let gx = 0; gx < 512; gx += 128) {
    for (let gy = 0; gy < 512; gy += 128) {
      cctx.strokeRect(gx + 4, gy + 4, 120, 120);
      cctx.fillStyle = "rgba(255,255,255,0.02)";
      cctx.fillRect(gx + 14, gy + 14, 100, 100);
    }
  }
  const ceilingAlbedo = reg(ceilCan, true);

  // 3. Wall Bump Map (1024x1024)
  const wBumpCan = document.createElement("canvas");
  wBumpCan.width = 1024;
  wBumpCan.height = 1024;
  const wb = wBumpCan.getContext("2d")!;
  wb.fillStyle = "#777777";
  wb.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 256) {
    wb.strokeStyle = "#222222";
    wb.lineWidth = 8;
    wb.strokeRect(x + 4, 12, 248, 1000);
  }
  wb.fillStyle = "#bbbbbb";
  wb.fillRect(0, 680, 1024, 24);
  const wallBump = reg(wBumpCan, false);

  // 4. Main Arcade Wall (`arcade_wall`: faded dark teal-purple paneling + centered retro poster text)
  const wArcCan = document.createElement("canvas");
  wArcCan.width = 1024;
  wArcCan.height = 1024;
  const wa = wArcCan.getContext("2d")!;
  wa.fillStyle = "#121022";
  wa.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 256) {
    wa.strokeStyle = "#080712";
    wa.lineWidth = 8;
    wa.strokeRect(x + 6, 12, 244, 1000);
  }
  // Dual faded neon trim rails across lower wall
  wa.fillStyle = "#06b6d4";
  wa.fillRect(0, 680, 1024, 12);
  wa.fillStyle = "#c026d3";
  wa.fillRect(0, 706, 1024, 10);
  wa.fillStyle = "#0b0916";
  wa.fillRect(0, 716, 1024, 308);
  // Centered retro 90s placard cleanly padded away from corner pilasters
  wa.fillStyle = "rgba(7, 9, 20, 0.84)";
  wa.fillRect(216, 310, 592, 205);
  wa.strokeStyle = "rgba(56, 189, 248, 0.45)";
  wa.lineWidth = 5;
  wa.strokeRect(216, 310, 592, 205);
  wa.textAlign = "center";
  wa.fillStyle = "rgba(165, 243, 252, 0.72)";
  wa.font = "bold 46px monospace";
  wa.fillText("STARLIGHT ARCADE", 512, 392);
  wa.fillStyle = "rgba(232, 121, 249, 0.65)";
  wa.font = "bold 28px monospace";
  wa.fillText("CONDEMNED // SECTOR 404", 512, 448);
  wa.fillStyle = "rgba(148, 163, 184, 0.5)";
  wa.font = "bold 20px monospace";
  wa.fillText("CLOSED SINCE NOV 1994", 512, 488);
  wa.textAlign = "left";
  const wallArcadeAlbedo = reg(wArcCan, true);

  // 5. Checkerboard Hallway Wainscoting (`checker_hall`)
  const wChkCan = document.createElement("canvas");
  wChkCan.width = 1024;
  wChkCan.height = 1024;
  const wc = wChkCan.getContext("2d")!;
  wc.fillStyle = "#100e1e";
  wc.fillRect(0, 0, 1024, 1024);
  for (let x = 0; x < 1024; x += 256) {
    wc.strokeStyle = "#080612";
    wc.lineWidth = 8;
    wc.strokeRect(x + 6, 12, 244, 1000);
  }
  // 90s Checkerboard dado tiles
  const sq = 64;
  for (let rx = 0; rx < 1024; rx += sq) {
    for (let ry = 0; ry < 2; ry++) {
      const dark = ((rx / sq) + ry) % 2 === 0;
      wc.fillStyle = dark ? "#0c1424" : "#22d3ee";
      wc.fillRect(rx, 672 + ry * sq, sq, sq);
    }
  }
  wc.fillStyle = "rgba(7, 8, 16, 0.42)";
  wc.fillRect(0, 672, 1024, 128);
  wc.fillStyle = "#090812";
  wc.fillRect(0, 800, 1024, 224);
  const wallCheckerAlbedo = reg(wChkCan, true);

  // 6. Storefront Shuttered Door Backdrop (`storefront`)
  const wStoCan = document.createElement("canvas");
  wStoCan.width = 1024;
  wStoCan.height = 1024;
  const ws = wStoCan.getContext("2d")!;
  ws.fillStyle = "#080b14";
  ws.fillRect(0, 0, 1024, 1024);
  for (let y = 80; y < 980; y += 44) {
    ws.fillStyle = "#131929";
    ws.fillRect(140, y, 744, 28);
  }
  ws.textAlign = "center";
  ws.fillStyle = "rgba(56, 189, 248, 0.65)";
  ws.font = "bold 46px monospace";
  ws.fillText("EXIT SHUTTER // 404", 512, 495);
  ws.fillStyle = "rgba(148, 163, 184, 0.5)";
  ws.font = "bold 24px monospace";
  ws.fillText("COMPLETE 3 TASKS TO UNSEAL", 512, 545);
  const wallStorefrontAlbedo = reg(wStoCan, true);

  // 7. Screens, Marquees & Dust
  const crtNormalScreenTex = drawArcadeCrtScreen({
    title: "GALACTIC 94",
    subtitle: "HIGH SCORE: 404,990",
    footer: "INSERT 25¢ COIN",
    bgTop: "#091534",
    bgBot: "#040814",
    accent: "#38bdf8",
  });
  const crtCursedScreenTex = drawArcadeCrtScreen({
    title: "POLYBIUS",
    subtitle: "D0 N0T L00K AWAY",
    footer: "[ PRES E TO BANISH ]",
    bgTop: "#2b0630",
    bgBot: "#09020e",
    accent: "#e879f9",
    cursed: true,
  });
  const crtPurgedScreenTex = drawArcadeCrtScreen({
    title: "SIGNAL CLEAR",
    subtitle: "CURSE DISPELLED",
    footer: "[ LINK SYNCED ]",
    bgTop: "#042f26",
    bgBot: "#031b16",
    accent: "#34d399",
  });
  const fuseOfflineTex = drawArcadeCrtScreen({
    title: "POWER FAULT",
    subtitle: "AUX CIRCUIT TRIPPED",
    footer: "[ E TO FLIP BREAKER ]",
    bgTop: "#2c1104",
    bgBot: "#0e0602",
    accent: "#f59e0b",
    cursed: true,
  });
  const fuseOnlineTex = drawArcadeCrtScreen({
    title: "PURGED // OK",
    subtitle: "CABINET STABILIZED",
    footer: "[ LINK SYNCED ]",
    bgTop: "#042f26",
    bgBot: "#021814",
    accent: "#34d399",
  });
  const shooterOfflineTex = drawArcadeCrtScreen({
    title: "PHANTOM '94",
    subtitle: "5 GHOSTS DETECTED",
    footer: "[ E TO PLAY SHOOTER ]",
    bgTop: "#2c1104",
    bgBot: "#0e0602",
    accent: "#f59e0b",
    cursed: true,
  });
  const cabinetMarqueeTex = drawArcadeCrtScreen({
    title: "404 FEVER",
    subtitle: "★ 1994 EDITION ★",
    footer: "STARLIGHT AMUSEMENT",
    bgTop: "#1f0838",
    bgBot: "#0d0924",
    accent: "#22d3ee",
  });
  const clawMarqueeTex = drawArcadeCrtScreen({
    title: "SOUL CATCHER",
    subtitle: "25¢ PER TRY",
    footer: "PRIZE PARLOR",
    bgTop: "#09213c",
    bgBot: "#0d0821",
    accent: "#38bdf8",
  });
  const posterTex = drawArcadeCrtScreen({
    title: "MIDNIGHT",
    subtitle: "TOURNAMENT '94",
    footer: "PRIZE COUNTER ->",
    bgTop: "#26082c",
    bgBot: "#0a0718",
    accent: "#f472b6",
  });

  created.push(
    crtNormalScreenTex,
    crtCursedScreenTex,
    crtPurgedScreenTex,
    fuseOfflineTex,
    fuseOnlineTex,
    shooterOfflineTex,
    cabinetMarqueeTex,
    clawMarqueeTex,
    posterTex
  );

  // High-detail Swirling Cosmic Stargate Vortex Texture (100% crisp in Safari/Chrome!)
  const vorCan = document.createElement("canvas");
  vorCan.width = 512;
  vorCan.height = 512;
  const vx = vorCan.getContext("2d")!;
  const rgV = vx.createRadialGradient(256, 256, 12, 256, 256, 250);
  rgV.addColorStop(0, "#ffffff");
  rgV.addColorStop(0.18, "#67e8f9");
  rgV.addColorStop(0.45, "#06b6d4");
  rgV.addColorStop(0.75, "#9333ea");
  rgV.addColorStop(1, "#070316");
  vx.fillStyle = rgV;
  vx.beginPath();
  vx.arc(256, 256, 252, 0, Math.PI * 2);
  vx.fill();

  for (let arm = 0; arm < 7; arm++) {
    const baseAngle = (arm / 7) * Math.PI * 2;
    vx.strokeStyle = arm % 2 === 0 ? "rgba(224,242,254,0.68)" : "rgba(232,121,249,0.55)";
    vx.lineWidth = 10;
    vx.beginPath();
    for (let step = 0; step <= 48; step++) {
      const u = step / 48;
      const r = 18 + u * 224;
      const a = baseAngle + u * 3.8;
      const px = 256 + Math.cos(a) * r;
      const py = 256 + Math.sin(a) * r;
      if (step === 0) vx.moveTo(px, py);
      else vx.lineTo(px, py);
    }
    vx.stroke();
  }
  const portalVortexTex = new THREE.CanvasTexture(vorCan);
  portalVortexTex.colorSpace = THREE.SRGBColorSpace;
  portalVortexTex.needsUpdate = true;
  created.push(portalVortexTex);

  const dustCan = document.createElement("canvas");
  dustCan.width = 64;
  dustCan.height = 64;
  const dc = dustCan.getContext("2d")!;
  const dg = dc.createRadialGradient(32, 32, 1, 32, 32, 30);
  dg.addColorStop(0, "rgba(186, 230, 253, 0.92)");
  dg.addColorStop(0.4, "rgba(192, 132, 252, 0.35)");
  dg.addColorStop(1, "rgba(0,0,0,0)");
  dc.fillStyle = dg;
  dc.fillRect(0, 0, 64, 64);
  const dustTex = reg(dustCan, true);

  return {
    carpetAlbedo,
    carpetBump,
    ceilingAlbedo,
    wallArcadeAlbedo,
    wallCheckerAlbedo,
    wallStorefrontAlbedo,
    wallBump,
    cabinetMarqueeTex,
    clawMarqueeTex,
    crtNormalScreenTex,
    crtCursedScreenTex,
    crtPurgedScreenTex,
    fuseOfflineTex,
    fuseOnlineTex,
    shooterOfflineTex,
    posterTex,
    portalVortexTex,
    dustTex,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
