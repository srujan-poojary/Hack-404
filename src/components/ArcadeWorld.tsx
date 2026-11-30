"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import {
  CheckCircle2,
  Compass,
  Flashlight,
  Gamepad2,
  RotateCcw,
  Terminal,
  Zap,
} from "lucide-react";
import { sound } from "@/lib/audio";
import {
  ARCADE_EXIT_POS,
  ARCADE_EYE_H,
  ARCADE_HERO_MACHINES,
  ARCADE_SPAWN,
  resolveArcadeRoomMovement,
} from "./arcade/arcadeLayout";
import { createArcadeTextures } from "./arcade/arcadeTextures";
import {
  buildOpenArcadeScene,
  createFppHandsRig,
} from "./arcade/arcadeGeometry";
import { ArcadeCabinetGames } from "./arcade/ArcadeCabinetGames";

interface ArcadeWorldProps {
  onBackToMorpheus?: () => void;
  suggestedRoute?: string;
}

/**
 * Blue Pill destination: Open dark 1994 Haunted Gaming Parlor where the player
 * walks toward 3 colored machine spotlight beams, clears a unique haunted CRT
 * mini-game on each machine in any order, and escapes through the South Portal.
 */
export default function ArcadeWorld({
  onBackToMorpheus,
  suggestedRoute = "/",
}: ArcadeWorldProps) {
  const router = useRouter();
  const mountRef = useRef<HTMLDivElement>(null);

  const [tasksDone, setTasksDone] = useState<boolean[]>([false, false, false]);
  const tasksDoneRef = useRef<boolean[]>([false, false, false]);

  const [activeGameIdx, setActiveGameIdx] = useState<number | null>(null);
  const activeGameIdxRef = useRef<number | null>(null);

  const [nearMachineIdx, setNearMachineIdx] = useState<number | null>(null);
  const [nearPortal, setNearPortal] = useState(false);
  const [flashlightOn, setFlashlightOn] = useState(true);
  const flashlightOnRef = useRef(true);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const extractingRef = useRef(false);
  const [statusLog, setStatusLog] = useState<string>(
    "STARLIGHT ARCADE '94 // APPROACH THE 3 GLOWING MACHINES IN THE DARK"
  );

  const interactTriggerRef = useRef<(() => void) | null>(null);
  const handReachAnimRef = useRef(0);
  const clawGrabAnimRef = useRef(0);
  const handlesRef = useRef<ReturnType<typeof buildOpenArcadeScene> | null>(null);
  const texturesRef = useRef<ReturnType<typeof createArcadeTextures> | null>(null);

  const doneCount = tasksDone.filter(Boolean).length;
  const allCleared = doneCount === ARCADE_HERO_MACHINES.length;

  const openMachineMiniGame = useCallback((idx: number) => {
    if (tasksDoneRef.current[idx]) return;
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    handReachAnimRef.current = 1.0;
    sound.playFlashlightClick();
    activeGameIdxRef.current = idx;
    setActiveGameIdx(idx);
  }, []);

  const closeMachineMiniGame = useCallback(() => {
    activeGameIdxRef.current = null;
    setActiveGameIdx(null);
  }, []);

  const handleTaskCompleted = useCallback((idx: number) => {
    activeGameIdxRef.current = null;
    setActiveGameIdx(null);

    if (tasksDoneRef.current[idx]) return;
    const updated = [...tasksDoneRef.current];
    updated[idx] = true;
    tasksDoneRef.current = updated;
    setTasksDone(updated);

    const handles = handlesRef.current;
    const tex = texturesRef.current;

    if (handles && tex) {
      if (idx === 0) {
        clawGrabAnimRef.current = 1.0;
        handles.machines.claw.spot.color.setHex(0x10b981);
        handles.machines.claw.beamMat.color.setHex(0x10b981);
        handles.machines.claw.poolMat.color.setHex(0x10b981);
        handles.machines.claw.eyeMat.color.setHex(0x10b981);
      } else if (idx === 1) {
        handles.machines.polybius.spot.color.setHex(0x10b981);
        handles.machines.polybius.beamMat.color.setHex(0x10b981);
        handles.machines.polybius.poolMat.color.setHex(0x10b981);
        handles.machines.polybius.screenMat.map = tex.crtPurgedScreenTex;
        handles.machines.polybius.screenMat.needsUpdate = true;
        handles.machines.polybius.staticCubes.forEach((c) => {
          c.visible = false;
        });
      } else if (idx === 2) {
        handles.machines.shooter.spot.color.setHex(0x10b981);
        handles.machines.shooter.beamMat.color.setHex(0x10b981);
        handles.machines.shooter.poolMat.color.setHex(0x10b981);
        handles.machines.shooter.screenMat.map = tex.fuseOnlineTex;
        handles.machines.shooter.screenMat.needsUpdate = true;
      }

      const conduit = handles.conduitMats[idx];
      if (conduit) conduit.color.setHex(0x22d3ee);
      const bar = handles.exitPortal.lockBars[idx];
      if (bar) bar.color.setHex(0x10b981);
    }

    const total = updated.filter(Boolean).length;
    const mach = ARCADE_HERO_MACHINES[idx];
    if (total === ARCADE_HERO_MACHINES.length) {
      sound.playPowerSurge();
      setStatusLog(
        "ALL 3 ARCADE MACHINES CLEARED // STEP INTO SOUTH EXIT PORTAL BEHIND SPAWN!"
      );
    } else {
      setStatusLog(
        `${mach.title} CLEARED (${total}/3) // APPROACH NEXT GLOWING MACHINE`
      );
    }
  }, []);

  const triggerExitWarp = useCallback(() => {
    if (extractingRef.current) return;
    extractingRef.current = true;
    setExtracting(true);
    setStatusLog("PORTAL ACTIVATED // ESCAPING STARLIGHT ARCADE...");
    sound.playArcadeWarp();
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

    // Haunted neon indigo twilight balance: spooky dark depth while walls, cabinets & FPP gloves stay readable
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050410);
    scene.fog = new THREE.FogExp2(0x050410, 0.022);

    const camera = new THREE.PerspectiveCamera(72, width / height, 0.08, 120);
    camera.rotation.order = "YXZ";
    camera.position.set(ARCADE_SPAWN.x, ARCADE_EYE_H, ARCADE_SPAWN.z);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Balanced atmospheric light so silhouettes & walls look dark-haunted without pitch blackness
    scene.add(new THREE.HemisphereLight(0x7c6cb8, 0x1c1630, 1.48));
    scene.add(new THREE.AmbientLight(0x34285a, 1.15));

    // Soft-feathered handheld FPP flashlight ahead of viewmodel gloves
    const flashlight = new THREE.SpotLight(
      0xe0f2fe,
      14.5,
      30.0,
      Math.PI / 2.8,
      0.96,
      1.35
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

    const fppHands = createFppHandsRig(true);
    camera.add(fppHands.root);

    const textures = createArcadeTextures(
      renderer.capabilities.getMaxAnisotropy()
    );
    texturesRef.current = textures;
    const handles = buildOpenArcadeScene(scene, textures);
    handlesRef.current = handles;

    let px = ARCADE_SPAWN.x;
    let pz = ARCADE_SPAWN.z;
    let yaw = ARCADE_SPAWN.yaw;
    let pitch = 0;

    let movePhase = 0;
    let stepAccum = 0;
    let bobOffset = 0;
    let lastNearMach: number | null = null;
    let lastNearPortal = false;

    const keys = new Set<string>();
    let isDragging = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    const canvas = renderer.domElement;

    const handleCanvasClick = () => {
      if (activeGameIdxRef.current !== null) return;
      sound.init();
      if (lastNearMach !== null && !tasksDoneRef.current[lastNearMach]) {
        openMachineMiniGame(lastNearMach);
        return;
      }
      if (
        lastNearPortal &&
        tasksDoneRef.current.filter(Boolean).length === ARCADE_HERO_MACHINES.length
      ) {
        triggerExitWarp();
        return;
      }
      if (!document.pointerLockElement && canvas.requestPointerLock) {
        try {
          Promise.resolve(canvas.requestPointerLock()).catch(() => {});
        } catch {}
      }
    };

    const handlePointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === canvas);
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (activeGameIdxRef.current !== null) return;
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
      if (activeGameIdxRef.current !== null) return;
      const sens = 0.0023;
      if (document.pointerLockElement === canvas) {
        yaw -= e.movementX * sens;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * sens, -1.15, 1.15);
      } else if (isDragging) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        yaw -= dx * sens * 1.4;
        pitch = THREE.MathUtils.clamp(pitch - dy * sens * 1.4, -1.15, 1.15);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeGameIdxRef.current !== null) return;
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
      if (lastNearMach !== null && !tasksDoneRef.current[lastNearMach]) {
        openMachineMiniGame(lastNearMach);
      } else if (
        lastNearPortal &&
        tasksDoneRef.current.filter(Boolean).length === ARCADE_HERO_MACHINES.length
      ) {
        triggerExitWarp();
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

      const playingMiniGame = activeGameIdxRef.current !== null;

      if (!playingMiniGame) {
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
        const isSprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
        const speed = isSprinting ? 6.8 : 4.65;

        if (isMoving) {
          const nx = (wishX / wishLen) * speed * dt;
          const nz = (wishZ / wishLen) * speed * dt;
          const resolved = resolveArcadeRoomMovement(px + nx, pz + nz);
          px = resolved.x;
          pz = resolved.z;

          const stride = isSprinting ? 11.5 : 8.2;
          movePhase += dt * stride;
          stepAccum += dt * stride;
          if (stepAccum >= Math.PI) {
            stepAccum -= Math.PI;
            sound.playArcadeFootstep();
          }
        } else {
          movePhase += dt * 1.4;
        }

        const targetBob = isMoving
          ? Math.sin(movePhase * 2) * 0.034
          : Math.sin(movePhase) * 0.006;
        bobOffset += (targetBob - bobOffset) * Math.min(1, dt * 14);
      }

      camera.position.set(px, ARCADE_EYE_H + bobOffset, pz);
      camera.rotation.y = yaw;
      camera.rotation.x = pitch;

      const swayX = Math.cos(movePhase) * 0.01;
      const swayY = Math.sin(elapsed * 1.8) * 0.004;
      if (handReachAnimRef.current > 0) {
        handReachAnimRef.current = Math.max(0, handReachAnimRef.current - dt * 2.6);
      }
      const reachEase = Math.sin(handReachAnimRef.current * Math.PI);

      fppHands.leftArm.position.set(-0.27 + swayX, -0.22 + swayY, -0.35);
      fppHands.rightArm.position.set(
        0.27 + swayX - reachEase * 0.09,
        -0.23 + swayY + reachEase * 0.08,
        -0.35 - reachEase * 0.19
      );

      flashlight.intensity = flashlightOnRef.current ? 14.5 : 0;

      const [t0, t1, t2] = tasksDoneRef.current;
      const allDone = t0 && t1 && t2;

      // Subtle eerie flicker on hero spotlight intensities until cured
      handles.machines.claw.spot.intensity = t0
        ? 26
        : 32 + Math.sin(elapsed * 7) * 4;
      handles.machines.polybius.spot.intensity = t1
        ? 26
        : 32 + Math.sin(elapsed * 13) * 6;
      handles.machines.shooter.spot.intensity = t2
        ? 26
        : 32 + Math.sin(elapsed * 9) * 5;

      // Machine 1: Cursed Claw Ghost tracking & grab anim
      if (t0) {
        if (clawGrabAnimRef.current > 0) {
          clawGrabAnimRef.current = Math.max(0, clawGrabAnimRef.current - dt * 0.9);
          const dip = Math.sin(clawGrabAnimRef.current * Math.PI);
          handles.machines.claw.craneArm.position.y = 2.52 - dip * 0.8;
        }
        handles.machines.claw.tokenMesh.visible = false;
        handles.machines.claw.ghostGroup.position.y = 1.42;
      } else {
        handles.machines.claw.craneArm.rotation.z = Math.sin(elapsed * 1.6) * 0.06;
        handles.machines.claw.tokenMesh.rotation.y = elapsed * 2.0;
        handles.machines.claw.ghostGroup.position.y =
          1.48 + Math.sin(elapsed * 2.4) * 0.08;
        handles.machines.claw.ghostGroup.lookAt(px, 1.48, pz);
      }

      // Machine 2: Polybius tremble & drifting static cubes
      const pBase = ARCADE_HERO_MACHINES[1];
      if (!t1) {
        const j = Math.sin(elapsed * 42) > 0.78 ? 0.032 : 0;
        handles.machines.polybius.group.position.set(pBase.x + j, 0, pBase.z);
        handles.machines.polybius.staticCubes.forEach((c, idx) => {
          c.rotation.x = elapsed * (1.2 + idx * 0.2);
          c.rotation.y = elapsed * 1.5;
          c.position.y = 1.5 + Math.sin(elapsed * 2.2 + idx) * 0.32;
        });
      } else {
        handles.machines.polybius.group.position.set(pBase.x, 0, pBase.z);
      }

      // Out-of-World Cosmic Stargate Portal Vortex Animation (works cleanly across Safari/Chrome)
      const portal = handles.exitPortal;
      portal.vortexDisc.rotation.z = -elapsed * (allDone ? 1.85 : 0.35);
      portal.vortexMat.opacity = allDone ? 0.92 : 0.28 + Math.sin(elapsed * 3.0) * 0.08;
      portal.vortexMat.color.setHex(allDone ? 0xffffff : 0x581c87);
      portal.backDiscMat.color.setHex(allDone ? 0x06142e : 0x050212);

      portal.coreStar.visible = allDone;
      portal.coreStar.rotation.x = elapsed * 2.1;
      portal.coreStar.rotation.y = elapsed * 2.8;
      const coreScale = 1.0 + Math.sin(elapsed * 5.0) * 0.18;
      portal.coreStar.scale.setScalar(coreScale);

      portal.outerRing.rotation.z = elapsed * (allDone ? 1.6 : 0.25);
      portal.innerRing.rotation.z = -elapsed * (allDone ? 2.4 : 0.4);
      portal.gyroRing.visible = allDone;
      portal.gyroRing.rotation.x = elapsed * 1.9;
      portal.gyroRing.rotation.y = elapsed * 1.3;

      portal.swirlPoints.rotation.z = elapsed * (allDone ? 2.2 : 0.45);
      portal.swirlMat.opacity = allDone ? 0.95 : 0.22;
      portal.swirlMat.color.setHex(allDone ? 0x67e8f9 : 0xa855f7);

      portal.light.color.setHex(allDone ? 0x38bdf8 : 0x9333ea);
      portal.light.intensity = allDone
        ? 18.0 + Math.sin(elapsed * 6.0) * 4.0
        : 5.5;

      handles.dustPoints.rotation.y = elapsed * 0.015;

      // Proximity Detection for 3 Hero Machines + Portal
      let foundMach: number | null = null;
      for (let i = 0; i < ARCADE_HERO_MACHINES.length; i++) {
        const m = ARCADE_HERO_MACHINES[i];
        if (Math.hypot(px - m.x, pz - m.z) < 3.4) {
          foundMach = i;
          break;
        }
      }
      if (foundMach !== lastNearMach) {
        lastNearMach = foundMach;
        setNearMachineIdx(foundMach);
      }

      const dPortal = Math.hypot(px - ARCADE_EXIT_POS.x, pz - ARCADE_EXIT_POS.z);
      const isNearPortal = dPortal < 3.1;
      if (isNearPortal !== lastNearPortal) {
        lastNearPortal = isNearPortal;
        setNearPortal(isNearPortal);
      }

      if (allDone && dPortal < 1.45) {
        triggerExitWarp();
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      canvas.removeEventListener("click", handleCanvasClick);
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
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
  }, [
    handleToggleFlashlight,
    openMachineMiniGame,
    triggerExitWarp,
  ]);

  const targetMach =
    nearMachineIdx !== null ? ARCADE_HERO_MACHINES[nearMachineIdx] : null;
  const targetMachDone =
    nearMachineIdx !== null ? tasksDone[nearMachineIdx] : false;

  return (
    <div
      className="fixed inset-0 bg-[#04030b] text-slate-100 select-none overflow-hidden font-mono"
      data-testid="arcade-fpp-world"
    >
      <div ref={mountRef} className="w-full h-full cursor-crosshair" />

      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(circle at center, transparent 58%, rgba(3, 2, 10, 0.72) 100%)",
        }}
      />

      {/* TOP-LEFT: 3 Glowing Machines Progress Checklist */}
      <div className="pointer-events-none fixed top-4 left-4 z-20 flex flex-col gap-2.5 max-w-[300px] sm:max-w-[340px]">
        <div className="rounded-xl border border-cyan-500/40 bg-[#080614]/85 backdrop-blur-md px-4 py-3 shadow-[0_0_24px_rgba(34,211,238,0.16)]">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="flex items-center gap-2 text-xs font-bold tracking-wider text-cyan-300">
              <Gamepad2 className="w-4 h-4 animate-pulse text-fuchsia-400" />
              STARLIGHT ARCADE &apos;94
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                allCleared
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                  : "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
              }`}
            >
              {doneCount}/3 MACHINES
            </span>
          </div>

          <div className="space-y-1.5 text-[11px]">
            {ARCADE_HERO_MACHINES.map((m) => {
              const done = tasksDone[m.id];
              return (
                <div
                  key={m.id}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border transition-colors ${
                    done
                      ? "bg-emerald-950/45 border-emerald-500/40 text-emerald-300"
                      : "bg-black/45 border-white/10 text-slate-300"
                  }`}
                >
                  <span className="truncate font-semibold flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: done ? "#10b981" : m.accentCss }}
                    />
                    {m.title}
                  </span>
                  <span className="flex items-center gap-1 text-[10px]">
                    {done ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        CLEARED
                      </>
                    ) : (
                      "CURSED"
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-fuchsia-500/30 bg-black/75 backdrop-blur-sm px-3 py-1.5 text-[10px] text-cyan-300 tracking-wide">
          &gt; {statusLog}
        </div>
      </div>

      {/* TOP-RIGHT: Minimal Flashlight & Morpheus Return */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleFlashlight}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-[10px] font-bold tracking-wider backdrop-blur-md transition cursor-pointer ${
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
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/20 bg-black/75 hover:bg-white/10 text-slate-200 text-[10px] font-bold tracking-wider backdrop-blur-md transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            MORPHEUS
          </button>
        )}
      </div>

      {/* CENTER RETICLE */}
      {activeGameIdx === null && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-10">
          <div
            className={`relative flex items-center justify-center transition-transform duration-150 ${
              (targetMach && !targetMachDone) || (nearPortal && allCleared)
                ? "scale-125"
                : "scale-100"
            }`}
          >
            <div
              className={`w-1.5 h-1.5 rounded-full ${
                (targetMach && !targetMachDone) || (nearPortal && allCleared)
                  ? "bg-cyan-300 shadow-[0_0_10px_#22d3ee]"
                  : "bg-white/75"
              }`}
            />
            <div className="absolute w-5 h-5 rounded-full border border-cyan-400/35" />
          </div>
        </div>
      )}

      {/* CONTEXTUAL MACHINE / PORTAL ACTION PROMPT */}
      {(targetMach || nearPortal) && !extracting && activeGameIdx === null && (
        <div className="pointer-events-none fixed bottom-16 left-1/2 -translate-x-1/2 z-20">
          {targetMach ? (
            <div
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border backdrop-blur-md shadow-xl text-xs font-bold tracking-wider ${
                targetMachDone
                  ? "border-emerald-400/50 bg-emerald-950/85 text-emerald-200"
                  : "border-cyan-400/60 bg-[#080614]/90 text-cyan-200 animate-pulse"
              }`}
            >
              <Terminal className="w-4 h-4" />
              {targetMachDone
                ? `${targetMach.title} — EXORCISM COMPLETE`
                : `[E] OR CLICK — PLAY ${targetMach.title} (${targetMach.subtitle})`}
            </div>
          ) : (
            <div
              className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border backdrop-blur-md shadow-xl text-xs font-bold tracking-wider ${
                allCleared
                  ? "border-cyan-400/70 bg-cyan-950/90 text-cyan-200 animate-pulse"
                  : "border-fuchsia-500/50 bg-black/85 text-fuchsia-300"
              }`}
            >
              <Zap className="w-4 h-4" />
              {allCleared
                ? `[E] OR STEP THROUGH PORTAL — ESCAPE TO ${suggestedRoute}`
                : `PORTAL LOCKED (${doneCount}/3 MACHINES CLEARED)`}
            </div>
          )}
        </div>
      )}

      {/* COMPACT CONTROLS BAR */}
      <div className="pointer-events-none fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 hidden sm:flex items-center whitespace-nowrap gap-2.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-black/75 backdrop-blur-md text-[10px] text-slate-300 tracking-wider">
        <span className="flex items-center gap-1 text-cyan-300 font-bold">
          <Compass className="w-3 h-3" />
          OPEN PARLOR FPP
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
        <span>[E] PLAY CABINET</span>
        <span className="text-white/25">|</span>
        <span>[F] LIGHT</span>
      </div>

      {/* INTERACTIVE CABINET MINI-GAME OVERLAY */}
      {activeGameIdx !== null && (
        <ArcadeCabinetGames
          machine={ARCADE_HERO_MACHINES[activeGameIdx]}
          onComplete={() => handleTaskCompleted(activeGameIdx)}
          onClose={closeMachineMiniGame}
        />
      )}

      {/* OUT-OF-WORLD INTERDIMENSIONAL ESCAPE OVERLAY */}
      {extracting && (
        <div className="fixed inset-0 z-50 bg-[#03020c]/95 backdrop-blur-2xl flex flex-col items-center justify-center gap-4 overflow-hidden">
          <div className="relative flex items-center justify-center">
            <div className="w-48 h-48 rounded-full border-2 border-cyan-400/50 animate-ping absolute" />
            <div className="w-32 h-32 rounded-full border-4 border-fuchsia-400 border-t-cyan-300 animate-spin" />
            <div className="w-16 h-16 rounded-full bg-cyan-300/30 blur-md animate-pulse absolute" />
          </div>
          <p className="text-cyan-300 text-base font-bold tracking-[0.3em] drop-shadow-[0_0_16px_rgba(34,211,238,0.8)]">
            DIMENSION BREACH OPEN
          </p>
          <p className="text-fuchsia-200 text-xs tracking-widest">
            WARPING OUT OF SECTOR 404 -&gt; {suggestedRoute}...
          </p>
        </div>
      )}
    </div>
  );
}
