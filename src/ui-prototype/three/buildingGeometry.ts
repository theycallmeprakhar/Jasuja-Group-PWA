import * as THREE from 'three';
import {
  BuildingFloorNode,
  BuildingScene,
  BuildingStyle,
  UnitAlertBadge,
  UnitOccupancy,
} from '../../mock/types';
import { createParkedCar } from './campusProps';
import {
  createIndianScooter,
  createIndianTree,
  createMarigoldToran,
  createTerracottaPot,
} from './indianProps';
import { ProceduralTextureSet } from './webglUtils';

export interface BuiltFloorHandle {
  floorOrder: number;
  floorId: string;
  group: THREE.Group;
  baseY: number;
}

export interface BuiltBuildingHandle {
  buildingId: string;
  root: THREE.Group;
  floors: BuiltFloorHandle[];
  unitMeshes: THREE.Mesh[];
  unitMeshById: Map<string, THREE.Mesh>;
  roofGroup: THREE.Group;
  roofBaseY: number;
  totalHeight: number;
}

export interface BuildTowerOptions {
  textures: ProceduralTextureSet;
  interactiveUnits?: boolean;
  simplifiedForMobile?: boolean;
  includeSurroundings?: boolean;
}

const FLOOR_HEIGHT = 1.14;
const SLAB_THICKNESS = 0.14;

function getOccupancyPalette(occupancy: UnitOccupancy) {
  if (occupancy === 'vacant') {
    return {
      wallColor: 0xeaf0f5,
      trimColor: 0x64748b,
      emissive: 0x0f172a,
      emissiveIntensity: 0.04,
    };
  }
  if (occupancy === 'notice') {
    return {
      wallColor: 0xfff8eb,
      trimColor: 0xd97706,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.14,
    };
  }
  return {
    wallColor: 0xffffff,
    trimColor: 0x047857,
    emissive: 0xffe4b8,
    emissiveIntensity: 0.18,
  };
}

function createAlertBeacon(badge: UnitAlertBadge): THREE.Mesh {
  if (badge === 'rent_overdue') {
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.3,
    });
    return new THREE.Mesh(geo, mat);
  }
  if (badge === 'agreement_expiring') {
    const geo = new THREE.TorusGeometry(0.12, 0.036, 10, 20);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      emissive: 0xd97706,
      emissiveIntensity: 0.28,
      roughness: 0.28,
      metalness: 0.4,
    });
    return new THREE.Mesh(geo, mat);
  }
  const geo = new THREE.ConeGeometry(0.11, 0.24, 6);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.25,
  });
  return new THREE.Mesh(geo, mat);
}

function createBeveledTravertinePlinth(
  width: number,
  depth: number,
  height: number,
  textures: ProceduralTextureSet
): THREE.Mesh {
  const hw = width / 2;
  const hd = depth / 2;
  const r = 0.22;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshStandardMaterial({
    map: textures.travertine,
    roughness: 0.72,
    metalness: 0.04,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

export function buildArchitecturalTower(
  building: BuildingScene,
  options: BuildTowerOptions
): BuiltBuildingHandle {
  const { textures } = options;
  const root = new THREE.Group();
  root.name = `tower-${building.buildingId}`;

  const unitsPerFloor = building.floors[0]?.units.length ?? 2;
  const style: BuildingStyle = building.style;

  const baseWidth = unitsPerFloor >= 4 ? 5.8 : unitsPerFloor === 3 ? 4.9 : 3.9;
  const baseDepth = style === 'slab' ? 2.9 : 3.4;

  // 1. Soft contact shadow grounding
  const shadowGeo = new THREE.PlaneGeometry(baseWidth + 4.4, baseDepth + 4.4);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.radialShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  // 2. Travertine Stone Podium + Glass Lobby Portico + Landscaping
  const plinthHeight = style === 'podium_tower' ? 0.74 : 0.48;
  const plinth = createBeveledTravertinePlinth(
    baseWidth + 1.6,
    baseDepth + 1.6,
    plinthHeight,
    textures
  );
  plinth.position.y = 0.02;
  root.add(plinth);

  // Stilt/Lobby entrance steps
  const stepMat = new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.75 });
  const steps = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.65), stepMat);
  steps.position.set(0, 0.08, baseDepth / 2 + 0.85);
  steps.receiveShadow = true;
  root.add(steps);

  // Landscaped planter beds + tropical foliage shrubs flanking entrance
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.85,
    metalness: 0.02,
  });
  const planterWallMat = new THREE.MeshStandardMaterial({
    map: textures.travertine,
    roughness: 0.75,
  });
  [-baseWidth * 0.36, baseWidth * 0.36].forEach((px) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 0.46), planterWallMat);
    box.position.set(px, plinthHeight + 0.11, baseDepth / 2 + 0.5);
    box.castShadow = true;
    const foliage = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 0.34), shrubMat);
    foliage.position.set(px, plinthHeight + 0.26, baseDepth / 2 + 0.5);
    foliage.castShadow = true;
    root.add(box, foliage);
  });

  // Double-height architectural entrance canopy + Mangalore clay tile pitched eave trim
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.28,
    metalness: 0.72,
  });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 0.94), canopyMat);
  canopy.position.set(0, plinthHeight + 0.68, baseDepth / 2 + 0.36);
  canopy.castShadow = true;
  root.add(canopy);

  const eaveMat = new THREE.MeshStandardMaterial({
    map: textures.mangaloreTile,
    roughness: 0.72,
    metalness: 0.04,
  });
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.08, 0.62), eaveMat);
  porticoRoof.position.set(0, plinthHeight + 0.78, baseDepth / 2 + 0.56);
  porticoRoof.rotation.x = 0.28;
  porticoRoof.castShadow = true;
  root.add(porticoRoof);

  const lobbyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.62, 0.5),
    new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.35,
      roughness: 0.1,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.85,
    })
  );
  lobbyGlass.position.set(0, plinthHeight + 0.34, baseDepth / 2 + 0.08);
  root.add(lobbyGlass);

  // Marigold & mango-leaf festive toran on entrance canopy
  const toran = createMarigoldToran(textures, 1.62);
  toran.position.set(0, plinthHeight + 0.6, baseDepth / 2 + 0.79);
  root.add(toran);

  // Terracotta marigold planter pots flanking entrance steps
  [-1.08, 1.08].forEach((px, idx) => {
    const pot = createTerracottaPot(textures, idx === 0 ? 0xf97316 : 0xfacc15, 0.95);
    pot.position.set(px, 0.02, baseDepth / 2 + 0.92);
    root.add(pot);
  });

  // Surrounding compound trees & parked resident cars/scooters when requested
  if (options.includeSurroundings && !options.simplifiedForMobile) {
    const t1 = createIndianTree(0.92, 'palm');
    t1.position.set(-baseWidth / 2 - 1.55, 0.02, baseDepth / 2 + 1.1);
    const t2 = createIndianTree(0.98, 'gulmohar');
    t2.position.set(baseWidth / 2 + 1.65, 0.02, baseDepth / 2 + 0.65);
    const t3 = createIndianTree(0.86, 'neem');
    t3.position.set(-baseWidth / 2 - 1.75, 0.02, -baseDepth / 2 - 0.8);
    root.add(t1, t2, t3);

    const car1 = createParkedCar(0xf8fafc, 'suv');
    car1.rotation.y = Math.PI / 2;
    car1.position.set(-baseWidth * 0.28, 0.02, baseDepth / 2 + 2.05);
    const car2 = createParkedCar(0x64748b, 'sedan');
    car2.rotation.y = Math.PI / 2;
    car2.position.set(baseWidth * 0.28, 0.02, baseDepth / 2 + 2.05);
    const scooter = createIndianScooter(0x0f766e);
    scooter.rotation.y = -0.45;
    scooter.position.set(baseWidth * 0.45, 0.02, baseDepth / 2 + 1.85);
    root.add(car1, car2, scooter);
  }

  // 3. Photorealistic Modular Floors
  const floors: BuiltFloorHandle[] = [];
  const unitMeshes: THREE.Mesh[] = [];
  const unitMeshById = new Map<string, THREE.Mesh>();

  const slabMat = new THREE.MeshStandardMaterial({
    color: 0xf8f8f6,
    roughness: 0.62,
    metalness: 0.04,
  });

  const soffitWoodMat = new THREE.MeshStandardMaterial({
    map: textures.teakWood,
    roughness: 0.55,
    metalness: 0.05,
  });

  const balconyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe7f5,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.42,
  });

  const railSteelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.22,
    metalness: 0.88,
  });

  const startY = plinthHeight + 0.14;

  building.floors.forEach((floor: BuildingFloorNode, idx: number) => {
    const floorGroup = new THREE.Group();
    const baseY = startY + idx * FLOOR_HEIGHT;
    floorGroup.position.y = baseY;
    floorGroup.name = `floor-${floor.floorId}`;

    const stepFactor =
      style === 'stepped' && idx >= Math.floor(building.floors.length * 0.6) ? 0.84 : 1.0;
    const fWidth = baseWidth * stepFactor;
    const fDepth = baseDepth * (style === 'stepped' && idx >= 3 ? 0.9 : 1.0);

    // Overhanging white concrete floor slab + subtle balcony projection
    const slabGeo = new THREE.BoxGeometry(fWidth + 0.36, SLAB_THICKNESS, fDepth + 0.44);
    const slabMesh = new THREE.Mesh(slabGeo, slabMat);
    slabMesh.position.y = SLAB_THICKNESS / 2;
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;
    floorGroup.add(slabMesh);

    // Warm teak balcony ceiling soffit strip on stepped/podium styles
    if (!options.simplifiedForMobile && style !== 'slab') {
      const soffit = new THREE.Mesh(
        new THREE.BoxGeometry(fWidth + 0.3, 0.025, 0.36),
        soffitWoodMat
      );
      soffit.position.set(0, 0.0, fDepth / 2 + 0.04);
      floorGroup.add(soffit);
    }

    // Central lift & staircase architectural core shaft + decorative Indian Jaali screen cladding
    const coreMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, FLOOR_HEIGHT - SLAB_THICKNESS, fDepth * 0.66),
      new THREE.MeshStandardMaterial({
        map: textures.travertine,
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    coreMesh.position.y = SLAB_THICKNESS + (FLOOR_HEIGHT - SLAB_THICKNESS) / 2;
    floorGroup.add(coreMesh);

    if (!options.simplifiedForMobile) {
      const jaaliPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, FLOOR_HEIGHT - SLAB_THICKNESS - 0.14, fDepth + 0.04),
        new THREE.MeshStandardMaterial({
          map: textures.jaaliScreen,
          roughness: 0.76,
          metalness: 0.04,
        })
      );
      jaaliPanel.position.y = SLAB_THICKNESS + (FLOOR_HEIGHT - SLAB_THICKNESS) / 2;
      floorGroup.add(jaaliPanel);
    }

    const uCount = floor.units.length;
    const gap = 0.2;
    const unitWidth = (fWidth - gap * (uCount - 1)) / uCount;
    const unitHeight = FLOOR_HEIGHT - SLAB_THICKNESS - 0.02;
    const unitDepth = fDepth - 0.14;

    floor.units.forEach((unit, uIdx) => {
      const xPos = -fWidth / 2 + unitWidth / 2 + uIdx * (unitWidth + gap);
      const palette = getOccupancyPalette(unit.occupancy);

      const unitMat = new THREE.MeshStandardMaterial({
        color: palette.wallColor,
        map: textures.windowFacade,
        emissiveMap: textures.windowNightGlow,
        roughness: 0.38,
        metalness: 0.1,
        emissive: palette.emissive,
        emissiveIntensity: palette.emissiveIntensity,
      });

      const unitGeo = new THREE.BoxGeometry(unitWidth, unitHeight, unitDepth);
      const unitMesh = new THREE.Mesh(unitGeo, unitMat);
      unitMesh.position.set(xPos, SLAB_THICKNESS + unitHeight / 2, 0);
      unitMesh.castShadow = true;
      unitMesh.receiveShadow = true;

      if (options.interactiveUnits) {
        unitMesh.layers.enable(1);
      }

      unitMesh.userData = {
        unitId: unit.unitId,
        meshKey: unit.meshKey,
        label: unit.label,
        floorOrder: floor.order,
        floorLabel: floor.floorLabel,
        occupancy: unit.occupancy,
        alertBadges: unit.alertBadges,
        baseEmissive: palette.emissive,
        baseEmissiveIntensity: palette.emissiveIntensity,
      };

      floorGroup.add(unitMesh);
      unitMeshes.push(unitMesh);
      unitMeshById.set(unit.unitId, unitMesh);

      // Subtle occupancy status trim bar at balcony sill
      const trimBar = new THREE.Mesh(
        new THREE.BoxGeometry(unitWidth * 0.86, 0.055, 0.05),
        new THREE.MeshStandardMaterial({
          color: palette.trimColor,
          roughness: 0.35,
          metalness: 0.25,
        })
      );
      trimBar.position.set(xPos, SLAB_THICKNESS + 0.04, unitDepth / 2 + 0.06);
      floorGroup.add(trimBar);

      if (!options.simplifiedForMobile) {
        // Clear glass balcony balustrade + stainless top handrail
        const glassRail = new THREE.Mesh(
          new THREE.BoxGeometry(unitWidth * 0.78, 0.28, 0.025),
          balconyGlassMat
        );
        glassRail.position.set(xPos, SLAB_THICKNESS + 0.17, unitDepth / 2 + 0.16);
        floorGroup.add(glassRail);

        const handrail = new THREE.Mesh(
          new THREE.BoxGeometry(unitWidth * 0.8, 0.025, 0.045),
          railSteelMat
        );
        handrail.position.set(xPos, SLAB_THICKNESS + 0.315, unitDepth / 2 + 0.16);
        floorGroup.add(handrail);

        // Teak wood vertical architectural privacy louvers + AC outdoor condenser louver on side of bay
        if (style === 'podium_tower' || (style === 'stepped' && idx % 2 === 0)) {
          const louver = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, unitHeight, 0.12),
            soffitWoodMat
          );
          louver.position.set(
            xPos + unitWidth / 2 - 0.06,
            SLAB_THICKNESS + unitHeight / 2,
            unitDepth / 2 + 0.05
          );
          louver.castShadow = true;
          floorGroup.add(louver);

          // Compact outdoor split-AC condenser unit mounted beside louver
          const acBox = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.18, 0.11),
            slabMat
          );
          acBox.position.set(
            xPos + unitWidth / 2 - 0.25,
            SLAB_THICKNESS + unitHeight * 0.22,
            unitDepth / 2 + 0.08
          );
          floorGroup.add(acBox);
        }

        // Small terracotta marigold pot on alternating balcony corners
        if ((idx + uIdx) % 2 === 0) {
          const balPot = createTerracottaPot(
            textures,
            uIdx % 2 === 0 ? 0xf97316 : 0xe11d48,
            0.48
          );
          balPot.position.set(
            xPos - unitWidth * 0.34,
            SLAB_THICKNESS,
            unitDepth / 2 + 0.08
          );
          floorGroup.add(balPot);
        }
      }

      // 3D Alert Marker Beacons (always distinct geometric icon + color)
      if (unit.alertBadges.length > 0) {
        unit.alertBadges.forEach((badge, bIdx) => {
          const beacon = createAlertBeacon(badge);
          beacon.position.set(
            xPos - unitWidth * 0.22 + bIdx * 0.34,
            SLAB_THICKNESS + unitHeight * 0.56,
            unitDepth / 2 + 0.32
          );
          floorGroup.add(beacon);
        });
      }
    });

    root.add(floorGroup);
    floors.push({
      floorOrder: floor.order,
      floorId: floor.floorId,
      group: floorGroup,
      baseY,
    });
  });

  // 4. Realistic Rooftop Parapet, Lift Overrun, Water Tanks, Solar Array & Terrace Garden
  const roofBaseY = startY + building.floors.length * FLOOR_HEIGHT;
  const roofGroup = new THREE.Group();
  roofGroup.position.y = roofBaseY;

  const topScale = style === 'stepped' ? 0.84 : 1.0;
  const rW = baseWidth * topScale + 0.32;
  const rD = baseDepth * (style === 'stepped' ? 0.9 : 1.0) + 0.32;

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(rW, 0.16, rD), slabMat);
  roofCap.position.y = 0.08;
  roofCap.castShadow = true;
  roofCap.receiveShadow = true;
  roofGroup.add(roofCap);

  // Rooftop perimeter parapet wall + terracotta coping cap
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const copingMat = new THREE.MeshStandardMaterial({ map: textures.terracotta, roughness: 0.76 });
  const frontParapet = new THREE.Mesh(new THREE.BoxGeometry(rW, 0.24, 0.09), parapetMat);
  frontParapet.position.set(0, 0.28, rD / 2 - 0.045);
  const backParapet = new THREE.Mesh(new THREE.BoxGeometry(rW, 0.24, 0.09), parapetMat);
  backParapet.position.set(0, 0.28, -rD / 2 + 0.045);
  const frontCoping = new THREE.Mesh(new THREE.BoxGeometry(rW + 0.04, 0.045, 0.13), copingMat);
  frontCoping.position.set(0, 0.42, rD / 2 - 0.045);
  const backCoping = new THREE.Mesh(new THREE.BoxGeometry(rW + 0.04, 0.045, 0.13), copingMat);
  backCoping.position.set(0, 0.42, -rD / 2 + 0.045);
  roofGroup.add(frontParapet, backParapet, frontCoping, backCoping);

  // Lift machine overrun + overhead water tank
  const liftOverrun = new THREE.Mesh(
    new THREE.BoxGeometry(rW * 0.24, 0.55, rD * 0.38),
    new THREE.MeshStandardMaterial({ map: textures.travertine, roughness: 0.75 })
  );
  liftOverrun.position.set(0, 0.43, -rD * 0.12);
  liftOverrun.castShadow = true;
  roofGroup.add(liftOverrun);

  if (!options.simplifiedForMobile) {
    // Overhead water storage tanks on terrace
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.2 });
    [-0.18, 0.18].forEach((tx) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 12), tankMat);
      tank.position.set(rW * 0.3 + tx, 0.34, -rD * 0.16);
      tank.castShadow = true;
      roofGroup.add(tank);
    });

    // Angled photovoltaic solar panels + insulated Pune solar water heater drums
    const solarMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e3a5f,
      roughness: 0.15,
      metalness: 0.65,
      clearcoat: 0.85,
    });
    const solar = new THREE.Mesh(new THREE.BoxGeometry(rW * 0.34, 0.04, rD * 0.32), solarMat);
    solar.position.set(-rW * 0.26, 0.3, -rD * 0.1);
    solar.rotation.x = 0.24;
    solar.castShadow = true;
    roofGroup.add(solar);

    const heaterDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, rW * 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.5 })
    );
    heaterDrum.rotation.z = Math.PI / 2;
    heaterDrum.position.set(-rW * 0.26, 0.44, -rD * 0.26);
    heaterDrum.castShadow = true;
    roofGroup.add(heaterDrum);

    // Rooftop teak pergola & terrace garden strip
    const roofGarden = new THREE.Mesh(
      new THREE.BoxGeometry(rW * 0.44, 0.1, rD * 0.28),
      shrubMat
    );
    roofGarden.position.set(-rW * 0.2, 0.21, rD * 0.22);
    roofGroup.add(roofGarden);

    for (let i = 0; i < 4; i++) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(rW * 0.42, 0.045, 0.08), soffitWoodMat);
      beam.position.set(rW * 0.22, 0.56, -rD * 0.15 + i * (rD * 0.14));
      beam.castShadow = true;
      roofGroup.add(beam);
    }
  }

  root.add(roofGroup);

  return {
    buildingId: building.buildingId,
    root,
    floors,
    unitMeshes,
    unitMeshById,
    roofGroup,
    roofBaseY,
    totalHeight: roofBaseY + 0.85,
  };
}
