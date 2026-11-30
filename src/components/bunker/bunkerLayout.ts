/**
 * Grid-driven winding multi-turn bunker topology for the Red Pill sector.
 * Generating walls, pilasters, archways, floor tiles, and colliders from a
 * single cell occupancy map eliminates corner overlaps, Z-fighting, and sliced
 * wall textures while creating real multi-turn hallways and 3 distinct wings.
 */

export type ZoneId =
  | "hub"
  | "corridor_west"
  | "wing_alpha"
  | "corridor_north"
  | "wing_beta"
  | "corridor_east"
  | "wing_gamma";

export interface GridCellDef {
  gx: number;
  gz: number;
  zone: ZoneId;
  kind: "room" | "corridor" | "portal";
}

export interface ZoneMeta {
  id: ZoneId;
  name: string;
  code: string;
  accentColor: number;
}

export interface WallSegment {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  /** True if horizontal (running along X axis) */
  horizontal: boolean;
  /** Decorative texture variant fitting cleanly to a 4.5m tile span */
  variant: "hazard" | "stencil" | "bulkhead";
}

export interface PilasterPost {
  x: number;
  z: number;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ArchwayDef {
  x: number;
  z: number;
  rotY: number;
  width: number;
  height: number;
  accentHex: number;
}

export interface ServerNodeDef {
  id: number;
  code: string;
  name: string;
  wingName: string;
  x: number;
  z: number;
  rotY: number;
  accentColor: number;
}

export interface ConduitSegment {
  wingId: number;
  points: Array<{ x: number; z: number }>;
}

export const CELL_SIZE = 4.5;
export const WALL_THICKNESS = 0.36;
export const CEILING_HEIGHT = 3.9;
export const EYE_HEIGHT = 1.66;
export const PLAYER_RADIUS = 0.44;

export const ZONE_METADATA: Record<ZoneId, ZoneMeta> = {
  hub: {
    id: "hub",
    name: "CENTRAL AIRLOCK NEXUS",
    code: "SEC-00",
    accentColor: 0x38bdf8,
  },
  corridor_west: {
    id: "corridor_west",
    name: "CRYO ACCESS CORRIDOR W-1",
    code: "COR-W1",
    accentColor: 0x22d3ee,
  },
  wing_alpha: {
    id: "wing_alpha",
    name: "CRYO-QUARANTINE LAB",
    code: "DECK C // A-01",
    accentColor: 0x22d3ee,
  },
  corridor_north: {
    id: "corridor_north",
    name: "REACTOR TRANSIT TUNNEL N-2",
    code: "COR-N2",
    accentColor: 0xf59e0b,
  },
  wing_beta: {
    id: "wing_beta",
    name: "REACTOR GRAVITY CORE",
    code: "DECK C // B-07",
    accentColor: 0xf97316,
  },
  corridor_east: {
    id: "corridor_east",
    name: "DIAGNOSTIC CONCOURSE E-3",
    code: "COR-E3",
    accentColor: 0x38bdf8,
  },
  wing_gamma: {
    id: "wing_gamma",
    name: "SECURITY OBSERVATORY VAULT",
    code: "DECK C // S-09",
    accentColor: 0xef4444,
  },
};

/**
 * Multi-turn asymmetric facility floorplan:
 * - Hub center at `(0,0)` with Portal Bay `(0,1)` directly South
 * - West Wing winds West -> North -> West into `2x2` Cryo-Quarantine Lab
 * - North Wing winds North -> East -> North into `3x2` Reactor Gravity Core
 * - East Wing winds East -> South -> East -> North into `2x2` Observatory Vault
 */
export const BUNKER_CELLS: GridCellDef[] = [
  // Central Airlock Nexus + Portal Alcove
  { gx: 0, gz: 1, zone: "hub", kind: "portal" },
  { gx: -1, gz: 0, zone: "hub", kind: "room" },
  { gx: 0, gz: 0, zone: "hub", kind: "room" },
  { gx: 1, gz: 0, zone: "hub", kind: "room" },
  { gx: 0, gz: -1, zone: "hub", kind: "room" },

  // Wing A: West -> North -> West winding hallway
  { gx: -2, gz: 0, zone: "corridor_west", kind: "corridor" },
  { gx: -3, gz: 0, zone: "corridor_west", kind: "corridor" },
  { gx: -3, gz: -1, zone: "corridor_west", kind: "corridor" },
  { gx: -3, gz: -2, zone: "corridor_west", kind: "corridor" },
  // Wing A Room: 2x2 Cryo-Quarantine Lab
  { gx: -4, gz: -2, zone: "wing_alpha", kind: "room" },
  { gx: -5, gz: -2, zone: "wing_alpha", kind: "room" },
  { gx: -4, gz: -3, zone: "wing_alpha", kind: "room" },
  { gx: -5, gz: -3, zone: "wing_alpha", kind: "room" },

  // Wing B: North -> East -> North dog-leg corridor
  { gx: 0, gz: -2, zone: "corridor_north", kind: "corridor" },
  { gx: 0, gz: -3, zone: "corridor_north", kind: "corridor" },
  { gx: 1, gz: -3, zone: "corridor_north", kind: "corridor" },
  { gx: 1, gz: -4, zone: "corridor_north", kind: "corridor" },
  { gx: 1, gz: -5, zone: "corridor_north", kind: "corridor" },
  // Wing B Room: 3x2 Reactor Gravity Core
  { gx: -1, gz: -6, zone: "wing_beta", kind: "room" },
  { gx: 0, gz: -6, zone: "wing_beta", kind: "room" },
  { gx: 1, gz: -6, zone: "wing_beta", kind: "room" },
  { gx: -1, gz: -7, zone: "wing_beta", kind: "room" },
  { gx: 0, gz: -7, zone: "wing_beta", kind: "room" },
  { gx: 1, gz: -7, zone: "wing_beta", kind: "room" },

  // Wing C: East -> South -> East -> North S-bend concourse
  { gx: 2, gz: 0, zone: "corridor_east", kind: "corridor" },
  { gx: 2, gz: 1, zone: "corridor_east", kind: "corridor" },
  { gx: 3, gz: 1, zone: "corridor_east", kind: "corridor" },
  { gx: 4, gz: 1, zone: "corridor_east", kind: "corridor" },
  { gx: 4, gz: 0, zone: "corridor_east", kind: "corridor" },
  // Wing C Room: 2x2 Security Observatory Vault
  { gx: 4, gz: -1, zone: "wing_gamma", kind: "room" },
  { gx: 5, gz: -1, zone: "wing_gamma", kind: "room" },
  { gx: 4, gz: -2, zone: "wing_gamma", kind: "room" },
  { gx: 5, gz: -2, zone: "wing_gamma", kind: "room" },
];

const cellKey = (gx: number, gz: number) => `${gx},${gz}`;
const cellLookup = new Map<string, GridCellDef>();
BUNKER_CELLS.forEach((c) => cellLookup.set(cellKey(c.gx, c.gz), c));

export function getCellCenter(gx: number, gz: number) {
  return { x: gx * CELL_SIZE, z: gz * CELL_SIZE };
}

export function getZoneAt(x: number, z: number): ZoneMeta {
  const gx = Math.round(x / CELL_SIZE);
  const gz = Math.round(z / CELL_SIZE);
  const cell = cellLookup.get(cellKey(gx, gz));
  if (cell) return ZONE_METADATA[cell.zone];
  return ZONE_METADATA.hub;
}

/**
 * Generates clean non-overlapping outer walls, architectural corner pilasters,
 * and bulkhead transition archways directly from `BUNKER_CELLS`.
 */
function buildTopologyData() {
  const walls: WallSegment[] = [];
  const archways: ArchwayDef[] = [];
  const pilasterMap = new Map<string, PilasterPost>();
  const half = CELL_SIZE / 2;

  const addPilaster = (px: number, pz: number) => {
    const k = `${px.toFixed(2)},${pz.toFixed(2)}`;
    if (!pilasterMap.has(k)) {
      pilasterMap.set(k, { x: px, z: pz });
    }
  };

  BUNKER_CELLS.forEach((cell) => {
    const cx = cell.gx * CELL_SIZE;
    const cz = cell.gz * CELL_SIZE;

    const dirs: Array<{
      dx: number;
      dz: number;
      wx: number;
      wz: number;
      horiz: boolean;
      rotY: number;
      corners: Array<[number, number]>;
    }> = [
      {
        dx: 0,
        dz: -1,
        wx: cx,
        wz: cz - half,
        horiz: true,
        rotY: 0,
        corners: [
          [cx - half, cz - half],
          [cx + half, cz - half],
        ],
      },
      {
        dx: 0,
        dz: 1,
        wx: cx,
        wz: cz + half,
        horiz: true,
        rotY: 0,
        corners: [
          [cx - half, cz + half],
          [cx + half, cz + half],
        ],
      },
      {
        dx: -1,
        dz: 0,
        wx: cx - half,
        wz: cz,
        horiz: false,
        rotY: Math.PI / 2,
        corners: [
          [cx - half, cz - half],
          [cx - half, cz + half],
        ],
      },
      {
        dx: 1,
        dz: 0,
        wx: cx + half,
        wz: cz,
        horiz: false,
        rotY: Math.PI / 2,
        corners: [
          [cx + half, cz - half],
          [cx + half, cz + half],
        ],
      },
    ];

    dirs.forEach((d) => {
      const nb = cellLookup.get(cellKey(cell.gx + d.dx, cell.gz + d.dz));
      if (!nb) {
        const isPortalSouth =
          cell.gx === 0 && cell.gz === 1 && d.dz === 1;
        const variant: WallSegment["variant"] = isPortalSouth
          ? "bulkhead"
          : cell.kind === "corridor"
          ? "hazard"
          : "stencil";

        // Span sits strictly between corner pilasters so walls never intersect or stretch end-caps
        const span = CELL_SIZE - WALL_THICKNESS;
        walls.push({
          id: `w_${cell.gx}_${cell.gz}_${d.dx}_${d.dz}`,
          x: d.wx,
          z: d.wz,
          w: d.horiz ? span : WALL_THICKNESS,
          d: d.horiz ? WALL_THICKNESS : span,
          h: CEILING_HEIGHT,
          horizontal: d.horiz,
          variant,
        });

        addPilaster(d.corners[0][0], d.corners[0][1]);
        addPilaster(d.corners[1][0], d.corners[1][1]);
      } else if (
        cell.zone !== nb.zone &&
        (d.dx > 0 || d.dz > 0)
      ) {
        const bx = cx + d.dx * half;
        const bz = cz + d.dz * half;
        const accentHex =
          cell.zone === "hub"
            ? ZONE_METADATA[nb.zone].accentColor
            : ZONE_METADATA[cell.zone].accentColor;
        archways.push({
          x: bx,
          z: bz,
          rotY: d.rotY,
          width: CELL_SIZE - WALL_THICKNESS,
          height: CEILING_HEIGHT,
          accentHex,
        });
      }
    });
  });

  return {
    walls,
    archways,
    pilasters: Array.from(pilasterMap.values()),
  };
}

const TOPOLOGY = buildTopologyData();
export const BUNKER_WALLS = TOPOLOGY.walls;
export const BUNKER_ARCHWAYS = TOPOLOGY.archways;
export const BUNKER_PILASTERS = TOPOLOGY.pilasters;

/**
 * Portal Gate located in the South Airlock Alcove (`gx: 0, gz: 1`), so the
 * player begins looking out into the dark facility and walks back here to extract.
 */
export const PORTAL_POS = { x: 0, z: 5.85 };
export const PLAYER_SPAWN = { x: 0, z: 1.6, yaw: 0 };

/** The 3 remote compartment terminals located at the heart of each winding wing. */
export const SERVER_NODES: ServerNodeDef[] = [
  {
    id: 0,
    code: "NODE-ALPHA",
    name: "CRYO-STASIS UPLINK",
    wingName: "WING A // CRYO-QUARANTINE",
    x: -23.4,
    z: -13.5,
    rotY: Math.PI / 2,
    accentColor: 0x22d3ee,
  },
  {
    id: 1,
    code: "NODE-BETA",
    name: "GRAVITY DAMPER BUS",
    wingName: "WING B // REACTOR CORE",
    x: -5.2,
    z: -29.25,
    rotY: Math.PI / 2,
    accentColor: 0xf97316,
  },
  {
    id: 2,
    code: "NODE-GAMMA",
    name: "OBSERVATORY ROOT",
    wingName: "WING C // SECURITY VAULT",
    x: 23.4,
    z: -6.75,
    rotY: -Math.PI / 2,
    accentColor: 0xef4444,
  },
];

/** Glowing floor power conduits linking each wing's hallway straight back to the Return Portal. */
export const PORTAL_CONDUITS: ConduitSegment[] = [
  {
    wingId: 0,
    points: [
      { x: -15.75, z: -9.0 },
      { x: -13.5, z: -9.0 },
      { x: -13.5, z: 0.0 },
      { x: -4.5, z: 0.0 },
      { x: -0.7, z: 0.0 },
      { x: -0.7, z: 5.5 },
    ],
  },
  {
    wingId: 1,
    points: [
      { x: 4.5, z: -24.75 },
      { x: 4.5, z: -13.5 },
      { x: 0.0, z: -13.5 },
      { x: 0.0, z: 0.0 },
      { x: 0.0, z: 5.5 },
    ],
  },
  {
    wingId: 2,
    points: [
      { x: 18.0, z: -2.25 },
      { x: 18.0, z: 4.5 },
      { x: 9.0, z: 4.5 },
      { x: 9.0, z: 0.0 },
      { x: 0.7, z: 0.0 },
      { x: 0.7, z: 5.5 },
    ],
  },
];

/** Solid props inside rooms with matching collision boxes. */
export const PROP_COLLIDERS = [
  // Wing A ruptured cryo pods
  { x: -20.25, z: -12.6, halfW: 0.9, halfD: 0.9 },
  { x: -20.25, z: -9.9, halfW: 0.9, halfD: 0.9 },
  { x: -23.6, z: -13.5, halfW: 0.85, halfD: 1.05 },
  // Wing B Zero-G Reactor Core pedestal
  { x: 0.0, z: -29.25, halfW: 1.55, halfD: 1.55 },
  { x: -5.4, z: -29.25, halfW: 0.85, halfD: 1.05 },
  // Wing C Server racks + Node Gamma
  { x: 20.25, z: -10.1, halfW: 1.75, halfD: 0.6 },
  { x: 20.25, z: -3.4, halfW: 1.75, halfD: 0.6 },
  { x: 23.6, z: -6.75, halfW: 0.85, halfD: 1.05 },
  // Portal dais side containment pylons (leaving center walk-through open)
  { x: -1.75, z: PORTAL_POS.z, halfW: 0.45, halfD: 0.65 },
  { x: 1.75, z: PORTAL_POS.z, halfW: 0.45, halfD: 0.65 },
];

export const ALL_COLLIDERS: ColliderBox[] = [
  ...BUNKER_WALLS.map((w) => ({
    minX: w.x - w.w / 2,
    maxX: w.x + w.w / 2,
    minZ: w.z - w.d / 2,
    maxZ: w.z + w.d / 2,
  })),
  ...BUNKER_PILASTERS.map((p) => ({
    minX: p.x - 0.21,
    maxX: p.x + 0.21,
    minZ: p.z - 0.21,
    maxZ: p.z + 0.21,
  })),
  ...PROP_COLLIDERS.map((p) => ({
    minX: p.x - p.halfW,
    maxX: p.x + p.halfW,
    minZ: p.z - p.halfD,
    maxZ: p.z + p.halfD,
  })),
];

export function hasCellAt(gx: number, gz: number): boolean {
  return cellLookup.has(cellKey(gx, gz));
}

/**
 * Smooth sliding circle-vs-AABB collision solver across walls, corner pilasters,
 * and room prop pedestals.
 */
export function resolvePlayerMovement(
  nextX: number,
  nextZ: number,
  radius: number = PLAYER_RADIUS
): { x: number; z: number } {
  let px = nextX;
  let pz = nextZ;

  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < ALL_COLLIDERS.length; i++) {
      const box = ALL_COLLIDERS[i];
      const closestX = Math.max(box.minX, Math.min(px, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));

      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          px += (dx / dist) * overlap;
          pz += (dz / dist) * overlap;
        } else {
          const pushLeft = Math.abs(px - box.minX);
          const pushRight = Math.abs(box.maxX - px);
          const pushTop = Math.abs(pz - box.minZ);
          const pushBottom = Math.abs(box.maxZ - pz);
          const m = Math.min(pushLeft, pushRight, pushTop, pushBottom);
          if (m === pushLeft) px = box.minX - radius;
          else if (m === pushRight) px = box.maxX + radius;
          else if (m === pushTop) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }
  }

  return { x: px, z: pz };
}
