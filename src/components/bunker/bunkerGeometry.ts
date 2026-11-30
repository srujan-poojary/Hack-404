import * as THREE from "three";
import {
  BUNKER_ARCHWAYS,
  BUNKER_CELLS,
  BUNKER_PILASTERS,
  BUNKER_WALLS,
  CEILING_HEIGHT,
  CELL_SIZE,
  PORTAL_CONDUITS,
  PORTAL_POS,
  SERVER_NODES,
  hasCellAt,
} from "./bunkerLayout";
import {
  BunkerTextureSet,
  createConsoleScreenTexture,
} from "./bunkerTextures";

export interface FppHandsRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
}

export interface ServerObjectHandle {
  id: number;
  group: THREE.Group;
  screenMat: THREE.MeshBasicMaterial;
  offlineTex: THREE.CanvasTexture;
  onlineTex: THREE.CanvasTexture;
  beaconLight: THREE.PointLight;
  ledStripMat: THREE.MeshBasicMaterial;
  leverHandle: THREE.Mesh;
  dispose: () => void;
}

export interface FlickerLightHandle {
  light: THREE.PointLight;
  emissiveMat: THREE.MeshBasicMaterial;
  baseIntensity: number;
  seed: number;
  flickerSpeed: number;
}

export interface FloatingDebrisItem {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  rotVel: THREE.Vector3;
  bobSpeed: number;
  phase: number;
}

export interface BunkerSceneHandles {
  servers: ServerObjectHandle[];
  flickerLights: FlickerLightHandle[];
  conduitMats: THREE.MeshBasicMaterial[];
  portal: {
    shaderMat: THREE.ShaderMaterial;
    outerRing: THREE.Mesh;
    innerRing: THREE.Mesh;
    chevronMats: THREE.MeshBasicMaterial[];
    wingLockMats: THREE.MeshBasicMaterial[];
    light: THREE.PointLight;
  };
  wingAlpha: {
    turbineRotor: THREE.Group;
    specimenGroup: THREE.Group;
    specimenMat: THREE.MeshBasicMaterial;
    mistRings: THREE.Mesh[];
    cryoLight: THREE.PointLight;
  };
  wingBeta: {
    coreMesh: THREE.Mesh;
    coreGyros: THREE.Mesh[];
    debris: FloatingDebrisItem[];
    boltLines: THREE.Line[];
    reactorLight: THREE.PointLight;
  };
  wingGamma: {
    laserGroup: THREE.Group;
    laserMats: THREE.MeshBasicMaterial[];
    wraithGroup: THREE.Group;
    wraithMat: THREE.MeshBasicMaterial;
    eyeMat: THREE.MeshBasicMaterial;
    rackLeds: THREE.MeshBasicMaterial[];
  };
  dustPoints: THREE.Points;
  dispose: () => void;
}

const PORTAL_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_FRAGMENT_SHADER = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uActive;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;

    float angle = atan(p.y, p.x);
    float swirl = angle + (1.0 - r) * 5.2 - uTime * (1.2 + uActive * 2.8);

    float n1 = noise(vec2(cos(swirl) * 2.6, sin(swirl) * 2.6) + r * 4.0 - uTime * 1.4);
    float n2 = noise(p * 6.0 + vec2(uTime * 0.9, -uTime * 0.7));
    float ripple = sin(r * 18.0 - uTime * (2.5 + uActive * 4.5) + n1 * 4.0) * 0.5 + 0.5;

    // Dormant dark haunted crimson static vs Activated Cyan/Emerald Quantum Horizon
    vec3 dormantCol = mix(vec3(0.04, 0.02, 0.03), vec3(0.55, 0.08, 0.12), ripple * n1 * 0.65);
    dormantCol += vec3(0.25, 0.04, 0.06) * smoothstep(0.84, 1.0, r);

    vec3 activeDeep = vec3(0.02, 0.22, 0.36);
    vec3 activeBright = vec3(0.18, 0.92, 0.88);
    vec3 activeCore = vec3(0.85, 1.0, 0.98);
    vec3 activeCol = mix(activeDeep, activeBright, n1 * 0.65 + ripple * 0.35);
    activeCol = mix(activeCol, activeCore, smoothstep(0.42, 0.0, r) + smoothstep(0.75, 0.98, n2) * 0.55);
    activeCol += vec3(0.35, 0.95, 1.0) * smoothstep(0.82, 1.0, r) * 0.85;

    vec3 finalCol = mix(dormantCol, activeCol, uActive);
    float edgeFade = smoothstep(1.0, 0.92, r);
    float alpha = edgeFade;

    gl_FragColor = vec4(finalCol, alpha);
  }
`;

/**
 * Builds dark matte carbon-kevlar tactical combat gloves/arms for strict FPP view.
 * Symmetrical soft fill keeps both hands balanced against haunted facility lighting.
 */
export function createFppHandsRig(brighterViewmodel = false): FppHandsRig {
  const root = new THREE.Group();

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: brighterViewmodel ? 0x263140 : 0x1a212b,
    roughness: 0.78,
    metalness: 0.2,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: brighterViewmodel ? 0x161d26 : 0x0e1319,
    roughness: 0.62,
    metalness: 0.28,
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    color: brighterViewmodel ? 0x7c8ea6 : 0x556478,
    roughness: 0.34,
    metalness: 0.85,
  });
  const armorPlateMat = new THREE.MeshStandardMaterial({
    color: brighterViewmodel ? 0x3b485b : 0x26303d,
    roughness: 0.44,
    metalness: 0.62,
  });
  const kevlarMat = new THREE.MeshStandardMaterial({
    color: brighterViewmodel ? 0x222934 : 0x161b22,
    roughness: 0.68,
    metalness: 0.24,
  });
  const knuckleJointMat = new THREE.MeshStandardMaterial({
    color: brighterViewmodel ? 0x526278 : 0x3a495c,
    roughness: 0.38,
    metalness: 0.72,
  });

  // Balanced cool-slate front-overhead fill so gloved arms & articulated knuckles remain clearly readable
  const handFill = new THREE.PointLight(
    0xbae6fd,
    brighterViewmodel ? 1.65 : 0.7,
    2.0
  );
  handFill.position.set(0, 0.22, -0.05);
  root.add(handFill);

  const buildArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.054, 0.068, 0.38, 12),
      sleeveMat
    );
    forearm.rotation.x = Math.PI / 2;
    forearm.position.set(0, 0, 0.14);
    arm.add(forearm);

    [-0.01, 0.09].forEach((zOff, idx) => {
      const strap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06 + idx * 0.005, 0.062 + idx * 0.005, 0.025, 12),
        strapMat
      );
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 0, zOff);
      arm.add(strap);

      const buckle = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.02, 0.03),
        buckleMat
      );
      buckle.position.set(side * -0.048, 0.025, zOff);
      arm.add(buckle);
    });

    if (side === -1) {
      const wristPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.008, 0.048),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
      );
      wristPanel.position.set(0.022, 0.052, 0.02);
      arm.add(wristPanel);
    }

    const handGroup = new THREE.Group();
    handGroup.position.set(0, 0.004, -0.062);

    const palm = new THREE.Mesh(
      new THREE.BoxGeometry(0.084, 0.034, 0.098),
      kevlarMat
    );
    handGroup.add(palm);

    const armorPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.014, 0.074),
      armorPlateMat
    );
    armorPlate.position.set(0, 0.019, 0.005);
    handGroup.add(armorPlate);

    for (let k = -1.5; k <= 1.5; k += 1) {
      const stud = new THREE.Mesh(
        new THREE.BoxGeometry(0.013, 0.011, 0.015),
        knuckleJointMat
      );
      stud.position.set(k * 0.019, 0.021, -0.041);
      handGroup.add(stud);
    }

    // Thumb
    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(side * -0.043, -0.004, -0.018);
    thumbPivot.rotation.set(0.18, side * 0.42, side * -0.35);
    const thumbSeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0095, 0.0115, 0.044, 8),
      kevlarMat
    );
    thumbSeg.rotation.x = Math.PI / 2;
    thumbSeg.position.z = -0.022;
    const thumbArmor = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.012, 0.028),
      knuckleJointMat
    );
    thumbArmor.position.set(0, 0.006, -0.028);
    thumbPivot.add(thumbSeg, thumbArmor);
    handGroup.add(thumbPivot);

    // 4 Tapered tactical fingers with armored dorsal phalanx guards
    const fingerSpecs = [
      { x: side * -0.029, len: 0.046, curl: side === -1 ? 0.28 : 0.42 },
      { x: side * -0.009, len: 0.052, curl: 0.56 },
      { x: side * 0.011, len: 0.048, curl: 0.64 },
      { x: side * 0.03, len: 0.038, curl: 0.72 },
    ];

    fingerSpecs.forEach((f) => {
      const fPivot = new THREE.Group();
      fPivot.position.set(f.x, 0.001, -0.048);
      fPivot.rotation.x = -f.curl;

      const seg1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0085, 0.0105, f.len * 0.65, 8),
        kevlarMat
      );
      seg1.rotation.x = Math.PI / 2;
      seg1.position.z = -f.len * 0.34;

      const plate1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.015, 0.009, f.len * 0.45),
        armorPlateMat
      );
      plate1.position.set(0, 0.008, -f.len * 0.3);

      const seg2Pivot = new THREE.Group();
      seg2Pivot.position.set(0, 0, -f.len * 0.66);
      seg2Pivot.rotation.x = -0.48;
      const seg2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.007, 0.0085, f.len * 0.45, 8),
        knuckleJointMat
      );
      seg2.rotation.x = Math.PI / 2;
      seg2.position.z = -f.len * 0.22;
      seg2Pivot.add(seg2);

      fPivot.add(seg1, plate1, seg2Pivot);
      handGroup.add(fPivot);
    });

    arm.add(handGroup);
    return arm;
  };

  const leftArm = buildArm(-1);
  leftArm.position.set(-0.27, -0.22, -0.35);
  leftArm.rotation.set(0.14, -0.22, -0.18);

  const rightArm = buildArm(1);
  rightArm.position.set(0.27, -0.23, -0.35);
  rightArm.rotation.set(0.1, 0.24, 0.16);

  root.add(leftArm, rightArm);
  return { root, leftArm, rightArm };
}

function createCorridorKioskArray(
  x: number,
  z: number,
  rotY: number,
  screenTex: THREE.CanvasTexture,
  chassisMat: THREE.MeshStandardMaterial
): THREE.Group {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;

  const col = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 3.25, 0.3),
    chassisMat
  );
  col.position.y = 1.625;
  col.castShadow = true;
  col.receiveShadow = true;
  grp.add(col);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 1.5),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screen.position.set(0, 1.75, 0.155);
  grp.add(screen);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  [-0.95, 0.95].forEach((lx) => {
    for (let row = 0; row < 4; row++) {
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.055, 0.04),
        ledMat
      );
      slit.position.set(lx, 1.32 + row * 0.34, 0.04);
      grp.add(slit);
    }
  });

  return grp;
}

/**
 * Constructs the full glitch-free grid facility, custom GLSL Stargate Return Portal,
 * floor power conduits, and all 3 unique wing anomaly setpieces.
 */
export function buildBunkerSceneGeometry(
  scene: THREE.Scene,
  textures: BunkerTextureSet
): BunkerSceneHandles {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const chassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b232d,
      roughness: 0.45,
      metalness: 0.72,
    })
  );
  const darkRibMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10151c,
      roughness: 0.52,
      metalness: 0.65,
    })
  );
  const pilasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x141a22,
      roughness: 0.42,
      metalness: 0.78,
    })
  );
  const hazardYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.55,
      metalness: 0.35,
    })
  );
  const railSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.26,
      metalness: 0.88,
    })
  );

  // Per-tile Floors, Ceilings, and Corridor Floor Rails (strictly clipped inside corridor tiles)
  const tileFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.floorAlbedo,
      bumpMap: textures.floorBump,
      bumpScale: 0.03,
      roughness: 0.44,
      metalness: 0.66,
    })
  );
  const tileCeilMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.ceilingAlbedo,
      roughness: 0.62,
      metalness: 0.56,
    })
  );

  const floorGeo = trackGeo(new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE));
  const railStraightGeo = trackGeo(
    new THREE.BoxGeometry(0.08, 0.035, CELL_SIZE - 0.1)
  );
  const railCrossGeo = trackGeo(
    new THREE.BoxGeometry(CELL_SIZE - 0.1, 0.035, 0.08)
  );

  BUNKER_CELLS.forEach((cell) => {
    const cx = cell.gx * CELL_SIZE;
    const cz = cell.gz * CELL_SIZE;

    const floor = new THREE.Mesh(floorGeo, tileFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, cz);
    floor.receiveShadow = true;
    scene.add(floor);

    const ceil = new THREE.Mesh(floorGeo, tileCeilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(cx, CEILING_HEIGHT, cz);
    scene.add(ceil);

    // Keep twin rails strictly inside corridor tiles & aligned with connected neighbors
    if (cell.kind === "corridor") {
      const hasN = hasCellAt(cell.gx, cell.gz - 1);
      const hasS = hasCellAt(cell.gx, cell.gz + 1);
      const hasE = hasCellAt(cell.gx + 1, cell.gz);
      const hasW = hasCellAt(cell.gx - 1, cell.gz);

      if (hasN && hasS && !hasE && !hasW) {
        [-0.58, 0.58].forEach((ox) => {
          const r = new THREE.Mesh(railStraightGeo, railSteelMat);
          r.position.set(cx + ox, 0.018, cz);
          scene.add(r);
        });
      } else if (hasE && hasW && !hasN && !hasS) {
        [-0.58, 0.58].forEach((oz) => {
          const r = new THREE.Mesh(railCrossGeo, railSteelMat);
          r.position.set(cx, 0.018, cz + oz);
          scene.add(r);
        });
      }

      // Angled octagonal ceiling trusses inside corridors
      const rib = new THREE.Group();
      rib.position.set(cx, 0, cz);
      if (hasE && hasW && !hasN && !hasS) rib.rotation.y = Math.PI / 2;

      [-CELL_SIZE / 2 + 0.25, CELL_SIZE / 2 - 0.25].forEach((sideX) => {
        const knee = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.24, 0.96, 0.28)),
          darkRibMat
        );
        knee.position.set(
          sideX > 0 ? sideX - 0.2 : sideX + 0.2,
          CEILING_HEIGHT - 0.38,
          0
        );
        knee.rotation.z = sideX > 0 ? 0.76 : -0.76;
        rib.add(knee);
      });
      const beam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(CELL_SIZE - 0.3, 0.2, 0.28)),
        darkRibMat
      );
      beam.position.set(0, CEILING_HEIGHT - 0.1, 0);
      rib.add(beam);
      scene.add(rib);
    }
  });

  // 2. Clean 1:1 Modular Wall Panels + Corner Pilasters (Zero overlaps or stretched edge UVs!)
  const wallMats: Record<string, THREE.MeshStandardMaterial> = {
    hazard: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.wallHazardAlbedo,
        bumpMap: textures.wallBump,
        bumpScale: 0.032,
        roughness: 0.72,
        metalness: 0.36,
      })
    ),
    stencil: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.wallStencilAlbedo,
        bumpMap: textures.wallBump,
        bumpScale: 0.032,
        roughness: 0.72,
        metalness: 0.36,
      })
    ),
    bulkhead: trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.wallBulkheadAlbedo,
        bumpMap: textures.wallBump,
        bumpScale: 0.032,
        roughness: 0.68,
        metalness: 0.42,
      })
    ),
  };

  BUNKER_WALLS.forEach((wall) => {
    const faceMat = wallMats[wall.variant];
    // Apply wall texture strictly to the two wide interior/exterior faces; cap narrow edges with solid dark metal
    const boxMaterials = wall.horizontal
      ? [pilasterMat, pilasterMat, pilasterMat, pilasterMat, faceMat, faceMat]
      : [faceMat, faceMat, pilasterMat, pilasterMat, pilasterMat, pilasterMat];

    const mesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(wall.w, wall.h, wall.d)),
      boxMaterials
    );
    mesh.position.set(wall.x, wall.h / 2, wall.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  });

  // Corner Structural Armored Pilasters flush over wall joints (0.40m > 0.36m wall thickness)
  const pilasterGeo = trackGeo(
    new THREE.BoxGeometry(0.4, CEILING_HEIGHT + 0.02, 0.4)
  );
  BUNKER_PILASTERS.forEach((p) => {
    const post = new THREE.Mesh(pilasterGeo, pilasterMat);
    post.position.set(p.x, CEILING_HEIGHT / 2, p.z);
    post.castShadow = true;
    post.receiveShadow = true;
    scene.add(post);
  });

  // 3. Recessed Transition Bulkhead Archways between Zone Boundaries
  BUNKER_ARCHWAYS.forEach((arch) => {
    const g = new THREE.Group();
    g.position.set(arch.x, 0, arch.z);
    g.rotation.y = arch.rotY;

    [-arch.width / 2 + 0.22, arch.width / 2 - 0.22].forEach((px) => {
      const jamb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, arch.height, 0.48)),
        darkRibMat
      );
      jamb.position.set(px, arch.height / 2, 0);
      g.add(jamb);

      // Thin recessed architectural indicator slit inside dark trim bezel
      const bezel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 1.85, 0.52)),
        pilasterMat
      );
      bezel.position.set(px > 0 ? px - 0.14 : px + 0.14, 1.48, 0);
      g.add(bezel);

      const slit = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.028, 1.65, 0.54)),
        trackMat(new THREE.MeshBasicMaterial({ color: arch.accentHex }))
      );
      slit.position.set(px > 0 ? px - 0.16 : px + 0.16, 1.48, 0);
      g.add(slit);
    });

    const header = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(arch.width, 0.44, 0.52)),
      darkRibMat
    );
    header.position.set(0, arch.height - 0.22, 0);
    g.add(header);
    scene.add(g);
  });

  // Overhead Braided Power Cables looping through turning corridors
  const cableCurves = [
    [new THREE.Vector3(-9.0, 3.6, -1.8), new THREE.Vector3(-13.2, 3.18, -0.2), new THREE.Vector3(-13.5, 3.55, -4.5)],
    [new THREE.Vector3(0.0, 3.6, -9.0), new THREE.Vector3(0.5, 3.16, -13.2), new THREE.Vector3(4.5, 3.55, -16.5)],
    [new THREE.Vector3(9.0, 3.6, 0.2), new THREE.Vector3(9.2, 3.16, 4.1), new THREE.Vector3(14.5, 3.55, 4.5)],
  ];
  cableCurves.forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    scene.add(
      new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(curve, 20, 0.055, 7, false)),
        darkRibMat
      )
    );
  });

  // 4. Glowing Floor Power Conduits connecting Wings A, B, C -> South Portal Dais
  const conduitMats: THREE.MeshBasicMaterial[] = PORTAL_CONDUITS.map((seg) => {
    const cMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x7f1d1d }));
    const pts = seg.points.map((p) => new THREE.Vector3(p.x, 0.025, p.z));
    const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.08);
    const tube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 48, 0.042, 6, false)),
      cMat
    );
    scene.add(tube);
    return cMat;
  });

  // 5. Corridor Diagnostic Kiosks flush on corridor inner walls (inner wall surface = edge ± 0.18m)
  const kioskTex = createConsoleScreenTexture({
    online: false,
    code: "SEC-DIAG // 404",
    subtitle: "SUB-BUS INTERRUPTED",
  });
  scene.add(createCorridorKioskArray(-9.0, -1.92, 0, kioskTex, chassisMat));
  scene.add(createCorridorKioskArray(-15.42, -4.5, Math.PI / 2, kioskTex, chassisMat));
  scene.add(createCorridorKioskArray(-1.92, -9.0, Math.PI / 2, kioskTex, chassisMat));
  scene.add(createCorridorKioskArray(6.42, -18.0, -Math.PI / 2, kioskTex, chassisMat));
  scene.add(createCorridorKioskArray(13.5, 2.58, 0, kioskTex, chassisMat));
  scene.add(createCorridorKioskArray(19.92, 0.0, -Math.PI / 2, kioskTex, chassisMat));

  // Hub Telemetry Bulkhead Screens flanking Portal Alcove
  const addWallMonitor = (
    x: number,
    y: number,
    z: number,
    rotY: number,
    tex: THREE.CanvasTexture
  ) => {
    const frame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.45, 1.15, 0.12)),
      darkRibMat
    );
    frame.position.set(x, y, z);
    frame.rotation.y = rotY;
    scene.add(frame);

    const scr = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.26, 0.96)),
      trackMat(new THREE.MeshBasicMaterial({ map: tex }))
    );
    scr.position.set(x, y, z);
    scr.rotation.y = rotY;
    scr.translateZ(0.068);
    scene.add(scr);
  };
  addWallMonitor(-2.8, 1.9, 2.0, Math.PI, textures.bulkheadScreenTex);
  addWallMonitor(2.8, 1.9, 2.0, Math.PI, textures.bulkheadScreenTex);
  addWallMonitor(-20.25, 1.95, -6.5, Math.PI, textures.medScreenTex);

  // 6. Haunted Overhead Strip & Wing Atmospheric Lights
  const flickerLights: FlickerLightHandle[] = [];
  const lightNodes = [
    { x: 0, y: 3.55, z: 0.4, color: 0xa5f3fc, intensity: 11.5, distance: 16, flickerSpeed: 0.3 },
    { x: 0, y: 3.55, z: 4.5, color: 0x38bdf8, intensity: 9.5, distance: 12, flickerSpeed: 0.5 },
    // Wing A West Hallway & Lab
    { x: -13.5, y: 3.55, z: -2.0, color: 0x22d3ee, intensity: 8.5, distance: 13, flickerSpeed: 3.6 },
    { x: -20.25, y: 3.55, z: -11.25, color: 0x38bdf8, intensity: 14.0, distance: 18, flickerSpeed: 0.8 },
    // Wing B North Tunnel & Reactor Core
    { x: 0, y: 3.55, z: -11.5, color: 0xf87171, intensity: 7.5, distance: 13, flickerSpeed: 7.4 },
    { x: 4.5, y: 3.55, z: -20.0, color: 0xf59e0b, intensity: 8.5, distance: 13, flickerSpeed: 2.8 },
    { x: 0, y: 3.55, z: -29.25, color: 0xf97316, intensity: 14.5, distance: 19, flickerSpeed: 1.9 },
    // Wing C East S-Concourse & Observatory
    { x: 13.5, y: 3.55, z: 4.5, color: 0x22d3ee, intensity: 8.5, distance: 13, flickerSpeed: 2.2 },
    { x: 18.0, y: 3.55, z: -1.5, color: 0xf59e0b, intensity: 9.0, distance: 13, flickerSpeed: 1.6 },
    { x: 20.25, y: 3.55, z: -6.75, color: 0xef4444, intensity: 12.5, distance: 18, flickerSpeed: 6.2 },
  ];

  lightNodes.forEach((lp, idx) => {
    const pt = new THREE.PointLight(lp.color, lp.intensity, lp.distance, 1.5);
    pt.position.set(lp.x, lp.y, lp.z);
    scene.add(pt);

    const bezel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.28, 0.06, 0.3)),
      darkRibMat
    );
    bezel.position.set(lp.x, CEILING_HEIGHT - 0.03, lp.z);
    scene.add(bezel);

    const emissiveMat = trackMat(new THREE.MeshBasicMaterial({ color: lp.color }));
    const fixture = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.12, 0.035, 0.16)),
      emissiveMat
    );
    fixture.position.set(lp.x, CEILING_HEIGHT - 0.065, lp.z);
    scene.add(fixture);

    flickerLights.push({
      light: pt,
      emissiveMat,
      baseIntensity: lp.intensity,
      seed: idx * 19.7,
      flickerSpeed: lp.flickerSpeed,
    });
  });

  // =========================================================================
  // 7. NEXT-GEN ARCHITECTURAL QUANTUM EXTRACTION PORTAL (`PORTAL_POS` South Hub)
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.position.set(PORTAL_POS.x, 0, PORTAL_POS.z);

  // Heavy stepped octagonal pedestal dais
  const daisBottom = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.15, 2.35, 0.14, 8)),
    darkRibMat
  );
  daisBottom.position.y = 0.07;
  portalGroup.add(daisBottom);

  const daisTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.65, 1.95, 0.14, 8)),
    chassisMat
  );
  daisTop.position.y = 0.21;
  portalGroup.add(daisTop);

  // Left & Right Armored Containment Gantry Pylons framing Portal Ring
  [-1.75, 1.75].forEach((px) => {
    const pylon = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, 3.25, 0.78)),
      pilasterMat
    );
    pylon.position.set(px, 1.62, 0);
    portalGroup.add(pylon);
  });

  // Outer Static Titanium Stargate Frame + Inner Rotating Energy Ring
  const outerFrame = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.52, 0.18, 12, 36)),
    chassisMat
  );
  outerFrame.position.y = 1.75;
  portalGroup.add(outerFrame);

  const outerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.36, 0.045, 8, 36)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf59e0b }))
  );
  outerRing.position.y = 1.75;
  portalGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.22, 0.03, 8, 36)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }))
  );
  innerRing.position.y = 1.75;
  portalGroup.add(innerRing);

  // 12 Ring Chevrons
  const chevronMats: THREE.MeshBasicMaterial[] = [];
  for (let c = 0; c < 12; c++) {
    const ang = (c / 12) * Math.PI * 2;
    const cMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x451a03 }));
    chevronMats.push(cMat);
    const chev = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.14, 0.24, 0.26)),
      cMat
    );
    chev.position.set(
      Math.cos(ang) * 1.52,
      1.75 + Math.sin(ang) * 1.52,
      0
    );
    chev.rotation.z = ang + Math.PI / 2;
    portalGroup.add(chev);
  }

  // 3 Wing Power Indicator Bars mounted across the top arch of the Portal
  const wingLockMats: THREE.MeshBasicMaterial[] = [-0.55, 0, 0.55].map((lx) => {
    const wMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const bar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.28)),
      wMat
    );
    bar.position.set(lx, 3.42, 0);
    portalGroup.add(bar);
    return wMat;
  });

  // Animated GLSL Event Horizon Vortex Disc
  const portalShaderMat = trackMat(
    new THREE.ShaderMaterial({
      vertexShader: PORTAL_VERTEX_SHADER,
      fragmentShader: PORTAL_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uActive: { value: 0 },
      },
      transparent: true,
      side: THREE.DoubleSide,
    })
  );
  const horizonDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(1.34, 48)),
    portalShaderMat
  );
  horizonDisc.position.set(0, 1.75, 0);
  portalGroup.add(horizonDisc);

  const portalLight = new THREE.PointLight(0xef4444, 5.5, 11);
  portalLight.position.set(0, 1.85, -1.2);
  portalGroup.add(portalLight);
  scene.add(portalGroup);

  // =========================================================================
  // 8. WING A UNIQUE EVENT: CRYO BREACH LAB & GLITCHING STASIS SPECIMEN
  // =========================================================================
  const mistRings: THREE.Mesh[] = [];
  [-12.6, -9.9].forEach((pz, pIdx) => {
    const pod = new THREE.Group();
    pod.position.set(-20.25, 0, pz);

    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.88, 0.98, 0.44, 8)),
      hazardYellowMat
    );
    base.position.y = 0.22;
    pod.add(base);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.92, 0.88, 0.48, 8)),
      darkRibMat
    );
    cap.position.y = 3.25;
    pod.add(cap);

    // Front tank (`pIdx === 1`) is fractured with missing front shards!
    const thetaLen = pIdx === 1 ? Math.PI * 1.45 : Math.PI * 2;
    const glass = new THREE.Mesh(
      trackGeo(
        new THREE.CylinderGeometry(0.72, 0.72, 2.55, 12, 1, true, 0.9, thetaLen)
      ),
      trackMat(
        new THREE.MeshPhysicalMaterial({
          color: 0x22d3ee,
          emissive: 0x0891b2,
          emissiveIntensity: 0.45,
          roughness: 0.14,
          transparent: true,
          opacity: 0.44,
          side: THREE.DoubleSide,
        })
      )
    );
    glass.position.y = 1.72;
    pod.add(glass);

    // Swirling frosty cryo vapor ring spilling out across the floor
    const mist = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.85, 2.35, 24)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    mist.rotation.x = -Math.PI / 2;
    mist.position.y = 0.04 + pIdx * 0.015;
    pod.add(mist);
    mistRings.push(mist);

    scene.add(pod);
  });

  // Holographic Cryo Specimen silhouette twitching inside Pod A1 (`(-20.25, -12.6)`)
  const specimenGroup = new THREE.Group();
  specimenGroup.position.set(-20.25, 1.55, -12.6);
  const specimenMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.65,
      wireframe: true,
    })
  );
  const torso = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.24, 0.75, 4, 8)),
    specimenMat
  );
  const head = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.18, 10, 8)),
    specimenMat
  );
  head.position.y = 0.65;
  specimenGroup.add(torso, head);
  scene.add(specimenGroup);

  // Overhead Cryo Ventilation Turbine Fan spinning in Wing A ceiling
  const turbineRotor = new THREE.Group();
  turbineRotor.position.set(-20.25, CEILING_HEIGHT - 0.15, -11.25);
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.04, 0.34)),
      chassisMat
    );
    blade.rotation.y = (b * Math.PI) / 4;
    blade.rotation.x = 0.25;
    turbineRotor.add(blade);
  }
  scene.add(turbineRotor);

  const cryoLight = new THREE.PointLight(0x22d3ee, 7.5, 12);
  cryoLight.position.set(-20.25, 2.2, -11.25);
  scene.add(cryoLight);

  // =========================================================================
  // 9. WING B UNIQUE EVENT: ZERO-G DEBRIS FIELD & ARCING PLASMA CORE
  // =========================================================================
  const reactorCenter = new THREE.Vector3(0, 1.75, -29.25);
  const coreMesh = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(0.68, 2)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        wireframe: true,
      })
    )
  );
  coreMesh.position.copy(reactorCenter);
  scene.add(coreMesh);

  const reactorPedestal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.1, 1.4, 0.45, 8)),
    darkRibMat
  );
  reactorPedestal.position.set(0, 0.225, -29.25);
  scene.add(reactorPedestal);

  const coreGyros: THREE.Mesh[] = [1.02, 1.28, 1.52].map((rad, i) => {
    const gyro = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(rad, 0.045, 8, 28)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0xfbbf24 : 0xf97316,
        })
      )
    );
    gyro.position.copy(reactorCenter);
    scene.add(gyro);
    return gyro;
  });

  // Weightless floating steel girders & coolant crates orbiting Wing B
  const debris: FloatingDebrisItem[] = [];
  const debrisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.72,
    })
  );
  const crateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2410c,
      roughness: 0.55,
      metalness: 0.35,
    })
  );
  for (let d = 0; d < 12; d++) {
    const ang = (d / 12) * Math.PI * 2;
    const dist = 2.4 + (d % 3) * 1.15;
    const isBeam = d % 2 === 0;
    const mesh = new THREE.Mesh(
      trackGeo(
        isBeam
          ? new THREE.BoxGeometry(0.24, 0.24, 1.05)
          : new THREE.BoxGeometry(0.42, 0.42, 0.42)
      ),
      isBeam ? debrisMat : crateMat
    );
    const basePos = new THREE.Vector3(
      Math.cos(ang) * dist,
      0.85 + (d % 4) * 0.58,
      -29.25 + Math.sin(ang) * dist
    );
    mesh.position.copy(basePos);
    scene.add(mesh);
    debris.push({
      mesh,
      basePos,
      rotVel: new THREE.Vector3(0.4 + (d % 3) * 0.2, 0.6, 0.35),
      bobSpeed: 1.1 + (d % 5) * 0.25,
      phase: d * 1.3,
    });
  }

  // Animated Electric Plasma Arc Lines (`THREE.Line`)
  const boltLines: THREE.Line[] = [];
  const boltMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0xfde047 })
  );
  for (let b = 0; b < 3; b++) {
    const pts = Array.from({ length: 7 }, () => reactorCenter.clone());
    const geo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts));
    const line = new THREE.Line(geo, boltMat);
    scene.add(line);
    boltLines.push(line);
  }

  const reactorLight = new THREE.PointLight(0xf97316, 12.0, 16);
  reactorLight.position.copy(reactorCenter);
  scene.add(reactorLight);

  // =========================================================================
  // 10. WING C UNIQUE EVENT: SECURITY LASERS & SPECTRAL OBSERVATORY WRAITH
  // =========================================================================
  const rackLeds: THREE.MeshBasicMaterial[] = [];
  [-10.1, -3.4].forEach((rz) => {
    const rack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.3, 3.0, 1.05)),
      darkRibMat
    );
    rack.position.set(20.25, 1.5, rz);
    scene.add(rack);

    const ledMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    rackLeds.push(ledMat);
    const strip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.0, 0.14, 1.09)),
      ledMat
    );
    strip.position.set(20.25, 2.55, rz);
    scene.add(strip);
  });

  // Rotating Overhead Security Turret with crisp thin laser scanner beams (replaces bulky pyramid cones)
  const laserGroup = new THREE.Group();
  laserGroup.position.set(20.25, CEILING_HEIGHT - 0.15, -6.75);
  const turretHub = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 0.28, 8)),
    pilasterMat
  );
  laserGroup.add(turretHub);

  const laserMats: THREE.MeshBasicMaterial[] = [];
  for (let b = 0; b < 6; b++) {
    const lMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.72,
      })
    );
    laserMats.push(lMat);
    const beam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.012, 0.022, 4.6, 6)),
      lMat
    );
    const yawAng = (b / 6) * Math.PI * 2;
    beam.position.set(Math.cos(yawAng) * 1.15, -1.75, Math.sin(yawAng) * 1.15);
    beam.rotation.order = "YXZ";
    beam.rotation.y = -yawAng;
    beam.rotation.z = 0.58;
    laserGroup.add(beam);
  }
  scene.add(laserGroup);

  // Spectral Wraith Entity drifting ominously near the dark racks until purged
  const wraithGroup = new THREE.Group();
  wraithGroup.position.set(22.2, 1.65, -9.0);
  const wraithMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.58,
      wireframe: true,
    })
  );
  const shroud = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.42, 1.85, 8, 4, true)),
    wraithMat
  );
  wraithGroup.add(shroud);
  const wraithHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.22, 8, 8)),
    wraithMat
  );
  wraithHead.position.y = 0.85;
  wraithGroup.add(wraithHead);

  const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
  [-0.08, 0.08].forEach((ex) => {
    const eye = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.036, 8, 8)),
      eyeMat
    );
    eye.position.set(ex, 0.88, 0.19);
    wraithGroup.add(eye);
  });
  scene.add(wraithGroup);

  // =========================================================================
  // 11. THE 3 PRIMARY INTERACTIVE SERVER TERMINALS
  // =========================================================================
  const servers: ServerObjectHandle[] = SERVER_NODES.map((node) => {
    const srvGroup = new THREE.Group();
    srvGroup.position.set(node.x, 0, node.z);
    srvGroup.rotation.y = node.rotY;

    const cabinet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 2.7, 1.1)),
      chassisMat
    );
    cabinet.position.y = 1.35;
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    srvGroup.add(cabinet);

    const offlineTex = createConsoleScreenTexture({
      online: false,
      code: node.code,
      subtitle: node.wingName,
    });
    const onlineTex = createConsoleScreenTexture({
      online: true,
      code: node.code,
      subtitle: "UPLINK VERIFIED // SYNC OK",
    });

    const screenMat = trackMat(
      new THREE.MeshBasicMaterial({ map: offlineTex })
    );
    const screen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.12, 1.68)),
      screenMat
    );
    screen.position.set(0, 1.5, 0.56);
    srvGroup.add(screen);

    const leverHandle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.52, 0.15)),
      hazardYellowMat
    );
    leverHandle.position.set(0.7, 1.25, 0.57);
    leverHandle.rotation.x = -0.55;
    srvGroup.add(leverHandle);

    const ledStripMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    const crownStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.8, 0.14, 1.14)),
      ledStripMat
    );
    crownStrip.position.y = 2.77;
    srvGroup.add(crownStrip);

    const beaconLight = new THREE.PointLight(0xef4444, 6.5, 9);
    beaconLight.position.set(0, 2.4, 0.92);
    srvGroup.add(beaconLight);

    scene.add(srvGroup);

    return {
      id: node.id,
      group: srvGroup,
      screenMat,
      offlineTex,
      onlineTex,
      beaconLight,
      ledStripMat,
      leverHandle,
      dispose: () => {
        offlineTex.dispose();
        onlineTex.dispose();
      },
    };
  });

  // 12. Haunted Floating Dust Motes spanning all 3 winding wings
  const dustCount = 320;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = -26 + Math.random() * 52;
    dustPos[i * 3 + 1] = 0.25 + Math.random() * (CEILING_HEIGHT - 0.6);
    dustPos[i * 3 + 2] = -34 + Math.random() * 41;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      size: 0.1,
      map: textures.dustSpriteTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  return {
    servers,
    flickerLights,
    conduitMats,
    portal: {
      shaderMat: portalShaderMat,
      outerRing,
      innerRing,
      chevronMats,
      wingLockMats,
      light: portalLight,
    },
    wingAlpha: {
      turbineRotor,
      specimenGroup,
      specimenMat,
      mistRings,
      cryoLight,
    },
    wingBeta: {
      coreMesh,
      coreGyros,
      debris,
      boltLines,
      reactorLight,
    },
    wingGamma: {
      laserGroup,
      laserMats,
      wraithGroup,
      wraithMat,
      eyeMat,
      rackLeds,
    },
    dustPoints,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      servers.forEach((s) => s.dispose());
      kioskTex.dispose();
    },
  };
}
