import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BuildingScene } from '../../mock/types';
import { buildArchitecturalTower, BuiltBuildingHandle } from './buildingGeometry';
import { createPuneCampusGround } from './campusProps';
import { createPuneMonsoonEffects } from './monsoonEffects';
import {
  afterDraw,
  createArchitecturalRenderer,
  createProceduralTextureSet,
  detectWebGLCapabilities,
  disposeObject3D,
  setupDaylightRig,
  setupStudioEnvironment,
  SkyAtmosphere,
} from './webglUtils';
import { ChevronDown, ChevronUp, CloudRain, Layers, RotateCcw, Sun } from 'lucide-react';

export interface BuildingExplorer3DProps {
  building: BuildingScene;
  selectedUnitId: string | null;
  isolatedFloorOrder: number | null;
  onSelectUnit: (unitId: string) => void;
  onIsolateFloor: (floorOrder: number | null) => void;
}

export function BuildingExplorer3D({
  building,
  selectedUnitId,
  isolatedFloorOrder,
  onSelectUnit,
  onIsolateFloor,
}: BuildingExplorer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [hoveredUnitLabel, setHoveredUnitLabel] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [monsoonMode, setMonsoonMode] = useState(true);

  const selectedRef = useRef(selectedUnitId);
  selectedRef.current = selectedUnitId;
  const isolatedRef = useRef(isolatedFloorOrder);
  isolatedRef.current = isolatedFloorOrder;
  const onSelectUnitRef = useRef(onSelectUnit);
  onSelectUnitRef.current = onSelectUnit;
  const monsoonRef = useRef(monsoonMode);
  monsoonRef.current = monsoonMode;

  const requestRenderRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const monsoonSetActiveRef = useRef<((active: boolean) => void) | null>(null);
  const setAtmosphereRef = useRef<((next: SkyAtmosphere) => void) | null>(null);

  useEffect(() => {
    requestRenderRef.current?.();
  }, [selectedUnitId, isolatedFloorOrder]);

  useEffect(() => {
    monsoonSetActiveRef.current?.(monsoonMode);
    setAtmosphereRef.current?.(monsoonMode ? 'pune_monsoon' : 'golden_evening');
    requestRenderRef.current?.();
  }, [monsoonMode]);

  useEffect(() => {
    const caps = detectWebGLCapabilities();
    if (!caps.supported) {
      setWebglError(true);
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const renderer = createArchitecturalRenderer(container, caps);
    const scene = new THREE.Scene();
    const disposeEnv = setupStudioEnvironment(renderer, scene);
    const daylightRig = setupDaylightRig(
      scene,
      caps.isSoftwareGl,
      monsoonRef.current ? 'pune_monsoon' : 'golden_evening'
    );
    setAtmosphereRef.current = daylightRig.setAtmosphere;

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      220
    );

    const towerCenterY = (building.floors.length * 1.14) / 2 + 0.7;
    const defaultCam = new THREE.Vector3(9.4, towerCenterY + 2.7, 14.8);
    const defaultTarget = new THREE.Vector3(0, towerCenterY - 0.35, 0.8);
    camera.position.copy(defaultCam);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !caps.isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 5.5;
    controls.maxDistance = 32;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.target.copy(defaultTarget);

    const textures = createProceduralTextureSet(renderer);
    const campus = createPuneCampusGround(textures, 24, 15, caps.isMobile, {
      includeHills: true,
      includeGate: false,
      includeGazebo: false,
      warmEveningLights: !caps.isSoftwareGl,
    });
    scene.add(campus);

    const built: BuiltBuildingHandle = buildArchitecturalTower(building, {
      textures,
      interactiveUnits: true,
      simplifiedForMobile: caps.isMobile,
      includeSurroundings: true,
    });
    scene.add(built.root);

    const monsoon = createPuneMonsoonEffects({
      roofY: built.roofBaseY + 0.35,
      sidewalkZ: 15 / 2 + 0.55,
      campusWidth: 24,
      campusDepth: 15,
      simplified: caps.isMobile || caps.isSoftwareGl,
      prefersReducedMotion: caps.prefersReducedMotion,
    });
    monsoon.setActive(monsoonRef.current);
    monsoonSetActiveRef.current = monsoon.setActive;
    scene.add(monsoon.group);

    if (!caps.isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let hoveredMesh: THREE.Mesh | null = null;
    let disposed = false;
    let frameId = 0;
    let timerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    const startTime = performance.now();
    let lastTime = startTime;

    const applyHighlightStates = () => {
      built.unitMeshes.forEach((mesh) => {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        const uId = mesh.userData.unitId as string;
        if (uId === selectedRef.current) {
          mat.emissive.setHex(0x047857);
          mat.emissiveIntensity = 0.45;
        } else if (mesh === hoveredMesh) {
          mat.emissive.setHex(0x059669);
          mat.emissiveIntensity = 0.28;
        } else {
          mat.emissive.setHex(mesh.userData.baseEmissive ?? 0xffe4b8);
          const baseInt = (mesh.userData.baseEmissiveIntensity as number | undefined) ?? 0.14;
          mat.emissiveIntensity =
            mesh.userData.occupancy === 'occupied' ? baseInt + 0.14 : baseInt;
        }
      });
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;
        renderDirty = false;

        let animatingFloors = false;
        const isoOrder = isolatedRef.current;

        built.floors.forEach((f) => {
          let targetY = f.baseY;
          let targetZ = 0;
          if (isoOrder !== null) {
            if (f.floorOrder === isoOrder) {
              targetZ = 2.3;
              targetY = f.baseY + 0.4;
            } else if (f.floorOrder > isoOrder) {
              targetY = f.baseY + 1.0;
            }
          }
          const ny = THREE.MathUtils.damp(f.group.position.y, targetY, 7.5, dt);
          const nz = THREE.MathUtils.damp(f.group.position.z, targetZ, 7.5, dt);
          if (Math.abs(ny - targetY) > 0.004 || Math.abs(nz - targetZ) > 0.004) {
            animatingFloors = true;
          }
          f.group.position.y = ny;
          f.group.position.z = nz;
        });

        const roofTargetY = isoOrder !== null ? built.roofBaseY + 1.0 : built.roofBaseY;
        const rny = THREE.MathUtils.damp(built.roofGroup.position.y, roofTargetY, 7.5, dt);
        if (Math.abs(rny - roofTargetY) > 0.004) {
          animatingFloors = true;
        }
        built.roofGroup.position.y = rny;

        applyHighlightStates();
        if (monsoonRef.current && !document.hidden) {
          monsoon.update(dt, (now - startTime) / 1000);
        }
        const dampingActive = controls.update() && controls.enableDamping;

        renderer.render(scene, camera);

        const keepAnimatingMonsoon =
          monsoonRef.current && !caps.prefersReducedMotion && !document.hidden;

        const done = () => {
          renderBusy = false;
          if (renderDirty || animatingFloors || dampingActive || keepAnimatingMonsoon) {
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

    requestRenderRef.current = requestRender;

    resetCamRef.current = () => {
      camera.position.copy(defaultCam);
      controls.target.copy(defaultTarget);
      controls.update();
      requestRender();
    };

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const mouse = new THREE.Vector2();
    let lastHoverAt = 0;
    let downPos = { x: 0, y: 0 };

    const updateMouse = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverAt < 45) return;
      lastHoverAt = now;

      updateMouse(e);
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(built.unitMeshes, false);
      const nextHover = hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;

      if (nextHover !== hoveredMesh) {
        hoveredMesh = nextHover;
        renderer.domElement.style.cursor = hoveredMesh ? 'pointer' : 'grab';
        setHoveredUnitLabel(
          hoveredMesh
            ? `${hoveredMesh.userData.label} · ${hoveredMesh.userData.floorLabel}`
            : null
        );
        requestRender();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 7) return;
      updateMouse(e);
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(built.unitMeshes, false);
      if (hits.length > 0) {
        const hitUnitId = hits[0].object.userData.unitId as string;
        if (hitUnitId) {
          onSelectUnitRef.current(hitUnitId);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container) return;
      camera.aspect = Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    const onVisibilityChange = () => {
      if (!document.hidden && monsoonRef.current) {
        lastTime = performance.now();
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      requestRenderRef.current = null;
      resetCamRef.current = null;
      monsoonSetActiveRef.current = null;
      setAtmosphereRef.current = null;
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.removeEventListener('change', requestRender);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      controls.dispose();
      disposeEnv();
      disposeObject3D(scene);
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [building]);

  if (webglError) {
    return (
      <div className="rounded-[16px] bg-white border border-[#E2E8F0] p-6 text-center">
        <p className="text-sm font-medium text-[#0F172A]">
          3D WebGL viewport unavailable on this device. Use the List view toggle above to inspect all floors and units.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[540px] sm:h-[620px] rounded-[16px] overflow-hidden border border-[#E2E8F0] bg-[#F2F7F9]">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D building explorer for ${building.buildingName} featuring dynamic Pune monsoon weather, stone sidewalks, auto-rickshaws, and scooters. Drag to rotate, pinch or scroll to zoom, and click any flat unit to open details.`}
        role="region"
      />

      <div className="absolute top-3 inset-x-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <span className="rounded-[10px] bg-white/95 border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#334155] shadow-xs">
          {hoveredUnitLabel ? `Inspecting: ${hoveredUnitLabel}` : 'Drag to rotate · Tap any flat to inspect'}
        </span>

        <button
          type="button"
          onClick={() => setMonsoonMode((m) => !m)}
          aria-pressed={monsoonMode}
          className={`pointer-events-auto min-h-[34px] rounded-[10px] border px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer ${
            monsoonMode
              ? 'bg-white/95 border-[#047857] text-[#065F46] hover:bg-[#ECFDF5]'
              : 'bg-white/95 border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
          }`}
        >
          {monsoonMode ? (
            <>
              <CloudRain className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
              Pune Monsoon
            </>
          ) : (
            <>
              <Sun className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              Golden Evening
            </>
          )}
        </button>
      </div>

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(780px,calc(100%-1.5rem))] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-[10px] rounded-b-[6px] bg-white/95 border border-[#CBD5E1] px-3 py-1 text-[11px] font-medium text-[#334155] shadow-xs hover:text-[#0F172A] cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              Show floor controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              Hide controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full rounded-[16px] bg-white/95 border border-[#CBD5E1] p-2.5 sm:p-3 shadow-[0_12px_30px_-8px_rgba(15,23,42,0.16)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] px-1.5 whitespace-nowrap shrink-0">
                <Layers className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                Floors
              </span>
              <button
                type="button"
                onClick={() => onIsolateFloor(null)}
                className={`min-h-[40px] px-3 rounded-[10px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                  isolatedFloorOrder === null
                    ? 'bg-[#047857] text-white border-[#065F46]'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:bg-[#F1F5F3]'
                }`}
              >
                Show all
              </button>
              {building.floors.map((fl) => {
                const active = isolatedFloorOrder === fl.order;
                return (
                  <button
                    key={fl.floorId}
                    type="button"
                    onClick={() => onIsolateFloor(active ? null : fl.order)}
                    aria-pressed={active}
                    className={`min-h-[40px] min-w-[42px] px-2.5 rounded-[10px] text-xs font-mono-num font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#047857] text-white border-[#065F46]'
                        : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#047857]'
                    }`}
                  >
                    F{fl.order}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0 justify-end">
              <button
                type="button"
                onClick={() => resetCamRef.current?.()}
                className="min-h-[40px] px-3 rounded-[10px] bg-white border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
                Reset camera
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
