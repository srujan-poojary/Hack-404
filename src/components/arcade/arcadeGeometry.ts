import * as THREE from "three";
import {
  ARCADE_CEILING_H,
  ARCADE_EXIT_POS,
  ARCADE_HERO_MACHINES,
  ARCADE_MAX_X,
  ARCADE_MAX_Z,
  ARCADE_MIN_X,
  ARCADE_MIN_Z,
  ARCADE_ROOM_D,
  ARCADE_ROOM_W,
  DEAD_CABINET_POSITIONS,
  PRIZE_DESK,
  ROOM_PILLARS,
} from "./arcadeLayout";
import { ArcadeTextureSet } from "./arcadeTextures";
import { createFppHandsRig, FppHandsRig } from "../bunker/bunkerGeometry";

export { createFppHandsRig };
export type { FppHandsRig };

export interface ArcadeRoomHandles {
  conduitMats: THREE.MeshBasicMaterial[];
  pillarRings: THREE.MeshBasicMaterial[];
  exitPortal: {
    vortexDisc: THREE.Mesh;
    vortexMat: THREE.MeshBasicMaterial;
    backDiscMat: THREE.MeshBasicMaterial;
    coreStar: THREE.Mesh;
    outerRing: THREE.Mesh;
    innerRing: THREE.Mesh;
    gyroRing: THREE.Mesh;
    swirlPoints: THREE.Points;
    swirlMat: THREE.PointsMaterial;
    lockBars: THREE.MeshBasicMaterial[];
    light: THREE.PointLight;
  };
  machines: {
    claw: {
      spot: THREE.SpotLight;
      beamMat: THREE.MeshBasicMaterial;
      poolMat: THREE.MeshBasicMaterial;
      craneArm: THREE.Group;
      ghostGroup: THREE.Group;
      eyeMat: THREE.MeshBasicMaterial;
      tokenMesh: THREE.Mesh;
      marqueeMat: THREE.MeshBasicMaterial;
    };
    polybius: {
      group: THREE.Group;
      spot: THREE.SpotLight;
      beamMat: THREE.MeshBasicMaterial;
      poolMat: THREE.MeshBasicMaterial;
      screenMat: THREE.MeshBasicMaterial;
      staticCubes: THREE.Mesh[];
    };
    shooter: {
      spot: THREE.SpotLight;
      beamMat: THREE.MeshBasicMaterial;
      poolMat: THREE.MeshBasicMaterial;
      screenMat: THREE.MeshBasicMaterial;
    };
  };
  dustPoints: THREE.Points;
  dispose: () => void;
}

/**
 * Constructs the single cavernous dark 1994 Haunted Arcade hall, silhouette
 * dead cabinets, central prize booth, and 3 distinct illuminated hero machines.
 */
export function buildOpenArcadeScene(
  scene: THREE.Scene,
  textures: ArcadeTextureSet
): ArcadeRoomHandles {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const woodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x130f1e,
      roughness: 0.78,
      metalness: 0.18,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161426,
      roughness: 0.68,
      metalness: 0.36,
    })
  );
  const deadScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x070a0f,
      roughness: 0.35,
      metalness: 0.45,
    })
  );

  // 1. Wide Continuous 90s Cosmic Blacklight Carpet & Drop Ceiling
  const carpMap = textures.carpetAlbedo.clone();
  carpMap.repeat.set(ARCADE_ROOM_W / 4.5, ARCADE_ROOM_D / 4.5);
  carpMap.needsUpdate = true;

  const carpBump = textures.carpetBump.clone();
  carpBump.repeat.set(ARCADE_ROOM_W / 4.5, ARCADE_ROOM_D / 4.5);
  carpBump.needsUpdate = true;

  const floor = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ARCADE_ROOM_W, ARCADE_ROOM_D)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: carpMap,
        bumpMap: carpBump,
        bumpScale: 0.025,
        roughness: 0.86,
        metalness: 0.06,
      })
    )
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (ARCADE_MIN_Z + ARCADE_MAX_Z) / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  const ceilMap = textures.ceilingAlbedo.clone();
  ceilMap.repeat.set(ARCADE_ROOM_W / 4.5, ARCADE_ROOM_D / 4.5);
  ceilMap.needsUpdate = true;

  const ceil = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(ARCADE_ROOM_W, ARCADE_ROOM_D)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: ceilMap,
        roughness: 0.8,
        metalness: 0.18,
      })
    )
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, ARCADE_CEILING_H, (ARCADE_MIN_Z + ARCADE_MAX_Z) / 2);
  scene.add(ceil);

  // Perimeter Dark Arcade Walls
  const addPerimeterWall = (
    x: number,
    z: number,
    w: number,
    d: number,
    rep: number,
    tex: THREE.CanvasTexture
  ) => {
    const mTex = tex.clone();
    mTex.repeat.set(rep, 1);
    mTex.needsUpdate = true;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        map: mTex,
        roughness: 0.78,
        metalness: 0.22,
      })
    );
    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w, ARCADE_CEILING_H, d)),
      mat
    );
    mesh.position.set(x, ARCADE_CEILING_H / 2, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };

  const centerZ = (ARCADE_MIN_Z + ARCADE_MAX_Z) / 2;
  addPerimeterWall(0, ARCADE_MIN_Z - 0.2, ARCADE_ROOM_W, 0.4, 7, textures.wallArcadeAlbedo);
  addPerimeterWall(0, ARCADE_MAX_Z + 0.2, ARCADE_ROOM_W, 0.4, 7, textures.wallCheckerAlbedo);
  addPerimeterWall(ARCADE_MIN_X - 0.2, centerZ, 0.4, ARCADE_ROOM_D, 7, textures.wallCheckerAlbedo);
  addPerimeterWall(ARCADE_MAX_X + 0.2, centerZ, 0.4, ARCADE_ROOM_D, 7, textures.wallArcadeAlbedo);

  // Neon Wall Marquee Sign high on North Wall ("STARLIGHT ARCADE '94")
  const signMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(8.5, 2.2)),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.cabinetMarqueeTex }))
  );
  signMesh.position.set(0, 3.65, ARCADE_MIN_Z + 0.05);
  scene.add(signMesh);

  // Structural Parlor Columns with dim Neon Collars
  const pillarRings: THREE.MeshBasicMaterial[] = [];
  ROOM_PILLARS.forEach((p, idx) => {
    const col = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.75, ARCADE_CEILING_H, 0.75)),
      darkMetalMat
    );
    col.position.set(p.x, ARCADE_CEILING_H / 2, p.z);
    col.castShadow = true;
    scene.add(col);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x1e3a5f : 0x4c1d95,
      })
    );
    pillarRings.push(ringMat);
    const collar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.82, 0.12, 0.82)),
      ringMat
    );
    collar.position.set(p.x, 3.6, p.z);
    scene.add(collar);
  });

  // Abandoned Prize Booth Counter on West Wall
  const counterBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PRIZE_DESK.halfW * 2, 1.05, PRIZE_DESK.halfD * 2)),
    woodDarkMat
  );
  counterBase.position.set(PRIZE_DESK.x, 0.525, PRIZE_DESK.z);
  scene.add(counterBase);

  const counterTop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(PRIZE_DESK.halfW * 2 + 0.2, 0.08, PRIZE_DESK.halfD * 2 + 0.2)),
    darkMetalMat
  );
  counterTop.position.set(PRIZE_DESK.x, 1.08, PRIZE_DESK.z);
  scene.add(counterTop);

  // 2. Rows of Dead, Unpowered 1994 Arcade Cabinets (Moody Shadow Silhouettes)
  const deadCabGeo = trackGeo(new THREE.BoxGeometry(0.88, 2.05, 0.82));
  const deadScrGeo = trackGeo(new THREE.PlaneGeometry(0.66, 0.54));
  const stoolStemGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.16, 0.58, 8));
  const stoolSeatGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 12));

  DEAD_CABINET_POSITIONS.forEach((pos, idx) => {
    const g = new THREE.Group();
    g.position.set(pos.x, 0, pos.z);
    g.rotation.y = pos.rotY;

    const body = new THREE.Mesh(deadCabGeo, woodDarkMat);
    body.position.y = 1.025;
    body.castShadow = true;
    g.add(body);

    const crt = new THREE.Mesh(deadScrGeo, deadScreenMat);
    crt.position.set(0, 1.38, 0.42);
    crt.rotation.x = -0.22;
    g.add(crt);

    // Occasional abandoned tilted arcade stool beside cabinet
    if (idx % 3 === 0) {
      const stool = new THREE.Group();
      stool.position.set(0.2, 0, 1.05);
      stool.rotation.z = idx % 2 === 0 ? 0.14 : -0.18;
      const stem = new THREE.Mesh(stoolStemGeo, darkMetalMat);
      stem.position.y = 0.29;
      const seat = new THREE.Mesh(stoolSeatGeo, woodDarkMat);
      seat.position.y = 0.6;
      stool.add(stem, seat);
      g.add(stool);
    }

    scene.add(g);
  });

  // 3. Three Neon Power Cable Conduits running across the Carpet from Each Hero Machine -> Exit Portal
  const conduitColors = [0x164e63, 0x581c87, 0x78350f];
  const conduitPaths = [
    [new THREE.Vector3(-10.2, 0.025, -4.8), new THREE.Vector3(-5.0, 0.025, 4.5), new THREE.Vector3(-0.7, 0.025, 11.8)],
    [new THREE.Vector3(0, 0.025, -11.6), new THREE.Vector3(0, 0.025, 2.0), new THREE.Vector3(0, 0.025, 11.8)],
    [new THREE.Vector3(10.2, 0.025, -4.8), new THREE.Vector3(5.0, 0.025, 4.5), new THREE.Vector3(0.7, 0.025, 11.8)],
  ];
  const conduitMats: THREE.MeshBasicMaterial[] = conduitPaths.map((pts, idx) => {
    const cMat = trackMat(
      new THREE.MeshBasicMaterial({ color: conduitColors[idx] })
    );
    const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.25);
    scene.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 32, 0.045, 6, false)),
        cMat
      )
    );
    return cMat;
  });

  // Helper to build overhead Volumetric Spotlight + Soft Light Cone + Carpet Glow Halo
  const addMachineBeaconLight = (x: number, z: number, color: number) => {
    const spot = new THREE.SpotLight(color, 34, 15, Math.PI / 4.5, 0.85, 1.35);
    spot.position.set(x, ARCADE_CEILING_H - 0.15, z);
    spot.target.position.set(x, 0, z);
    spot.castShadow = true;
    scene.add(spot, spot.target);

    // Very soft hazy dust shaft (`opacity: 0.07` avoids heavy geometric cones!)
    const beamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.075,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const beam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.35, 2.35, ARCADE_CEILING_H - 0.2, 20, 1, true)),
      beamMat
    );
    beam.position.set(x, ARCADE_CEILING_H / 2, z);
    scene.add(beam);

    // Soft Carpet Color Pool
    const poolMat = trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const pool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.6, 32)), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.02, z);
    scene.add(pool);

    // Subtle overhead bulb ring
    const lamp = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 16)),
      trackMat(new THREE.MeshBasicMaterial({ color }))
    );
    lamp.position.set(x, ARCADE_CEILING_H - 0.06, z);
    scene.add(lamp);

    return { spot, beamMat, poolMat };
  };

  // =========================================================================
  // HERO MACHINE 1 (LEFT CYAN POOL): SOUL CATCHER CLAW MACHINE
  // =========================================================================
  const m1 = ARCADE_HERO_MACHINES[0];
  const l1 = addMachineBeaconLight(m1.x, m1.z, m1.accentHex);

  const clawGroup = new THREE.Group();
  clawGroup.position.set(m1.x, 0, m1.z);
  clawGroup.rotation.y = m1.rotY;

  const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.96, 1.75)), woodDarkMat);
  cBase.position.y = 0.48;
  clawGroup.add(cBase);

  const cTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.42, 1.8)), darkMetalMat);
  cTop.position.y = 2.9;
  clawGroup.add(cTop);

  const cMarqMat = trackMat(new THREE.MeshBasicMaterial({ map: textures.clawMarqueeTex }));
  const cMarq = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.5, 0.34)), cMarqMat);
  cMarq.position.set(0, 2.9, 0.91);
  clawGroup.add(cMarq);

  [
    [-0.82, -0.82],
    [0.82, -0.82],
    [-0.82, 0.82],
    [0.82, 0.82],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 1.72, 0.09)), darkMetalMat);
    post.position.set(px, 1.82, pz);
    clawGroup.add(post);
  });

  const cGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.64, 1.7, 1.64)),
    trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        emissive: 0x0e7490,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    )
  );
  cGlass.position.y = 1.82;
  clawGroup.add(cGlass);

  const craneArm = new THREE.Group();
  craneArm.position.set(0, 2.52, 0);
  const cCable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6)), darkMetalMat);
  cCable.position.y = -0.3;
  craneArm.add(cCable);
  for (let p = 0; p < 3; p++) {
    const a = (p * Math.PI * 2) / 3;
    const prong = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.26, 0.04)), darkMetalMat);
    prong.position.set(Math.cos(a) * 0.16, -0.64, Math.sin(a) * 0.16);
    prong.rotation.z = Math.cos(a) * -0.4;
    prong.rotation.x = Math.sin(a) * 0.4;
    craneArm.add(prong);
  }
  clawGroup.add(craneArm);

  const tokenMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15 }))
  );
  tokenMesh.rotation.z = Math.PI / 2;
  tokenMesh.position.set(0, 1.25, 0.3);
  clawGroup.add(tokenMesh);

  const ghostGroup = new THREE.Group();
  ghostGroup.position.set(0, 1.48, -0.2);
  const ghostMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, wireframe: true, transparent: true, opacity: 0.72 })
  );
  const gBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.3, 0.8, 8, 2, true)), ghostMat);
  const gHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 10, 10)), ghostMat);
  gHead.position.y = 0.52;
  ghostGroup.add(gBody, gHead);

  const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  [-0.07, 0.07].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), eyeMat);
    eye.position.set(ex, 0.54, 0.16);
    ghostGroup.add(eye);
  });
  clawGroup.add(ghostGroup);
  scene.add(clawGroup);

  // =========================================================================
  // HERO MACHINE 2 (CENTER MAGENTA POOL): CURSED POLYBIUS CRT CABINET
  // =========================================================================
  const m2 = ARCADE_HERO_MACHINES[1];
  const l2 = addMachineBeaconLight(m2.x, m2.z, m2.accentHex);

  const polyGroup = new THREE.Group();
  polyGroup.position.set(m2.x, 0, m2.z);
  polyGroup.rotation.y = m2.rotY;

  const pBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 2.48, 0.92)), darkMetalMat);
  pBody.position.y = 1.24;
  polyGroup.add(pBody);

  const polyScrMat = trackMat(new THREE.MeshBasicMaterial({ map: textures.crtCursedScreenTex }));
  const pScr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 0.86)), polyScrMat);
  pScr.position.set(0, 1.56, 0.47);
  pScr.rotation.x = -0.16;
  polyGroup.add(pScr);

  const pMarq = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.98, 0.3)),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.cabinetMarqueeTex }))
  );
  pMarq.position.set(0, 2.22, 0.47);
  polyGroup.add(pMarq);
  scene.add(polyGroup);

  const staticCubes: THREE.Mesh[] = [];
  const staticCubeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xe879f9, wireframe: true, transparent: true, opacity: 0.72 })
  );
  for (let sc = 0; sc < 6; sc++) {
    const c = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.28)), staticCubeMat);
    c.position.set(m2.x + Math.cos(sc) * 1.4, 1.5 + (sc % 2) * 0.5, m2.z + Math.sin(sc) * 1.4);
    scene.add(c);
    staticCubes.push(c);
  }

  // =========================================================================
  // HERO MACHINE 3 (RIGHT AMBER POOL): PHANTOM BLASTER LIGHT-GUN CABINET
  // =========================================================================
  const m3 = ARCADE_HERO_MACHINES[2];
  const l3 = addMachineBeaconLight(m3.x, m3.z, m3.accentHex);

  const shooterGroup = new THREE.Group();
  shooterGroup.position.set(m3.x, 0, m3.z);
  shooterGroup.rotation.y = m3.rotY;

  const sBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.35, 2.38, 0.96)), woodDarkMat);
  sBody.position.y = 1.19;
  shooterGroup.add(sBody);

  const shooterScrMat = trackMat(new THREE.MeshBasicMaterial({ map: textures.shooterOfflineTex }));
  const sScr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.06, 0.86)), shooterScrMat);
  sScr.position.set(0, 1.54, 0.49);
  sScr.rotation.x = -0.15;
  shooterGroup.add(sScr);

  const sGunDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.12, 0.46)), darkMetalMat);
  sGunDeck.position.set(0, 1.04, 0.48);
  shooterGroup.add(sGunDeck);

  [-0.3, 0.3].forEach((gx) => {
    const gun = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.14, 0.36)), darkMetalMat);
    gun.position.set(gx, 1.18, 0.56);
    gun.rotation.x = 0.25;
    shooterGroup.add(gun);
  });
  scene.add(shooterGroup);

  // =========================================================================
  // 4. OUT-OF-WORLD INTERDIMENSIONAL PORTAL (`ARCADE_EXIT_POS` at `z = 12.6`)
  // =========================================================================
  const exitGroup = new THREE.Group();
  exitGroup.position.set(ARCADE_EXIT_POS.x, 0, ARCADE_EXIT_POS.z);

  const dais1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.35, 0.14, 8)), darkMetalMat);
  dais1.position.y = 0.07;
  exitGroup.add(dais1);

  [-1.75, 1.75].forEach((px) => {
    const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 3.25, 0.75)), darkMetalMat);
    pylon.position.set(px, 1.62, 0);
    exitGroup.add(pylon);
  });

  const frameRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.52, 0.17, 12, 36)), darkMetalMat);
  frameRing.position.y = 1.75;
  exitGroup.add(frameRing);

  const outerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.36, 0.05, 8, 36)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xe879f9 }))
  );
  outerRing.position.y = 1.75;
  exitGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.16, 0.035, 8, 36)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }))
  );
  innerRing.position.y = 1.75;
  exitGroup.add(innerRing);

  // Extra 3D tumbling cosmic gyroscope torus hoop inside Portal
  const gyroRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.95, 0.032, 8, 32)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x67e8f9 }))
  );
  gyroRing.position.y = 1.75;
  exitGroup.add(gyroRing);

  const lockBars: THREE.MeshBasicMaterial[] = [-0.55, 0, 0.55].map((lx) => {
    const m = trackMat(new THREE.MeshBasicMaterial({ color: 0x6b21a8 }));
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.24)), m);
    bar.position.set(lx, 3.42, 0);
    exitGroup.add(bar);
    return m;
  });

  // Opaque deep cosmic event horizon disc (prevents checkerboard wall bleed-through!)
  const backDiscMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x050214,
      side: THREE.DoubleSide,
    })
  );
  const backDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.34, 48)), backDiscMat);
  backDisc.position.set(0, 1.75, 0.02);
  exitGroup.add(backDisc);

  // Vivid rotating Spiral Galaxy Texture layer (guaranteed 100% crisp in Safari/Chrome!)
  const vortexMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.portalVortexTex,
      color: 0x4c1d95,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const vortexDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.32, 48)), vortexMat);
  vortexDisc.position.set(0, 1.75, -0.02);
  exitGroup.add(vortexDisc);

  // Glowing floating central singularity core star
  const coreStar = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.28, 1)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x67e8f9, wireframe: true }))
  );
  coreStar.position.set(0, 1.75, -0.1);
  exitGroup.add(coreStar);

  // Orbiting Stargate energy sparks drawn into vortex
  const swirlCount = 140;
  const swirlPos = new Float32Array(swirlCount * 3);
  for (let s = 0; s < swirlCount; s++) {
    const ang = (s / swirlCount) * Math.PI * 2 * 5;
    const rad = 0.22 + ((s % 25) / 25) * 1.05;
    swirlPos[s * 3] = Math.cos(ang) * rad;
    swirlPos[s * 3 + 1] = 1.75 + Math.sin(ang) * rad;
    swirlPos[s * 3 + 2] = (Math.random() - 0.5) * 0.45;
  }
  const swirlGeo = trackGeo(new THREE.BufferGeometry());
  swirlGeo.setAttribute("position", new THREE.BufferAttribute(swirlPos, 3));
  const swirlMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.09,
      map: textures.dustTex,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const swirlPoints = new THREE.Points(swirlGeo, swirlMat);
  exitGroup.add(swirlPoints);

  const portalLight = new THREE.PointLight(0xe879f9, 5.5, 12);
  portalLight.position.set(0, 1.85, -1.3);
  exitGroup.add(portalLight);
  scene.add(exitGroup);

  // 5. Floating Dust Motes in the Parlor Darkness
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * ARCADE_ROOM_W;
    dustPos[i * 3 + 1] = 0.25 + Math.random() * (ARCADE_CEILING_H - 0.5);
    dustPos[i * 3 + 2] = ARCADE_MIN_Z + Math.random() * ARCADE_ROOM_D;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.11,
      map: textures.dustTex,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  return {
    conduitMats,
    pillarRings,
    exitPortal: {
      vortexDisc,
      vortexMat,
      backDiscMat,
      coreStar,
      outerRing,
      innerRing,
      gyroRing,
      swirlPoints,
      swirlMat,
      lockBars,
      light: portalLight,
    },
    machines: {
      claw: {
        spot: l1.spot,
        beamMat: l1.beamMat,
        poolMat: l1.poolMat,
        craneArm,
        ghostGroup,
        eyeMat,
        tokenMesh,
        marqueeMat: cMarqMat,
      },
      polybius: {
        group: polyGroup,
        spot: l2.spot,
        beamMat: l2.beamMat,
        poolMat: l2.poolMat,
        screenMat: polyScrMat,
        staticCubes,
      },
      shooter: {
        spot: l3.spot,
        beamMat: l3.beamMat,
        poolMat: l3.poolMat,
        screenMat: shooterScrMat,
      },
    },
    dustPoints,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      carpMap.dispose();
      carpBump.dispose();
      ceilMap.dispose();
    },
  };
}
