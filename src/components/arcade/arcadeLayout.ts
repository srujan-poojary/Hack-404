/**
 * Open cavernous Haunted Abandoned 1994 Arcade parlor floorplan (`32m x 30m`)
 * with dead cabinet rows framing 3 glowing hero arcade machines.
 */

export interface ArcadeCabinetTaskDef {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  x: number;
  z: number;
  rotY: number;
  accentHex: number;
  accentCss: string;
}

export interface AABBCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const ARCADE_ROOM_W = 32;
export const ARCADE_ROOM_D = 30;
export const ARCADE_MIN_X = -16;
export const ARCADE_MAX_X = 16;
export const ARCADE_MIN_Z = -16;
export const ARCADE_MAX_Z = 14;
export const ARCADE_CEILING_H = 5.2;
export const ARCADE_EYE_H = 1.66;
export const ARCADE_PLAYER_RADIUS = 0.48;

export const ARCADE_SPAWN = { x: 0, z: 7.4, yaw: 0 };
export const ARCADE_EXIT_POS = { x: 0, z: 12.6 };

/** The 3 Hero Haunted Arcade Machines glowing in the dark hall (completable in any order). */
export const ARCADE_HERO_MACHINES: ArcadeCabinetTaskDef[] = [
  {
    id: 0,
    code: "CABINET 01 // CLAW",
    title: "SOUL CATCHER '94",
    subtitle: "ALIGN CRANE & SNATCH CURSED TOKEN",
    x: -10.2,
    z: -4.8,
    rotY: 0.48,
    accentHex: 0x22d3ee,
    accentCss: "#22d3ee",
  },
  {
    id: 1,
    code: "CABINET 02 // POLYBIUS",
    title: "POLYBIUS // ERROR 404",
    subtitle: "LOCK ALL 3 CRT EXORCISM FREQUENCIES",
    x: 0,
    z: -11.6,
    rotY: 0,
    accentHex: 0xe879f9,
    accentCss: "#e879f9",
  },
  {
    id: 2,
    code: "CABINET 03 // LIGHT-GUN",
    title: "PHANTOM BLASTER",
    subtitle: "SHOOT 5 CORRUPTED 404 PHANTOMS",
    x: 10.2,
    z: -4.8,
    rotY: -0.48,
    accentHex: 0xf59e0b,
    accentCss: "#f59e0b",
  },
];

/** Dark, powered-off 1994 upright arcade cabinet rows silhouettes across the parlor. */
export const DEAD_CABINET_POSITIONS: Array<{
  x: number;
  z: number;
  rotY: number;
}> = [
  // Left dead aisle rows
  { x: -5.4, z: 2.2, rotY: Math.PI / 2 },
  { x: -5.4, z: 0.7, rotY: Math.PI / 2 },
  { x: -5.4, z: -0.8, rotY: Math.PI / 2 },
  { x: -13.6, z: 4.5, rotY: Math.PI / 2 },
  { x: -13.6, z: 2.9, rotY: Math.PI / 2 },
  { x: -6.2, z: -8.8, rotY: 0.25 },
  { x: -7.8, z: -9.2, rotY: 0.25 },
  // Right dead aisle rows
  { x: 5.4, z: 2.2, rotY: -Math.PI / 2 },
  { x: 5.4, z: 0.7, rotY: -Math.PI / 2 },
  { x: 5.4, z: -0.8, rotY: -Math.PI / 2 },
  { x: 13.6, z: 4.5, rotY: -Math.PI / 2 },
  { x: 13.6, z: 2.9, rotY: -Math.PI / 2 },
  { x: 6.2, z: -8.8, rotY: -0.25 },
  { x: 7.8, z: -9.2, rotY: -0.25 },
];

/** Structural support pillars with faded neon rings (smoothly navigable around). */
export const ROOM_PILLARS: Array<{ x: number; z: number }> = [
  { x: -7.5, z: 6.5 },
  { x: 7.5, z: 6.5 },
  { x: -7.5, z: -5.2 },
  { x: 7.5, z: -5.2 },
];

/** Prize Counter Desk along far West wall */
export const PRIZE_DESK = { x: -13.8, z: 9.2, halfW: 1.2, halfD: 2.4 };

const OBSTACLE_BOXES: AABBCollider[] = [
  // Perimeter walls
  { minX: ARCADE_MIN_X - 1, maxX: ARCADE_MIN_X, minZ: ARCADE_MIN_Z, maxZ: ARCADE_MAX_Z },
  { minX: ARCADE_MAX_X, maxX: ARCADE_MAX_X + 1, minZ: ARCADE_MIN_Z, maxZ: ARCADE_MAX_Z },
  { minX: ARCADE_MIN_X, maxX: ARCADE_MAX_X, minZ: ARCADE_MIN_Z - 1, maxZ: ARCADE_MIN_Z },
  { minX: ARCADE_MIN_X, maxX: ARCADE_MAX_X, minZ: ARCADE_MAX_Z, maxZ: ARCADE_MAX_Z + 1 },
  // Dead arcade cabinet footprints
  ...DEAD_CABINET_POSITIONS.map((c) => ({
    minX: c.x - 0.58,
    maxX: c.x + 0.58,
    minZ: c.z - 0.58,
    maxZ: c.z + 0.58,
  })),
  // Room structural pillars
  ...ROOM_PILLARS.map((p) => ({
    minX: p.x - 0.45,
    maxX: p.x + 0.45,
    minZ: p.z - 0.45,
    maxZ: p.z + 0.45,
  })),
  // Hero machines
  { minX: -11.3, maxX: -9.1, minZ: -5.9, maxZ: -3.7 },
  { minX: -0.9, maxX: 0.9, minZ: -12.4, maxZ: -10.8 },
  { minX: 9.1, maxX: 11.3, minZ: -5.9, maxZ: -3.7 },
  // Prize desk
  {
    minX: PRIZE_DESK.x - PRIZE_DESK.halfW,
    maxX: PRIZE_DESK.x + PRIZE_DESK.halfW,
    minZ: PRIZE_DESK.z - PRIZE_DESK.halfD,
    maxZ: PRIZE_DESK.z + PRIZE_DESK.halfD,
  },
  // Portal side pylons (center opening clear to walk in)
  { minX: -2.2, maxX: -1.3, minZ: ARCADE_EXIT_POS.z - 0.6, maxZ: ARCADE_EXIT_POS.z + 0.6 },
  { minX: 1.3, maxX: 2.2, minZ: ARCADE_EXIT_POS.z - 0.6, maxZ: ARCADE_EXIT_POS.z + 0.6 },
];

export function resolveArcadeRoomMovement(
  nextX: number,
  nextZ: number,
  radius: number = ARCADE_PLAYER_RADIUS
): { x: number; z: number } {
  let px = nextX;
  let pz = nextZ;

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < OBSTACLE_BOXES.length; i++) {
      const b = OBSTACLE_BOXES[i];
      const cx = Math.max(b.minX, Math.min(px, b.maxX));
      const cz = Math.max(b.minZ, Math.min(pz, b.maxZ));
      const dx = px - cx;
      const dz = pz - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const ov = radius - dist;
          px += (dx / dist) * ov;
          pz += (dz / dist) * ov;
        } else {
          px = cx;
          pz = cz - radius;
        }
      }
    }
  }

  return { x: px, z: pz };
}
