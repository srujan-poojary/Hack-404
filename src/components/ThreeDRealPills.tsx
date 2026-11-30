"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { sound } from "@/lib/audio";

export interface PillClickPoint {
  x: number;
  y: number;
}

interface ThreeDRealPillsProps {
  onHoverPill?: (pill: "blue" | "red" | null) => void;
  onSelectPill?: (pill: "blue" | "red", clickPoint: PillClickPoint) => void;
  visible?: boolean;
  unlocked?: boolean;
  selectedPill?: "blue" | "red" | null;
}

export default function ThreeDRealPills({
  onHoverPill,
  onSelectPill,
  visible = true,
  unlocked = false,
  selectedPill = null,
}: ThreeDRealPillsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Store callbacks and dynamic props in refs so useEffect never tears down on state change
  const onHoverRef = useRef(onHoverPill);
  onHoverRef.current = onHoverPill;

  const onSelectRef = useRef(onSelectPill);
  onSelectRef.current = onSelectPill;

  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const unlockedRef = useRef(unlocked);
  unlockedRef.current = unlocked;

  const selectedPillRef = useRef(selectedPill);
  selectedPillRef.current = selectedPill;

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    const scene = new THREE.Scene();

    const initW = container.clientWidth || 1;
    const initH = container.clientHeight || 1;
    const camera = new THREE.PerspectiveCamera(45, initW / initH, 0.1, 100);
    camera.position.set(0, 0, 5);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.pointerEvents = "none";

    container.appendChild(renderer.domElement);

    // ==========================================
    // MOODY JEWEL-TONE CINEMATIC LIGHTING
    // Starts subdued while pills rest locked; flares brightly on dialogue unlock
    // ==========================================
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(1.5, 4.0, 4.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.65);
    fillLight.position.set(-2.0, -1.0, 3.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.1);
    rimLight.position.set(0, 2.0, -2.0);
    scene.add(rimLight);

    const blueLight = new THREE.PointLight(0x1e78ff, 0.5, 2.8);
    blueLight.position.set(-0.88, -0.56, 0.45);
    scene.add(blueLight);

    const redLight = new THREE.PointLight(0xdc143c, 0.5, 2.8);
    redLight.position.set(0.86, -0.56, 0.45);
    scene.add(redLight);

    // ==========================================
    // PROCEDURAL CONTACT SHADOW TEXTURE
    // ==========================================
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 60);
      grad.addColorStop(0, "rgba(0, 0, 0, 0.72)");
      grad.addColorStop(0.5, "rgba(0, 0, 0, 0.32)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const shadowTex = new THREE.CanvasTexture(canvas);
    const shadowGeo = new THREE.PlaneGeometry(0.4, 0.24);

    const blueBaseX = -0.88;
    const blueBaseY = -0.60;
    const blueBaseZ = 0.04;

    const redBaseX = 0.86;
    const redBaseY = -0.60;
    const redBaseZ = 0.04;

    const blueShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const blueShadow = new THREE.Mesh(shadowGeo, blueShadowMat);
    blueShadow.position.set(blueBaseX, blueBaseY - 0.13, 0.02);
    blueShadow.rotation.z = -0.08;
    scene.add(blueShadow);

    const redShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const redShadow = new THREE.Mesh(shadowGeo, redShadowMat);
    redShadow.position.set(redBaseX, redBaseY - 0.13, 0.02);
    redShadow.rotation.z = 0.08;
    scene.add(redShadow);

    // ==========================================
    // CAPSULE GEOMETRY & DEEP JEWEL MATERIALS
    // ==========================================
    const capsuleGeo = new THREE.CapsuleGeometry(0.086, 0.19, 32, 64);

    const redMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x99081a,
      emissive: 0x330309,
      emissiveIntensity: 0.06,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.92,
      transparent: true,
      opacity: 1,
    });

    const redPill = new THREE.Mesh(capsuleGeo, redMaterial);
    // Start resting low & still inside his palm while locked
    redPill.position.set(redBaseX, redBaseY - 0.055, redBaseZ);
    redPill.rotation.z = Math.PI / 2 + 0.08;
    redPill.userData = { type: "red" };
    scene.add(redPill);

    const blueMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x093ea0,
      emissive: 0x021442,
      emissiveIntensity: 0.06,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.92,
      transparent: true,
      opacity: 1,
    });

    const bluePill = new THREE.Mesh(capsuleGeo, blueMaterial);
    bluePill.position.set(blueBaseX, blueBaseY - 0.055, blueBaseZ);
    bluePill.rotation.z = Math.PI / 2 - 0.08;
    bluePill.userData = { type: "blue" };
    scene.add(bluePill);

    // ==========================================
    // STATIONARY HITBOXES (Active only when unlocked)
    // ==========================================
    const hitboxGeo = new THREE.SphereGeometry(0.32, 16, 16);
    const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });

    const blueHitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
    blueHitbox.position.set(blueBaseX, blueBaseY + 0.03, blueBaseZ);
    blueHitbox.scale.set(1.22, 1.12, 0.8);
    blueHitbox.userData = { type: "blue" };
    scene.add(blueHitbox);

    const redHitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
    redHitbox.position.set(redBaseX, redBaseY + 0.03, redBaseZ);
    redHitbox.scale.set(1.22, 1.12, 0.8);
    redHitbox.userData = { type: "red" };
    scene.add(redHitbox);

    // ==========================================
    // INTERACTION, RAYCASTING & DEBOUNCED HOVER AUDIO
    // ==========================================
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(-100, -100);
    let currentHover: "blue" | "red" | null = null;
    let hoverSoundTimer: number | null = null;
    let lastHoverSoundTime = 0;

    const clearHoverSoundTimer = () => {
      if (hoverSoundTimer !== null) {
        window.clearTimeout(hoverSoundTimer);
        hoverSoundTimer = null;
      }
    };

    const onPointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerLeave = () => {
      mouse.x = -100;
      mouse.y = -100;
      clearHoverSoundTimer();
      if (currentHover !== null) {
        currentHover = null;
        container.style.cursor = "default";
        onHoverRef.current?.(null);
      }
    };

    const getElevatedCapsuleViewportCenter = (type: "blue" | "red"): PillClickPoint => {
      const rect = container.getBoundingClientRect();
      const worldPos = new THREE.Vector3(
        type === "blue" ? blueBaseX : redBaseX,
        (type === "blue" ? blueBaseY : redBaseY) + 0.11,
        type === "blue" ? blueBaseZ : redBaseZ
      );
      const projected = worldPos.project(camera);
      return {
        x: rect.left + ((projected.x + 1) * 0.5) * rect.width,
        y: rect.top + ((-projected.y + 1) * 0.5) * rect.height,
      };
    };

    const onClick = (e: MouseEvent) => {
      if (!unlockedRef.current || selectedPillRef.current) return;

      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && (e.clientX !== 0 || e.clientY !== 0)) {
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      }

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects([blueHitbox, redHitbox]);
      const hit = (intersects[0]?.object?.userData?.type as "blue" | "red" | undefined) ?? currentHover;

      if (hit) {
        clearHoverSoundTimer();
        container.style.cursor = "default";
        const capsuleCenter = getElevatedCapsuleViewportCenter(hit);
        onSelectRef.current?.(hit, capsuleCenter);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);
    container.addEventListener("click", onClick);

    const handleResize = () => {
      if (!container) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width <= 0 || height <= 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener("resize", handleResize);

    // ==========================================
    // ANIMATION LOOP: LOCKED IN PALM -> IGNITE & RISE INTO FLOAT
    // ==========================================
    let animId: number;
    let lastTime = performance.now();

    let blueYOffset = -0.055;
    let redYOffset = -0.055;
    let blueScale = 1.0;
    let redScale = 1.0;
    let currentRotSpeed = 0.0;

    let wasUnlocked = false;
    let unlockProgress = 0; // 0..1 smooth ignition surge
    let floatClock = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const delta = Math.min((now - lastTime) * 0.001, 0.1);
      lastTime = now;

      const isUnlocked = unlockedRef.current;
      const activeSelection = selectedPillRef.current;

      if (isUnlocked && !wasUnlocked) {
        wasUnlocked = true;
        unlockProgress = 0;
        floatClock = 0;
      }

      if (wasUnlocked) {
        unlockProgress = Math.min(1, unlockProgress + delta * 0.9);
        floatClock += delta;
      }

      // Raycast ONLY when dialogue has finished and pills are unlocked & unselected
      if (isUnlocked && !activeSelection) {
        const insideCanvas = mouse.x >= -1 && mouse.x <= 1 && mouse.y >= -1 && mouse.y <= 1;
        let hitType: "blue" | "red" | null = null;

        if (insideCanvas) {
          raycaster.setFromCamera(mouse, camera);
          const intersects = raycaster.intersectObjects([blueHitbox, redHitbox]);
          if (intersects.length > 0) {
            hitType = (intersects[0].object.userData?.type as "blue" | "red") ?? null;
          }
        }

        if (hitType !== currentHover) {
          currentHover = hitType;
          clearHoverSoundTimer();

          if (hitType) {
            container.style.cursor = "pointer";
            onHoverRef.current?.(hitType);

            const scheduledType = hitType;
            hoverSoundTimer = window.setTimeout(() => {
              hoverSoundTimer = null;
              if (
                currentHover === scheduledType &&
                unlockedRef.current &&
                !selectedPillRef.current &&
                performance.now() - lastHoverSoundTime > 260
              ) {
                lastHoverSoundTime = performance.now();
                if (scheduledType === "blue") sound.playBlueHover();
                if (scheduledType === "red") sound.playRedHover();
              }
            }, 160);
          } else {
            container.style.cursor = "default";
            onHoverRef.current?.(null);
          }
        }
      } else if (currentHover !== null) {
        clearHoverSoundTimer();
        currentHover = null;
        container.style.cursor = "default";
        onHoverRef.current?.(null);
      }

      const damp = 1 - Math.exp(-5.5 * delta);

      // 1. Axial rotation: locked at 0 while speaking -> accelerates smoothly once unlocked
      const targetRotSpeed = isUnlocked ? 0.016 : 0.0;
      currentRotSpeed += (targetRotSpeed - currentRotSpeed) * damp;
      bluePill.rotation.y += currentRotSpeed;
      redPill.rotation.y += currentRotSpeed;

      // 2. Smooth ignition brightness flare on unlock (rises bright then settles cleanly)
      const ignitionBloom = wasUnlocked ? Math.sin(unlockProgress * Math.PI) * 0.65 : 0;
      const baseGlow = isUnlocked ? 0.25 : 0.05;

      const targetAmbient = isUnlocked ? 0.88 + ignitionBloom * 0.2 : 0.65;
      const targetKey = isUnlocked ? 2.15 + ignitionBloom * 0.5 : 1.75;
      const targetPoint = isUnlocked ? 1.5 + ignitionBloom * 1.4 : 0.4;

      ambientLight.intensity += (targetAmbient - ambientLight.intensity) * damp;
      keyLight.intensity += (targetKey - keyLight.intensity) * damp;
      blueLight.intensity += (targetPoint - blueLight.intensity) * damp;
      redLight.intensity += (targetPoint - redLight.intensity) * damp;

      // 3. Y-axis elevation: resting still at -0.055 when locked -> smoothly rises & gently floats
      const idleFloatBlue = isUnlocked ? Math.sin(floatClock * 1.8) * 0.014 : 0;
      const idleFloatRed = isUnlocked ? Math.sin(floatClock * 1.8 + 0.9) * 0.014 : 0;

      let blueTargetY = isUnlocked ? 0.01 + idleFloatBlue : -0.055;
      let redTargetY = isUnlocked ? 0.01 + idleFloatRed : -0.055;
      let blueTargetScale = 1.0;
      let redTargetScale = 1.0;
      let blueTargetOpacity = 1.0;
      let redTargetOpacity = 1.0;
      let blueTargetEmissive = baseGlow + ignitionBloom;
      let redTargetEmissive = baseGlow + ignitionBloom;

      if (activeSelection === "blue") {
        blueTargetY = 0.11;
        blueTargetScale = 1.15;
        blueTargetEmissive = 0.65;
        redTargetOpacity = 0.15;
        redTargetScale = 0.85;
      } else if (activeSelection === "red") {
        redTargetY = 0.11;
        redTargetScale = 1.15;
        redTargetEmissive = 0.65;
        blueTargetOpacity = 0.15;
        blueTargetScale = 0.85;
      } else if (isUnlocked) {
        if (currentHover === "blue") {
          blueTargetY = 0.08;
          blueTargetEmissive = 0.48 + ignitionBloom * 0.3;
        } else if (currentHover === "red") {
          redTargetY = 0.08;
          redTargetEmissive = 0.48 + ignitionBloom * 0.3;
        }
      }

      blueYOffset += (blueTargetY - blueYOffset) * damp;
      redYOffset += (redTargetY - redYOffset) * damp;
      blueScale += (blueTargetScale - blueScale) * damp;
      redScale += (redTargetScale - redScale) * damp;
      blueMaterial.opacity += (blueTargetOpacity - blueMaterial.opacity) * damp;
      redMaterial.opacity += (redTargetOpacity - redMaterial.opacity) * damp;
      blueMaterial.emissiveIntensity += (blueTargetEmissive - blueMaterial.emissiveIntensity) * damp;
      redMaterial.emissiveIntensity += (redTargetEmissive - redMaterial.emissiveIntensity) * damp;

      bluePill.position.y = blueBaseY + blueYOffset;
      redPill.position.y = redBaseY + redYOffset;
      bluePill.scale.setScalar(blueScale);
      redPill.scale.setScalar(redScale);

      // Soft contact shadow tracks resting vs lifted height
      const blueLiftNorm = Math.max(0, (blueYOffset + 0.055) / 0.165);
      blueShadowMat.opacity = (0.72 - blueLiftNorm * 0.32) * blueMaterial.opacity;
      const blueShadowScale = 0.88 + blueLiftNorm * 0.24;
      blueShadow.scale.set(blueShadowScale, blueShadowScale, 1.0);

      const redLiftNorm = Math.max(0, (redYOffset + 0.055) / 0.165);
      redShadowMat.opacity = (0.72 - redLiftNorm * 0.32) * redMaterial.opacity;
      const redShadowScale = 0.88 + redLiftNorm * 0.24;
      redShadow.scale.set(redShadowScale, redShadowScale, 1.0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      clearHoverSoundTimer();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", handleResize);
      container.removeEventListener("click", onClick);
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      capsuleGeo.dispose();
      shadowGeo.dispose();
      shadowTex.dispose();
      hitboxGeo.dispose();
      redMaterial.dispose();
      blueMaterial.dispose();
      blueShadowMat.dispose();
      redShadowMat.dispose();
      hitboxMat.dispose();
    };
  }, []); // Mount strictly once

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 z-30 w-full h-full transition-opacity duration-1000 ${
        visible
          ? unlocked
            ? "opacity-100 pointer-events-auto"
            : "opacity-100 pointer-events-none"
          : "opacity-0 pointer-events-none"
      }`}
    />
  );
}
