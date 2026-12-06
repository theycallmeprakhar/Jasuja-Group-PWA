import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { getInitialBuildingSceneByIndex } from '../../mock/data';
import { buildArchitecturalTower, BuiltBuildingHandle } from './buildingGeometry';
import { createParkedCar, createPuneCampusGround } from './campusProps';
import { createIndianTree, createPuneAutoRickshaw } from './indianProps';
import {
  afterDraw,
  createArchitecturalRenderer,
  createProceduralTextureSet,
  detectWebGLCapabilities,
  disposeObject3D,
  setupDaylightRig,
  setupStudioEnvironment,
} from './webglUtils';
import { IsometricSkylineFallback } from '../primitives/Illustrations';

export interface Landing3DSceneProps {
  progressRef: React.MutableRefObject<number>;
  wakeRenderRef: React.MutableRefObject<(() => void) | null>;
  className?: string;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();

export function Landing3DScene({
  progressRef,
  wakeRenderRef,
  className = '',
}: Landing3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    const caps = detectWebGLCapabilities();
    if (!caps.supported || caps.prefersReducedMotion) {
      setFallbackMode(true);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const renderer = createArchitecturalRenderer(container, caps);
    const scene = new THREE.Scene();
    const disposeEnv = setupStudioEnvironment(renderer, scene);
    setupDaylightRig(scene, caps.isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      220
    );
    camera.position.set(9.2, 5.5, 13.0);

    const textures = createProceduralTextureSet(renderer);

    // Preserve ALL 3D Pune campus elements: ground, pavers, gatehouse, gazebo & Sahyadri foothills
    const campus = createPuneCampusGround(textures, 44, 28, caps.isMobile, {
      includeHills: true,
      includeGate: true,
      includeGazebo: true,
    });
    scene.add(campus);

    // Street trees & iconic Pune vehicles along outer avenue
    if (!caps.isMobile) {
      const variants: Array<'gulmohar' | 'palm' | 'neem' | 'gulmohar'> = [
        'gulmohar',
        'palm',
        'neem',
        'gulmohar',
      ];
      [-11.5, -4.8, 4.8, 9.4].forEach((tx, idx) => {
        const tree = createIndianTree(1.0 + (idx % 2) * 0.16, variants[idx]);
        tree.position.set(tx, 0.02, 20.6);
        scene.add(tree);
      });

      const streetCar = createParkedCar(0x4f46e5, 'sedan');
      streetCar.rotation.y = Math.PI / 2;
      streetCar.position.set(-6.2, 0.05, 16.8);
      scene.add(streetCar);

      const streetAuto = createPuneAutoRickshaw();
      streetAuto.rotation.y = -Math.PI / 2;
      streetAuto.position.set(-1.5, 0.05, 17.5);
      scene.add(streetAuto);
    }

    const heroHandle: BuiltBuildingHandle = buildArchitecturalTower(
      getInitialBuildingSceneByIndex(0),
      {
        textures,
        simplifiedForMobile: caps.isMobile,
        includeSurroundings: true,
      }
    );
    heroHandle.root.position.set(0, 0, 0);
    scene.add(heroHandle.root);

    const leftHandle = buildArchitecturalTower(getInitialBuildingSceneByIndex(2), {
      textures,
      simplifiedForMobile: caps.isMobile,
      includeSurroundings: true,
    });
    leftHandle.root.position.set(-8.6, 0, -2.4);
    scene.add(leftHandle.root);

    const rightHandle = buildArchitecturalTower(getInitialBuildingSceneByIndex(1), {
      textures,
      simplifiedForMobile: caps.isMobile,
      includeSurroundings: true,
    });
    rightHandle.root.position.set(9.0, 0, -1.8);
    scene.add(rightHandle.root);

    if (!caps.isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let timerId = 0;
    let disposed = false;
    let isVisible = true;
    let renderBusy = false;
    let renderDirty = false;
    let smoothedProgress = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    let lastTime = performance.now();

    // Pure transform evaluation for any scroll progress p in [0, 1]
    const applyScrollPose = (p: number) => {
      // Stage 1 (0.00 -> 0.34): Hero tower rises cleanly from podium & floors assemble
      const riseProgress = THREE.MathUtils.smoothstep(p, 0.0, 0.28);
      heroHandle.root.scale.y = THREE.MathUtils.lerp(0.42, 1.0, riseProgress);

      // Stage 2 (0.34 -> 0.68): Floor-3 architectural opening cutaway
      const isoWindow =
        THREE.MathUtils.smoothstep(p, 0.32, 0.44) *
        (1 - THREE.MathUtils.smoothstep(p, 0.60, 0.72));

      heroHandle.floors.forEach((f, idx) => {
        const thresholdStart = 0.04 + idx * 0.035;
        const localP = THREE.MathUtils.smoothstep(p, thresholdStart, thresholdStart + 0.11);
        const assembleScale = THREE.MathUtils.lerp(0.88, 1.0, localP);
        f.group.scale.set(assembleScale, 1, assembleScale);

        if (f.floorOrder === 3) {
          f.group.position.z = isoWindow * 2.2;
          f.group.position.y = f.baseY + isoWindow * 0.44;
        } else if (f.floorOrder > 3) {
          f.group.position.z = 0;
          f.group.position.y = f.baseY + isoWindow * 0.95;
        } else {
          f.group.position.z = 0;
          f.group.position.y = f.baseY;
        }
      });

      heroHandle.roofGroup.position.y = heroHandle.roofBaseY + isoWindow * 0.95;

      // Stage 3 (0.68 -> 1.00): Neighboring towers rise + camera pulls back across full campus
      const portfolioReveal = THREE.MathUtils.smoothstep(p, 0.64, 0.86);
      const showNeighbors = portfolioReveal > 0.01;
      leftHandle.root.visible = showNeighbors;
      rightHandle.root.visible = showNeighbors;
      if (showNeighbors) {
        const xy = THREE.MathUtils.lerp(0.7, 1.0, portfolioReveal);
        const sy = THREE.MathUtils.lerp(0.05, 1.0, portfolioReveal);
        leftHandle.root.scale.set(xy, sy, xy);
        rightHandle.root.scale.set(xy, sy, xy);
      }

      const orbitAngle = THREE.MathUtils.lerp(
        0.52,
        1.14,
        THREE.MathUtils.smoothstep(p, 0.04, 0.58)
      );
      const closePullback = THREE.MathUtils.smoothstep(p, 0.64, 0.96);

      const radius = THREE.MathUtils.lerp(
        caps.isMobile ? 14.2 : 12.0,
        caps.isMobile ? 25.5 : 21.6,
        closePullback
      );
      const angle = THREE.MathUtils.lerp(orbitAngle, 0.34, closePullback);
      const camY = THREE.MathUtils.lerp(
        5.0 + Math.sin(p * Math.PI) * 1.45,
        8.2,
        closePullback
      );

      _camPos.set(Math.sin(angle) * radius, camY, Math.cos(angle) * radius);
      camera.position.copy(_camPos);

      const lookY = THREE.MathUtils.lerp(3.4, 3.0, closePullback);
      _camTarget.set(0, lookY, 0);
      camera.lookAt(_camTarget);
    };

    // On-demand wake-on-scroll scheduler: silky damped motion, then 0% idle GPU usage!
    const requestRender = () => {
      if (disposed || !isVisible || document.hidden) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;

        const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.06);
        lastTime = now;

        const targetP = THREE.MathUtils.clamp(progressRef.current, 0, 1);
        const lambda = caps.isSoftwareGl ? 18 : 9.5;
        smoothedProgress = THREE.MathUtils.damp(smoothedProgress, targetP, lambda, dt);

        let keepAnimating = true;
        if (Math.abs(smoothedProgress - targetP) < 0.0006) {
          smoothedProgress = targetP;
          keepAnimating = false;
        }

        applyScrollPose(smoothedProgress);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || keepAnimating)) {
            requestRender();
          }
        };

        if (caps.isSoftwareGl) {
          afterDraw(renderer, done, (id) => {
            timerId = id;
          });
        } else {
          done();
        }
      });
    };

    wakeRenderRef.current = () => {
      lastTime = performance.now();
      requestRender();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackMode(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const observer = new IntersectionObserver(
      (entries) => {
        const nextVis = entries[0]?.isIntersecting ?? true;
        isVisible = nextVis;
        if (nextVis) {
          lastTime = performance.now();
          requestRender();
        }
      },
      { threshold: 0.01 }
    );
    observer.observe(container);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // Draw crisp initial frame
    applyScrollPose(smoothedProgress);
    requestRender();

    return () => {
      disposed = true;
      wakeRenderRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposeEnv();
      disposeObject3D(scene);
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef, wakeRenderRef]);

  if (fallbackMode) {
    return (
      <div className={`flex items-center justify-center bg-[#F3F6FB] p-6 ${className}`}>
        <div className="max-w-3xl w-full">
          <IsometricSkylineFallback />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`w-full h-full ${className}`}
      aria-label="Scroll-driven 3D Jasuja Group architectural campus showcase"
      role="img"
    />
  );
}
