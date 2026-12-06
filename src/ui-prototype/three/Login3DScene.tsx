import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { getInitialBuildingSceneByIndex } from '../../mock/data';
import { buildArchitecturalTower } from './buildingGeometry';
import { createPuneCampusGround } from './campusProps';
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

export function Login3DScene({ className = '' }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const caps = detectWebGLCapabilities();
    if (!caps.supported || caps.prefersReducedMotion) {
      setFallback(true);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const renderer = createArchitecturalRenderer(container, caps);
    const scene = new THREE.Scene();
    const disposeEnv = setupStudioEnvironment(renderer, scene);
    setupDaylightRig(scene, caps.isSoftwareGl);

    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      220
    );
    camera.position.set(8.2, 5.2, 11.8);

    const textures = createProceduralTextureSet(renderer);
    const campus = createPuneCampusGround(textures, 26, 20, caps.isMobile, {
      includeHills: true,
      includeGate: true,
      includeGazebo: false,
    });
    scene.add(campus);

    const tower = buildArchitecturalTower(getInitialBuildingSceneByIndex(0), {
      textures,
      simplifiedForMobile: caps.isMobile,
      includeSurroundings: true,
    });
    scene.add(tower.root);

    if (!caps.isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (caps.isMobile) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerX = nx * 0.35;
      pointerY = ny * 0.2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      camera.aspect = Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let disposed = false;
    let frameId = 0;
    let timerId = 0;
    let last = performance.now();
    let yaw = 0.45;
    let smoothPx = 0;
    let smoothPy = 0;

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;

      if (!document.hidden) {
        yaw += dt * 0.12;
        smoothPx = THREE.MathUtils.damp(smoothPx, pointerX, 4, dt);
        smoothPy = THREE.MathUtils.damp(smoothPy, pointerY, 4, dt);

        tower.root.rotation.y = yaw + smoothPx;
        camera.position.y = 5.2 - smoothPy * 1.1;
        camera.lookAt(0, 3.4, 0);
        renderer.render(scene, camera);
      }

      if (caps.isSoftwareGl) {
        afterDraw(
          renderer,
          () => {
            if (!disposed) frameId = requestAnimationFrame(tick);
          },
          (id) => {
            timerId = id;
          }
        );
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposeEnv();
      disposeObject3D(scene);
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div className={`flex items-center justify-center bg-[#F6F9F7] p-6 ${className}`}>
        <IsometricSkylineFallback className="max-w-lg" />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`w-full h-full ${className}`}
      aria-label="Sunlit 3D residential building with trees, cars, and sky"
      role="img"
    />
  );
}
