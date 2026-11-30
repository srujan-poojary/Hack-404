"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  BUNKER_CELLS,
  BUNKER_WALLS,
  CELL_SIZE,
  PORTAL_POS,
  SERVER_NODES,
  ZONE_METADATA,
} from "./bunkerLayout";

export interface PlayerPoseRef {
  x: number;
  z: number;
  yaw: number;
}

interface BunkerMinimap3DProps {
  poseRef: React.MutableRefObject<PlayerPoseRef>;
  serversActive: boolean[];
  currentZoneCode: string;
  currentZoneName: string;
}

/**
 * Hardware-accelerated 3D isometric tactical mini-map reflecting the winding
 * multi-turn hallways, compartment rooms, live player chevron + FOV cone,
 * glowing return portal beacon, and per-wing server uplink status.
 */
export const BunkerMinimap3D: React.FC<BunkerMinimap3DProps> = ({
  poseRef,
  serversActive,
  currentZoneCode,
  currentZoneName,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const serversActiveRef = useRef<boolean[]>(serversActive);

  useEffect(() => {
    serversActiveRef.current = serversActive;
  }, [serversActive]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 224;
    const height = container.clientHeight || 224;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04080d);
    scene.fog = new THREE.FogExp2(0x04080d, 0.012);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 160);
    camera.position.set(0, 32, 20);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0x335577, 1.45));
    const dirLight = new THREE.DirectionalLight(0x7dd3fc, 1.8);
    dirLight.position.set(16, 42, 22);
    scene.add(dirLight);

    const grid = new THREE.GridHelper(90, 32, 0x0e7490, 0x082f49);
    grid.position.y = -0.06;
    scene.add(grid);

    // 1:1 3D Floor Tiles for every winding corridor & wing cell
    const tileGeo = new THREE.BoxGeometry(CELL_SIZE, 0.14, CELL_SIZE);
    BUNKER_CELLS.forEach((cell) => {
      const meta = ZONE_METADATA[cell.zone];
      const plate = new THREE.Mesh(
        tileGeo,
        new THREE.MeshStandardMaterial({
          color: cell.kind === "corridor" ? 0x09131e : 0x0d1c2c,
          emissive: meta.accentColor,
          emissiveIntensity: cell.kind === "corridor" ? 0.06 : 0.12,
          roughness: 0.5,
          metalness: 0.5,
        })
      );
      plate.position.set(cell.gx * CELL_SIZE, 0, cell.gz * CELL_SIZE);
      scene.add(plate);
    });

    // Extruded 3D Walls with wireframe edge highlight
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a52,
      emissive: 0x0891b2,
      emissiveIntensity: 0.22,
      roughness: 0.35,
      metalness: 0.65,
      transparent: true,
      opacity: 0.88,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.44,
    });

    BUNKER_WALLS.forEach((w) => {
      const wallH = 1.65;
      const geo = new THREE.BoxGeometry(w.w, wallH, w.d);
      const mesh = new THREE.Mesh(geo, wallMat);
      mesh.position.set(w.x, wallH / 2, w.z);
      scene.add(mesh);

      const edges = new THREE.EdgesGeometry(geo);
      const line = new THREE.LineSegments(edges, edgeMat);
      line.position.copy(mesh.position);
      scene.add(line);
    });

    // South Return Portal Beacon at Starting Airlock Alcove
    const portalMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const portalTorus = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.22, 8, 24),
      portalMat
    );
    portalTorus.position.set(PORTAL_POS.x, 1.35, PORTAL_POS.z);
    scene.add(portalTorus);

    const portalBaseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.55, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    portalBaseRing.rotation.x = -Math.PI / 2;
    portalBaseRing.position.set(PORTAL_POS.x, 0.22, PORTAL_POS.z);
    scene.add(portalBaseRing);

    // 3 Server Node Beacons (Crimson Offline -> Emerald Online)
    const serverPillarMats: THREE.MeshStandardMaterial[] = [];
    const serverRingMeshes: THREE.Mesh[] = [];

    SERVER_NODES.forEach((node) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 1.15,
        roughness: 0.25,
      });
      serverPillarMats.push(mat);

      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 2.9, 1.25),
        mat
      );
      pillar.position.set(node.x, 1.45, node.z);
      scene.add(pillar);

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xf87171,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.55, 24),
        ringMat
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(node.x, 0.24, node.z);
      scene.add(ring);
      serverRingMeshes.push(ring);
    });

    // 3D Player Marker + Directional FOV Cone
    const playerGroup = new THREE.Group();
    const chevronGeo = new THREE.ConeGeometry(0.88, 2.2, 4);
    chevronGeo.rotateX(-Math.PI / 2);
    chevronGeo.rotateZ(Math.PI / 4);
    const chevronMesh = new THREE.Mesh(
      chevronGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    chevronMesh.position.y = 1.65;
    playerGroup.add(chevronMesh);

    const haloRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    haloRing.rotation.x = -Math.PI / 2;
    haloRing.position.y = 0.32;
    playerGroup.add(haloRing);

    const coneGeo = new THREE.ConeGeometry(3.4, 5.8, 16, 1, true);
    coneGeo.translate(0, -2.9, 0);
    coneGeo.rotateX(Math.PI / 2);
    const fovCone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    fovCone.position.y = 1.3;
    playerGroup.add(fovCone);
    scene.add(playerGroup);

    let animId = 0;
    const camTarget = new THREE.Vector3();
    const smoothPos = new THREE.Vector3(poseRef.current.x, 0, poseRef.current.z);

    const handleResize = () => {
      const nw = container.clientWidth || 224;
      const nh = container.clientHeight || 224;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", handleResize);

    const renderLoop = () => {
      animId = requestAnimationFrame(renderLoop);
      const t = performance.now() * 0.001;
      const pose = poseRef.current;

      playerGroup.position.set(pose.x, 0, pose.z);
      playerGroup.rotation.y = pose.yaw;

      const activeList = serversActiveRef.current;
      let onlineCount = 0;
      for (let i = 0; i < SERVER_NODES.length; i++) {
        const isOn = !!activeList[i];
        if (isOn) onlineCount++;
        const mat = serverPillarMats[i];
        const ring = serverRingMeshes[i];
        if (isOn) {
          mat.color.setHex(0x10b981);
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 1.15;
          (ring.material as THREE.MeshBasicMaterial).color.setHex(0x34d399);
          ring.scale.setScalar(1.0);
        } else {
          const pulse = 0.75 + Math.sin(t * 5 + i) * 0.45;
          mat.color.setHex(0xef4444);
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = pulse;
          (ring.material as THREE.MeshBasicMaterial).color.setHex(0xf87171);
          const s = 1.0 + Math.sin(t * 4 + i) * 0.22;
          ring.scale.set(s, s, 1);
        }
      }

      if (onlineCount >= SERVER_NODES.length) {
        portalMat.color.setHex(0x22d3ee);
        portalMat.emissive.setHex(0x22d3ee);
        portalMat.emissiveIntensity = 1.45 + Math.sin(t * 6) * 0.35;
        (portalBaseRing.material as THREE.MeshBasicMaterial).color.setHex(0x67e8f9);
      } else {
        portalMat.color.setHex(0xef4444);
        portalMat.emissive.setHex(0x991b1b);
        portalMat.emissiveIntensity = 0.75;
      }

      smoothPos.x += (pose.x - smoothPos.x) * 0.14;
      smoothPos.z += (pose.z - smoothPos.z) * 0.14;

      camera.position.set(smoothPos.x, 25, smoothPos.z + 21);
      camTarget.set(smoothPos.x, 0.5, smoothPos.z - 2.0);
      camera.lookAt(camTarget);

      renderer.render(scene, camera);
    };

    renderLoop();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [poseRef]);

  return (
    <div
      className="pointer-events-none select-none rounded-xl border border-cyan-500/45 bg-slate-950/90 shadow-[0_0_28px_rgba(34,211,238,0.22)] backdrop-blur-md overflow-hidden"
      data-testid="bunker-minimap-3d"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-cyan-500/25 bg-cyan-950/40 font-mono text-[10px] tracking-wider">
        <span className="text-cyan-300 font-bold flex items-center gap-1.5 shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
          3D MAP
        </span>
        <span className="text-amber-300/90 font-semibold truncate">
          {currentZoneCode}
        </span>
      </div>

      <div
        ref={mountRef}
        className="w-[180px] h-[180px] sm:w-[224px] sm:h-[224px] relative"
      >
        <div className="absolute top-1.5 left-2 font-mono text-[9px] text-cyan-400/70 tracking-widest">
          N ↑
        </div>
        <div className="absolute bottom-1.5 right-2 font-mono text-[9px] text-slate-400/80">
          3D ISO
        </div>
      </div>

      <div className="px-2.5 py-1.5 border-t border-white/10 bg-black/75 font-mono text-[10px] text-slate-300 truncate max-w-[224px]">
        <span className="text-cyan-400">LOC:</span> {currentZoneName}
      </div>
    </div>
  );
};
