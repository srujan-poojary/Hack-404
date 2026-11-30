"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import {
  CheckCircle2,
  Compass,
  Flashlight,
  RotateCcw,
  ShieldAlert,
  Terminal,
  Zap,
} from "lucide-react";
import { sound } from "@/lib/audio";
import {
  EYE_HEIGHT,
  getZoneAt,
  PLAYER_SPAWN,
  PORTAL_POS,
  resolvePlayerMovement,
  SERVER_NODES,
  ZoneMeta,
} from "./bunker/bunkerLayout";
import { createBunkerTextures } from "./bunker/bunkerTextures";
import {
  buildBunkerSceneGeometry,
  createFppHandsRig,
} from "./bunker/bunkerGeometry";
import { BunkerMinimap3D, PlayerPoseRef } from "./bunker/BunkerMinimap3D";

interface BunkerWorldProps {
  onBackToMorpheus?: () => void;
  suggestedRoute?: string;
}

/**
 * Red Pill destination: Strict First-Person Perspective (FPP-only) haunted
 * multi-turn sci-fi facility featuring 3 winding wings with unique spatial
 * anomalies, shader-driven South Stargate Return Portal, and a 3D mini-map.
 */
export const BunkerWorld: React.FC<BunkerWorldProps> = ({
  onBackToMorpheus,
  suggestedRoute = "/",
}) => {
  const router = useRouter();
  const mountRef = useRef<HTMLDivElement>(null);

  const poseRef = useRef<PlayerPoseRef>({
    x: PLAYER_SPAWN.x,
    z: PLAYER_SPAWN.z,
    yaw: PLAYER_SPAWN.yaw,
  });

  const [serversActive, setServersActive] = useState<boolean[]>([
    false,
    false,
    false,
  ]);
  const serversActiveRef = useRef<boolean[]>([false, false, false]);

  const [currentZone, setCurrentZone] = useState<ZoneMeta>(() =>
    getZoneAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z)
  );
  const [nearServerIdx, setNearServerIdx] = useState<number | null>(null);
  const [nearPortal, setNearPortal] = useState(false);
  const [flashlightOn, setFlashlightOn] = useState(true);
  const flashlightOnRef = useRef(true);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const extractingRef = useRef(false);
  const [statusLog, setStatusLog] = useState<string>(
    "RED PILL LINK ACTIVE // FOLLOW CONDUITS INTO THE 3 WINDING WINGS"
  );

  const interactTriggerRef = useRef<(() => void) | null>(null);
  const handReachAnimRef = useRef(0);
  const sceneHandlesRef = useRef<ReturnType<typeof buildBunkerSceneGeometry> | null>(
    null
  );

  const onlineCount = serversActive.filter(Boolean).length;
  const allOnline = onlineCount === SERVER_NODES.length;

  const activateServer = useCallback((idx: number) => {
    if (serversActiveRef.current[idx]) return;

    const updated = [...serversActiveRef.current];
    updated[idx] = true;
    serversActiveRef.current = updated;
    setServersActive(updated);

    handReachAnimRef.current = 1.0;
    sound.playBreakerSwitch();
    sound.playConsoleBoot();

    const handles = sceneHandlesRef.current;
    if (handles) {
      const srv = handles.servers[idx];
      if (srv) {
        srv.screenMat.map = srv.onlineTex;
        srv.screenMat.needsUpdate = true;
        srv.ledStripMat.color.setHex(0x10b981);
        srv.beaconLight.color.setHex(0x10b981);
        srv.beaconLight.intensity = 8.5;
        srv.leverHandle.rotation.x = 0.55;
      }

      // Light up that wing's floor conduit line leading back to the Return Portal!
      const conduitMat = handles.conduitMats[idx];
      if (conduitMat) {
        conduitMat.color.setHex(0x22d3ee);
      }

      // Update corresponding wing lock bar above the Return Portal gate
      const lockMat = handles.portal.wingLockMats[idx];
      if (lockMat) {
        lockMat.color.setHex(0x10b981);
      }
    }

    const total = updated.filter(Boolean).length;
    const node = SERVER_NODES[idx];
    if (total === SERVER_NODES.length) {
      sound.playPowerSurge();
      setStatusLog(
        `ALL 3 WING SERVERS ONLINE // RETURN TO SOUTH PORTAL BAY TO EXIT!`
      );
    } else {
      setStatusLog(
        `${node.code} STABILIZED (${total}/3) // FOLLOW CYAN CONDUIT OR EXPLORE NEXT WING`
      );
    }
  }, []);

  const triggerExtraction = useCallback(() => {
    if (extractingRef.current) return;
    extractingRef.current = true;
    setExtracting(true);
    setStatusLog("STARGATE HORIZON LOCKED // WARPING BACK TO SAFE ROUTE...");
    sound.playPortalWarp();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    setTimeout(() => {
      router.push(suggestedRoute);
    }, 1050);
  }, [router, suggestedRoute]);

  const handleToggleFlashlight = useCallback(() => {
    flashlightOnRef.current = !flashlightOnRef.current;
    setFlashlightOn(flashlightOnRef.current);
    sound.playFlashlightClick();
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05080d);
    scene.fog = new THREE.FogExp2(0x05080d, 0.031);

    const camera = new THREE.PerspectiveCamera(72, width / height, 0.08, 130);
    camera.rotation.order = "YXZ";
    camera.position.set(PLAYER_SPAWN.x, EYE_HEIGHT, PLAYER_SPAWN.z);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const hemiLight = new THREE.HemisphereLight(0x527394, 0x0f151f, 0.92);
    scene.add(hemiLight);
    scene.add(new THREE.AmbientLight(0x28384a, 0.7));

    // Soft wide-feathered FPP Tactical Light (zero hard circular glare dots on nearby walls)
    const flashlight = new THREE.SpotLight(
      0xdbeafe,
      12.5,
      28.0,
      Math.PI / 3.1,
      0.96,
      1.45
    );
    flashlight.position.set(0.0, -0.04, -0.46);
    flashlight.castShadow = true;
    flashlight.shadow.mapSize.set(1024, 1024);
    flashlight.shadow.bias = -0.0005;
    camera.add(flashlight);

    const flashTarget = new THREE.Object3D();
    flashTarget.position.set(0, -0.08, -11);
    camera.add(flashTarget);
    flashlight.target = flashTarget;

    const fppHands = createFppHandsRig();
    camera.add(fppHands.root);

    const textures = createBunkerTextures(
      renderer.capabilities.getMaxAnisotropy()
    );
    const handles = buildBunkerSceneGeometry(scene, textures);
    sceneHandlesRef.current = handles;

    let px = PLAYER_SPAWN.x;
    let pz = PLAYER_SPAWN.z;
    let yaw = PLAYER_SPAWN.yaw;
    let pitch = 0;

    let movePhase = 0;
    let stepAccum = 0;
    let bobOffset = 0;
    let lastZoneId = "";
    let lastNearSrv: number | null = null;
    let lastNearPortal = false;
    let boltAccum = 0;

    const keys = new Set<string>();
    let isDragging = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const canvas = renderer.domElement;

    const handleCanvasClick = () => {
      sound.init();
      if (lastNearSrv !== null && !serversActiveRef.current[lastNearSrv]) {
        activateServer(lastNearSrv);
        return;
      }
      if (
        lastNearPortal &&
        serversActiveRef.current.filter(Boolean).length === SERVER_NODES.length
      ) {
        triggerExtraction();
        return;
      }
      if (!document.pointerLockElement && canvas.requestPointerLock) {
        try {
          canvas.requestPointerLock();
        } catch {
          // Graceful fallback in headless contexts
        }
      }
    };

    const handlePointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === canvas);
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvas) {
        isDragging = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      }
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const sensitivity = 0.0023;
      if (document.pointerLockElement === canvas) {
        yaw -= e.movementX * sensitivity;
        pitch = THREE.MathUtils.clamp(
          pitch - e.movementY * sensitivity,
          -1.15,
          1.15
        );
      } else if (isDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        yaw -= dx * sensitivity * 1.4;
        pitch = THREE.MathUtils.clamp(
          pitch - dy * sensitivity * 1.4,
          -1.15,
          1.15
        );
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        code === "Space" ||
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight"
      ) {
        e.preventDefault();
      }
      keys.add(code);

      if (code === "KeyF") {
        handleToggleFlashlight();
      } else if (code === "KeyE" || code === "Space") {
        interactTriggerRef.current?.();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const handleResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    interactTriggerRef.current = () => {
      if (lastNearSrv !== null && !serversActiveRef.current[lastNearSrv]) {
        activateServer(lastNearSrv);
      } else if (
        lastNearPortal &&
        serversActiveRef.current.filter(Boolean).length === SERVER_NODES.length
      ) {
        triggerExtraction();
      } else {
        handReachAnimRef.current = 0.55;
      }
    };

    canvas.addEventListener("click", handleCanvasClick);
    document.addEventListener("pointerlockchange", handlePointerLockChange);
    window.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("resize", handleResize);

    let animId = 0;
    let prevTime = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - prevTime) * 0.001, 0.05);
      prevTime = now;
      const elapsed = now * 0.001;

      const turnRate = 2.05;
      if (keys.has("ArrowLeft") || keys.has("KeyQ")) yaw += turnRate * dt;
      if (keys.has("ArrowRight")) yaw -= turnRate * dt;

      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      let wishX = 0;
      let wishZ = 0;
      if (keys.has("KeyW") || keys.has("ArrowUp")) {
        wishX += fwdX;
        wishZ += fwdZ;
      }
      if (keys.has("KeyS") || keys.has("ArrowDown")) {
        wishX -= fwdX;
        wishZ -= fwdZ;
      }
      if (keys.has("KeyD")) {
        wishX += rightX;
        wishZ += rightZ;
      }
      if (keys.has("KeyA")) {
        wishX -= rightX;
        wishZ -= rightZ;
      }

      const wishLen = Math.hypot(wishX, wishZ);
      const isMoving = wishLen > 0.01;
      const isSprinting =
        keys.has("ShiftLeft") || keys.has("ShiftRight");
      const speed = isSprinting ? 6.5 : 4.45;

      if (isMoving) {
        const nx = (wishX / wishLen) * speed * dt;
        const nz = (wishZ / wishLen) * speed * dt;
        const resolved = resolvePlayerMovement(px + nx, pz + nz);
        px = resolved.x;
        pz = resolved.z;

        const strideRate = isSprinting ? 11.5 : 8.2;
        movePhase += dt * strideRate;
        stepAccum += dt * strideRate;
        if (stepAccum >= Math.PI) {
          stepAccum -= Math.PI;
          sound.playFootstep();
        }
      } else {
        movePhase += dt * 1.4;
      }

      poseRef.current.x = px;
      poseRef.current.z = pz;
      poseRef.current.yaw = yaw;

      const targetBob = isMoving
        ? Math.sin(movePhase * 2) * 0.036
        : Math.sin(movePhase) * 0.007;
      bobOffset += (targetBob - bobOffset) * Math.min(1, dt * 14);

      camera.position.set(px, EYE_HEIGHT + bobOffset, pz);
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      // FPP Hands Walk Sway & Reach Interact Motion
      const swayX = isMoving ? Math.cos(movePhase) * 0.013 : 0;
      const swayY = isMoving
        ? Math.abs(Math.sin(movePhase)) * -0.015
        : Math.sin(elapsed * 1.8) * 0.004;

      if (handReachAnimRef.current > 0) {
        handReachAnimRef.current = Math.max(0, handReachAnimRef.current - dt * 2.6);
      }
      const reachEase = Math.sin(handReachAnimRef.current * Math.PI);

      fppHands.leftArm.position.set(
        -0.27 + swayX,
        -0.22 + swayY,
        -0.35 - (isMoving ? Math.sin(movePhase) * 0.011 : 0)
      );
      fppHands.leftArm.rotation.set(
        0.14 + (isMoving ? Math.sin(movePhase) * 0.03 : 0),
        -0.22,
        -0.18
      );
      fppHands.rightArm.position.set(
        0.27 + swayX - reachEase * 0.09,
        -0.23 + swayY + reachEase * 0.08,
        -0.35 - reachEase * 0.19
      );
      fppHands.rightArm.rotation.set(
        0.1 + reachEase * 0.34,
        0.24 - reachEase * 0.16,
        0.16
      );

      flashlight.intensity = flashlightOnRef.current ? 12.5 : 0;

      // Haunted Light Flicker
      for (let i = 0; i < handles.flickerLights.length; i++) {
        const fl = handles.flickerLights[i];
        const wave =
          Math.sin(elapsed * fl.flickerSpeed + fl.seed) *
          Math.sin(elapsed * fl.flickerSpeed * 2.7 + fl.seed * 0.5);
        const stutter = wave > 0.78 ? 0.36 : 0.9 + wave * 0.12;
        fl.light.intensity = fl.baseIntensity * stutter;
        fl.emissiveMat.color.setRGB(
          stutter * 0.8 + 0.2,
          stutter * 0.8 + 0.2,
          stutter * 0.8 + 0.2
        );
      }

      const [alphaOn, betaOn, gammaOn] = serversActiveRef.current;
      const allSynced = alphaOn && betaOn && gammaOn;

      // =====================================================================
      // Animate South Return Stargate Portal Shader & Chevrons
      // =====================================================================
      handles.portal.shaderMat.uniforms.uTime.value = elapsed;
      const targetActive = allSynced ? 1.0 : 0.0;
      handles.portal.shaderMat.uniforms.uActive.value +=
        (targetActive - handles.portal.shaderMat.uniforms.uActive.value) *
        Math.min(1, dt * 3.0);

      handles.portal.outerRing.rotation.z = elapsed * (allSynced ? 1.4 : 0.25);
      handles.portal.innerRing.rotation.z = -elapsed * (allSynced ? 2.1 : 0.4);
      (handles.portal.outerRing.material as THREE.MeshBasicMaterial).color.setHex(
        allSynced ? 0x22d3ee : 0xf59e0b
      );
      (handles.portal.innerRing.material as THREE.MeshBasicMaterial).color.setHex(
        allSynced ? 0x10b981 : 0xef4444
      );
      handles.portal.light.color.setHex(allSynced ? 0x22d3ee : 0xef4444);
      handles.portal.light.intensity = allSynced
        ? 14.0 + Math.sin(elapsed * 5) * 3.0
        : 5.5;
      handles.portal.chevronMats.forEach((cMat, cIdx) => {
        if (allSynced) {
          cMat.color.setHex(0x34d399);
        } else {
          const wave = Math.floor(elapsed * 4) % 12 === cIdx;
          cMat.color.setHex(wave ? 0xf59e0b : 0x451a03);
        }
      });

      // =====================================================================
      // WING A UNIQUE EVENT: Cryo Turbine, Breached Frost Vapor & Stasis Specimen
      // =====================================================================
      handles.wingAlpha.turbineRotor.rotation.y += dt * (alphaOn ? 1.8 : 7.5);
      handles.wingAlpha.mistRings.forEach((mr, idx) => {
        const pulse = 1.0 + Math.sin(elapsed * 2.4 + idx * 1.5) * 0.14;
        mr.scale.set(pulse, pulse, 1);
        mr.rotation.z = elapsed * (idx % 2 === 0 ? 0.35 : -0.35);
      });
      const jitter = alphaOn ? 0 : (Math.sin(elapsed * 37) > 0.7 ? 0.06 : 0);
      handles.wingAlpha.specimenGroup.position.set(
        -20.25 + jitter,
        1.55 + Math.sin(elapsed * 2.1) * 0.08,
        -12.6
      );
      handles.wingAlpha.specimenGroup.rotation.y = elapsed * (alphaOn ? 0.4 : 1.3);
      handles.wingAlpha.specimenMat.opacity = alphaOn
        ? 0.45
        : 0.45 + Math.sin(elapsed * 19) * 0.3;
      handles.wingAlpha.cryoLight.intensity = alphaOn
        ? 9.0
        : 6.5 + Math.sin(elapsed * 11) * 2.5;

      // =====================================================================
      // WING B UNIQUE EVENT: Zero-G Floating Debris & Arcing Plasma Reactor
      // =====================================================================
      handles.wingBeta.coreMesh.rotation.x = elapsed * (betaOn ? 0.6 : 1.8);
      handles.wingBeta.coreMesh.rotation.y = elapsed * (betaOn ? 0.8 : 2.3);
      (handles.wingBeta.coreMesh.material as THREE.MeshBasicMaterial).color.setHex(
        betaOn ? 0x22d3ee : 0xf97316
      );
      handles.wingBeta.coreGyros.forEach((g, idx) => {
        const s = betaOn ? 0.9 : 2.8;
        g.rotation.x = elapsed * s * (idx % 2 === 0 ? 1 : -1.1);
        g.rotation.y = elapsed * s * 0.7;
        (g.material as THREE.MeshBasicMaterial).color.setHex(
          betaOn ? 0x10b981 : idx === 1 ? 0xfbbf24 : 0xf97316
        );
      });
      handles.wingBeta.debris.forEach((item) => {
        const floatAmp = betaOn ? 0.08 : 0.42;
        const speedMul = betaOn ? 0.4 : 1.0;
        item.mesh.position.y =
          (betaOn ? 0.35 : item.basePos.y) +
          Math.sin(elapsed * item.bobSpeed + item.phase) * floatAmp;
        item.mesh.rotation.x += dt * item.rotVel.x * speedMul;
        item.mesh.rotation.y += dt * item.rotVel.y * speedMul;
      });
      handles.wingBeta.reactorLight.color.setHex(betaOn ? 0x22d3ee : 0xf97316);

      // Update plasma arc bolts periodically without allocating arrays
      boltAccum += dt;
      if (boltAccum > 0.08) {
        boltAccum = 0;
        handles.wingBeta.boltLines.forEach((line, bIdx) => {
          line.visible = !betaOn;
          if (!betaOn) {
            const attr = line.geometry.getAttribute(
              "position"
            ) as THREE.BufferAttribute;
            const ang = elapsed * 1.4 + bIdx * 2.1;
            const endX = Math.cos(ang) * 2.3;
            const endZ = -29.25 + Math.sin(ang) * 2.3;
            for (let k = 0; k < attr.count; k++) {
              const u = k / (attr.count - 1);
              const jag = k === 0 || k === attr.count - 1 ? 0 : (Math.random() - 0.5) * 0.55;
              attr.setXYZ(
                k,
                THREE.MathUtils.lerp(0, endX, u) + jag,
                THREE.MathUtils.lerp(1.75, 1.55 + Math.sin(ang * 2) * 0.7, u) + jag,
                THREE.MathUtils.lerp(-29.25, endZ, u) + jag
              );
            }
            attr.needsUpdate = true;
          }
        });
      }

      // =====================================================================
      // WING C UNIQUE EVENT: Sweeping Security Lasers & Spectral Wraith Entity
      // =====================================================================
      handles.wingGamma.laserGroup.rotation.y =
        elapsed * (gammaOn ? 0.65 : 1.75);
      handles.wingGamma.laserMats.forEach((lm) => {
        lm.color.setHex(gammaOn ? 0x10b981 : 0xef4444);
        lm.opacity = gammaOn ? 0.2 : 0.45;
      });
      handles.wingGamma.rackLeds.forEach((rl) => {
        rl.color.setHex(gammaOn ? 0x10b981 : 0xef4444);
      });
      if (gammaOn) {
        handles.wingGamma.wraithGroup.visible = false;
      } else {
        handles.wingGamma.wraithGroup.visible = true;
        handles.wingGamma.wraithGroup.position.set(
          21.5 + Math.sin(elapsed * 0.9) * 1.8,
          1.55 + Math.sin(elapsed * 2.2) * 0.2,
          -6.75 + Math.cos(elapsed * 0.75) * 2.4
        );
        handles.wingGamma.wraithGroup.lookAt(px, 1.55, pz);
        handles.wingGamma.wraithMat.opacity =
          0.35 + Math.abs(Math.sin(elapsed * 3.1)) * 0.4;
      }

      handles.dustPoints.rotation.y = elapsed * 0.02;

      // Zone & Proximity Updates
      const zone = getZoneAt(px, pz);
      if (zone.id !== lastZoneId) {
        lastZoneId = zone.id;
        setCurrentZone(zone);
      }

      let foundSrv: number | null = null;
      for (let i = 0; i < SERVER_NODES.length; i++) {
        const n = SERVER_NODES[i];
        const d = Math.hypot(px - n.x, pz - n.z);
        if (d < 3.45) {
          foundSrv = i;
          break;
        }
      }
      if (foundSrv !== lastNearSrv) {
        lastNearSrv = foundSrv;
        setNearServerIdx(foundSrv);
      }

      const distPortal = Math.hypot(px - PORTAL_POS.x, pz - PORTAL_POS.z);
      const isNearPortal = distPortal < 2.9;
      if (isNearPortal !== lastNearPortal) {
        lastNearPortal = isNearPortal;
        setNearPortal(isNearPortal);
      }

      if (allSynced && distPortal < 1.35) {
        triggerExtraction();
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener("click", handleCanvasClick);
      document.removeEventListener(
        "pointerlockchange",
        handlePointerLockChange
      );
      window.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("resize", handleResize);
      if (document.pointerLockElement === canvas) {
        document.exitPointerLock?.();
      }
      handles.dispose();
      textures.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [activateServer, handleToggleFlashlight, triggerExtraction]);

  const targetServer =
    nearServerIdx !== null ? SERVER_NODES[nearServerIdx] : null;
  const targetServerOnline =
    nearServerIdx !== null ? serversActive[nearServerIdx] : false;

  return (
    <div
      className="fixed inset-0 bg-[#05080d] text-slate-100 select-none overflow-hidden font-mono"
      data-testid="bunker-fpp-world"
    >
      <div ref={mountRef} className="w-full h-full cursor-crosshair" />

      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at center, transparent 58%, rgba(2, 6, 12, 0.72) 100%)",
        }}
      />

      {/* TOP-LEFT: Wing Objectives & Telemetry Log */}
      <div className="pointer-events-none fixed top-4 left-4 z-20 flex flex-col gap-2.5 max-w-[300px] sm:max-w-[340px]">
        <div className="rounded-xl border border-red-500/40 bg-slate-950/85 backdrop-blur-md px-4 py-3 shadow-[0_0_24px_rgba(239,68,68,0.18)]">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="flex items-center gap-2 text-xs font-bold tracking-wider text-red-400">
              <ShieldAlert className="w-4 h-4 animate-pulse" />
              RED PILL // DECK C
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                allOnline
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                  : "bg-red-500/20 text-red-300 border border-red-500/40"
              }`}
            >
              {onlineCount}/{SERVER_NODES.length} ONLINE
            </span>
          </div>

          <div className="space-y-1.5 text-[11px]">
            {SERVER_NODES.map((srv) => {
              const online = serversActive[srv.id];
              return (
                <div
                  key={srv.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-colors ${
                    online
                      ? "bg-emerald-950/45 border-emerald-500/40 text-emerald-300"
                      : "bg-black/45 border-white/10 text-slate-300"
                  }`}
                >
                  <span className="truncate font-semibold">{srv.code}</span>
                  <span className="flex items-center gap-1 text-[10px]">
                    {online ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ONLINE
                      </>
                    ) : (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-ping" />
                        OFFLINE
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-cyan-500/30 bg-black/75 backdrop-blur-sm px-3 py-1.5 text-[10px] text-cyan-300 tracking-wide">
          &gt; {statusLog}
        </div>
      </div>

      {/* TOP-RIGHT: 3D Mini-Map + Flashlight & Morpheus Controls */}
      <div className="fixed top-4 right-4 z-20 flex flex-col items-end gap-2">
        <BunkerMinimap3D
          poseRef={poseRef}
          serversActive={serversActive}
          currentZoneCode={currentZone.code}
          currentZoneName={currentZone.name}
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleFlashlight}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold tracking-wider backdrop-blur-md transition ${
              flashlightOn
                ? "border-cyan-400/50 bg-cyan-950/75 text-cyan-200"
                : "border-white/20 bg-black/70 text-slate-400"
            }`}
          >
            <Flashlight className="w-3.5 h-3.5" />
            LIGHT [F]: {flashlightOn ? "ON" : "OFF"}
          </button>

          {onBackToMorpheus && (
            <button
              type="button"
              onClick={() => {
                if (document.pointerLockElement) {
                  document.exitPointerLock?.();
                }
                onBackToMorpheus();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/20 bg-black/75 hover:bg-white/10 text-slate-200 text-[10px] font-bold tracking-wider backdrop-blur-md transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              MORPHEUS
            </button>
          )}
        </div>
      </div>

      {/* CENTER FPP RETICLE */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-10">
        <div
          className={`relative flex items-center justify-center transition-transform duration-150 ${
            (targetServer && !targetServerOnline) || (nearPortal && allOnline)
              ? "scale-125"
              : "scale-100"
          }`}
        >
          <div
            className={`w-1.5 h-1.5 rounded-full ${
              (targetServer && !targetServerOnline) || (nearPortal && allOnline)
                ? "bg-cyan-300 shadow-[0_0_10px_#22d3ee]"
                : "bg-white/75"
            }`}
          />
          <div className="absolute w-5 h-5 rounded-full border border-cyan-400/35" />
        </div>
      </div>

      {/* CONTEXTUAL INTERACTION PROMPT */}
      {(targetServer || nearPortal) && !extracting && (
        <div className="pointer-events-none fixed bottom-16 left-1/2 -translate-x-1/2 z-20">
          {targetServer ? (
            <div
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border backdrop-blur-md shadow-xl text-xs font-bold tracking-wider ${
                targetServerOnline
                  ? "border-emerald-400/50 bg-emerald-950/85 text-emerald-200"
                  : "border-cyan-400/60 bg-slate-950/90 text-cyan-200 animate-pulse"
              }`}
            >
              <Terminal className="w-4 h-4" />
              {targetServerOnline
                ? `${targetServer.code} ONLINE — ${targetServer.name}`
                : `[E] OR CLICK — REBOOT ${targetServer.code} (${targetServer.name})`}
            </div>
          ) : (
            <div
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border backdrop-blur-md shadow-xl text-xs font-bold tracking-wider ${
                allOnline
                  ? "border-cyan-400/70 bg-cyan-950/90 text-cyan-200 animate-pulse"
                  : "border-amber-500/50 bg-black/85 text-amber-300"
              }`}
            >
              <Zap className="w-4 h-4" />
              {allOnline
                ? `[E] OR STEP THROUGH PORTAL — RETURN TO ${suggestedRoute}`
                : `PORTAL LOCKED (${onlineCount}/3 SERVERS REBOOTED)`}
            </div>
          )}
        </div>
      )}

      {/* COMPACT CONTROLS HUD */}
      <div className="pointer-events-none fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 hidden sm:flex items-center whitespace-nowrap gap-2.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-black/75 backdrop-blur-md text-[10px] text-slate-300 tracking-wider">
        <span className="flex items-center gap-1 text-cyan-300 font-bold">
          <Compass className="w-3 h-3" />
          FPP RIG
        </span>
        <span className="text-white/25">|</span>
        <span>[WASD] WALK</span>
        <span className="text-white/25">|</span>
        <span>
          {pointerLocked
            ? "[MOUSE] LOOK ([ESC] UNLOCK)"
            : "[CLICK / DRAG / ← →] LOOK"}
        </span>
        <span className="text-white/25">|</span>
        <span>[E] INTERACT</span>
        <span className="text-white/25">|</span>
        <span>[F] LIGHT</span>
      </div>

      {/* WARP EXTRACTION OVERLAY */}
      {extracting && (
        <div className="fixed inset-0 z-50 bg-cyan-950/90 backdrop-blur-xl flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
          <p className="text-cyan-300 text-sm font-bold tracking-[0.25em]">
            STARGATE EXTRACTION INITIATED
          </p>
          <p className="text-slate-300 text-xs">
            WARPING TO {suggestedRoute}...
          </p>
        </div>
      )}
    </div>
  );
};
export default BunkerWorld;
