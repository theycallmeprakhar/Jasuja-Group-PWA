import * as THREE from 'three';
import {
  createBougainvilleaTrellis,
  createCourtyardGazebo,
  createGardenBollard,
  createHangingLanternGarland,
  createIndianScooter,
  createIndianTree,
  createLotusCourtyardFountain,
  createParkBench,
  createPuneAutoRickshaw,
  createPuneBusShelter,
  createPuneStreetLamp,
  createSahyadriHorizon,
  createSocietyEntranceGate,
  createSocietyGardenSwing,
  createSocietySignTotem,
  createStonePavedSidewalk,
  createTerracottaPot,
  createTreeChabutra,
  createTulsiVrindavan,
  createTwoWheelerShed,
  createWalkwayLanternPost,
} from './indianProps';
import { ProceduralTextureSet } from './webglUtils';

export function createTreeGroup(
  scale = 1,
  variant: 'canopy' | 'palm' | 'gulmohar' | 'neem' | 'ashok' | 'banyan' = 'canopy'
): THREE.Group {
  const mapped = variant === 'canopy' ? 'neem' : variant;
  return createIndianTree(scale, mapped);
}

export function createParkedCar(
  colorHex = 0xe2e8f0,
  style: 'sedan' | 'suv' = 'sedan'
): THREE.Group {
  const car = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.24,
    metalness: 0.55,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });

  const cabinGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.05,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85,
  });

  const bodyLen = style === 'suv' ? 1.85 : 1.92;
  const bodyH = style === 'suv' ? 0.34 : 0.28;
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.84, bodyH, bodyLen), bodyMat);
  chassis.position.y = 0.28;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  car.add(chassis);

  const cabinLen = style === 'suv' ? 1.18 : 0.96;
  const cabinH = style === 'suv' ? 0.3 : 0.26;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, cabinH, cabinLen),
    cabinGlassMat
  );
  cabin.position.set(0, 0.28 + bodyH / 2 + cabinH / 2 - 0.02, style === 'suv' ? -0.12 : -0.05);
  cabin.castShadow = true;
  car.add(cabin);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.04, cabinLen * 0.86),
    bodyMat
  );
  roof.position.set(0, cabin.position.y + cabinH / 2 + 0.01, cabin.position.z);
  car.add(roof);

  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef3c7,
    emissiveIntensity: 0.45,
    roughness: 0.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  [-0.28, 0.28].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.04), headMat);
    hl.position.set(lx, 0.3, bodyLen / 2 + 0.01);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.04), tailMat);
    tl.position.set(lx, 0.31, -bodyLen / 2 - 0.01);
    car.add(hl, tl);
  });

  const wheelPositions: Array<[number, number, number]> = [
    [-0.41, 0.15, bodyLen * 0.32],
    [0.41, 0.15, bodyLen * 0.32],
    [-0.41, 0.15, -bodyLen * 0.32],
    [0.41, 0.15, -bodyLen * 0.32],
  ];
  const tireGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.1, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.11, 10);
  rimGeo.rotateZ(Math.PI / 2);

  wheelPositions.forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(wx, wy, wz);
    car.add(tire, rim);
  });

  return car;
}

export interface CampusGroundOptions {
  includeHills?: boolean;
  includeGate?: boolean;
  includeGazebo?: boolean;
  warmEveningLights?: boolean;
}

export function createPuneCampusGround(
  textures: ProceduralTextureSet,
  width = 48,
  depth = 38,
  simplified = false,
  options: CampusGroundOptions = {}
): THREE.Group {
  const {
    includeHills = true,
    includeGate = width >= 26,
    includeGazebo = width >= 34,
    warmEveningLights = false,
  } = options;

  const campus = new THREE.Group();

  // 1. Distant Sahyadri Western Ghats Foothill Horizon
  if (includeHills) {
    campus.add(createSahyadriHorizon(simplified));
  }

  // 2. Warm sunlit Pune earth & green lawn base
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xe4ece5,
    roughness: 0.94,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(185, 185), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.025;
  ground.receiveShadow = true;
  campus.add(ground);

  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0xbfd8bf,
    roughness: 0.9,
    metalness: 0.0,
  });
  const outerLawn = new THREE.Mesh(
    new THREE.BoxGeometry(width + 14, 0.02, depth + 12),
    lawnMat
  );
  outerLawn.position.set(0, -0.008, -0.5);
  outerLawn.receiveShadow = true;
  campus.add(outerLawn);

  // 3. Paved interlocking-stone compound courtyard apron + warm brick garden walking track
  const paverMat = new THREE.MeshStandardMaterial({
    map: textures.paverDriveway,
    roughness: 0.85,
    metalness: 0.04,
  });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(width, 0.04, depth), paverMat);
  apron.position.set(0, 0, 0);
  apron.receiveShadow = true;
  campus.add(apron);

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: textures.cobblePath,
    roughness: 0.86,
  });
  const walkway = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.78, 0.045, 1.35),
    cobbleMat
  );
  walkway.position.set(0, 0.005, depth / 2 - 2.35);
  walkway.receiveShadow = true;
  campus.add(walkway);

  // Landscaped inner garden lawn pockets
  const pocketMat = new THREE.MeshStandardMaterial({
    color: 0x84c288,
    roughness: 0.88,
  });
  const pocketW = Math.max(3.6, width * 0.24);
  const pocketD = Math.max(3.4, depth * 0.2);
  [-width * 0.28, width * 0.28].forEach((px) => {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(pocketW, 0.055, pocketD), pocketMat);
    patch.position.set(px, 0.006, depth / 2 - pocketD / 2 - 3.2);
    patch.receiveShadow = true;
    campus.add(patch);
  });

  // 4. Front Pune street asphalt road & traditional stone-paved sidewalks
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.88,
    metalness: 0.04,
  });
  const road = new THREE.Mesh(new THREE.BoxGeometry(width + 48, 0.05, 5.4), roadMat);
  road.position.set(0, 0.005, depth / 2 + 3.45);
  road.receiveShadow = true;
  campus.add(road);

  const nearSidewalk = createStonePavedSidewalk(textures, width + 18, 1.55, !simplified);
  nearSidewalk.position.set(0, 0, depth / 2 + 0.55);
  campus.add(nearSidewalk);

  const farSidewalk = createStonePavedSidewalk(textures, width + 20, 1.45, false);
  farSidewalk.rotation.y = Math.PI;
  farSidewalk.position.set(0, 0, depth / 2 + 6.8);
  campus.add(farSidewalk);

  // Always keep at least one Bajaj auto-rickshaw & classic Indian scooters on street (including mobile/compact)
  const leadAuto = createPuneAutoRickshaw();
  leadAuto.rotation.y = Math.PI / 2;
  leadAuto.position.set(width * 0.16, 0.03, depth / 2 + 2.15);
  campus.add(leadAuto);

  const parkedScooterA = createIndianScooter(0xe11d48);
  parkedScooterA.rotation.y = -0.35;
  parkedScooterA.position.set(-width * 0.16, 0.11, depth / 2 + 0.45);
  campus.add(parkedScooterA);

  const parkedScooterB = createIndianScooter(0xf8fafc);
  parkedScooterB.rotation.y = -0.22;
  parkedScooterB.position.set(-width * 0.16 + 0.58, 0.11, depth / 2 + 0.48);
  campus.add(parkedScooterB);

  // Always show traditional Pune warm amber street lamps & walkway hanging lanterns
  const coreLampXs = width >= 34 ? [-15.5, -6.8, 6.8, 15.5] : [-6.0, 6.0];
  coreLampXs.forEach((lx, idx) => {
    const lamp = createPuneStreetLamp(warmEveningLights && idx < 2);
    lamp.position.set(lx, 0.11, depth / 2 + 0.52);
    lamp.rotation.y = -Math.PI / 2;
    campus.add(lamp);
  });

  const postXs = width >= 34 ? [-11.5, -5.2, 5.2, 11.5] : [-4.3, -1.65, 1.65, 4.3];
  postXs.forEach((px, idx) => {
    const wPost = createWalkwayLanternPost(warmEveningLights && idx % 2 === 0);
    wPost.position.set(px, 0.02, depth / 2 - 3.05);
    wPost.rotation.y = -Math.PI / 2;
    campus.add(wPost);
  });

  if (!simplified) {
    // Crisp dashed road lane stripes + pedestrian zebra crossing + yellow speed breaker
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let x = -width * 0.65; x <= width * 0.65; x += 4.2) {
      if (Math.abs(x) < 2.5) continue;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.015, 0.14), stripeMat);
      dash.position.set(x, 0.036, depth / 2 + 3.7);
      campus.add(dash);
    }

    // Zebra crossing outside society gate
    for (let zOff = -1.6; zOff <= 1.6; zOff += 0.68) {
      const zebra = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.016, 0.32), stripeMat);
      zebra.position.set(0, 0.036, depth / 2 + 3.7 + zOff);
      campus.add(zebra);
    }

    // Classic yellow-and-black Pune speed breaker strip beside gate
    const breakerYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });
    const breakerBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    for (let s = 0; s < 6; s++) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.05, 0.62),
        s % 2 === 0 ? breakerYellow : breakerBlack
      );
      seg.position.set(-4.2, 0.04, depth / 2 + 1.85 + s * 0.68);
      campus.add(seg);
    }

    // 5. Full 4-Sided Deccan Basalt & Travertine Compound Wall
    const basaltMat = new THREE.MeshStandardMaterial({
      map: textures.deccanBasalt,
      roughness: 0.82,
      metalness: 0.04,
    });
    const capMat = new THREE.MeshStandardMaterial({
      map: textures.travertine,
      roughness: 0.72,
    });

    const addWallSegment = (w: number, d: number, x: number, z: number) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.86, d), basaltMat);
      wall.position.set(x, 0.43, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), capMat);
      cap.position.set(x, 0.9, z);
      campus.add(wall, cap);
    };

    addWallSegment(width, 0.26, 0, -depth / 2);
    addWallSegment(0.26, depth, -width / 2, 0);
    addWallSegment(0.26, depth, width / 2, 0);

    // Front compound walls + grand society gatehouse + society name monolith totem
    if (includeGate) {
      const gateGap = 6.2;
      const sideLen = Math.max(2.5, (width - gateGap) / 2);
      addWallSegment(sideLen, 0.26, -gateGap / 2 - sideLen / 2, depth / 2);
      addWallSegment(sideLen, 0.26, gateGap / 2 + sideLen / 2, depth / 2);

      const gate = createSocietyEntranceGate(textures, gateGap);
      gate.position.set(0, 0.02, depth / 2);
      campus.add(gate);

      const totem = createSocietySignTotem(textures);
      totem.position.set(gateGap / 2 + 1.85, 0.02, depth / 2 + 0.45);
      campus.add(totem);
    }

    // 6. Decorative Hanging Lantern Garlands spanning cobblestone walkways
    const garlandXs = width >= 34 ? [-width * 0.2, width * 0.2] : [-5.8, 5.8];
    garlandXs.forEach((gx, idx) => {
      const garland = createHangingLanternGarland(
        textures,
        2.3,
        warmEveningLights && idx === 0
      );
      garland.position.set(gx, 0.02, depth / 2 - 2.35);
      garland.rotation.y = Math.PI / 2;
      campus.add(garland);
    });

    // 7. Native Columnar Ashok Trees lining inside compound walls
    const ashokStep = width >= 34 ? 6.8 : 6.0;
    for (let x = -width / 2 + 2.4; x <= width / 2 - 2.4; x += ashokStep) {
      const backAshok = createIndianTree(0.92, 'ashok');
      backAshok.position.set(x, 0.02, -depth / 2 + 1.05);
      campus.add(backAshok);
    }
    [-width / 2 + 1.15, width / 2 - 1.15].forEach((sideX) => {
      [-depth * 0.28, depth * 0.14].forEach((sideZ) => {
        const sideAshok = createIndianTree(0.88, 'ashok');
        sideAshok.position.set(sideX, 0.02, sideZ);
        campus.add(sideAshok);
      });
    });

    // 8. Rich Pune Residential Society Courtyard Amenities (Full Campus vs Compact)
    if (includeGazebo) {
      // Right garden zone: Mangalore-tiled Courtyard Gazebo + Garden Jhula Swing
      const gazebo = createCourtyardGazebo(textures);
      gazebo.position.set(width * 0.3, 0.02, depth / 2 - 5.4);
      campus.add(gazebo);

      const jhula = createSocietyGardenSwing(textures);
      jhula.position.set(width * 0.14, 0.02, depth / 2 - 4.8);
      jhula.rotation.y = -0.25;
      campus.add(jhula);

      // Left garden zone: Stepped Lotus Fountain Kund + Tulsi Vrindavan + Park Benches
      const lotusFountain = createLotusCourtyardFountain(textures);
      lotusFountain.position.set(-width * 0.24, 0.02, depth / 2 - 5.2);
      campus.add(lotusFountain);

      const tulsi = createTulsiVrindavan(textures);
      tulsi.position.set(-width * 0.36, 0.03, depth / 2 - 4.1);
      campus.add(tulsi);

      const benchL = createParkBench(textures);
      benchL.position.set(-width * 0.13, 0.02, depth / 2 - 3.6);
      benchL.rotation.y = 0.35;
      const benchR = createParkBench(textures);
      benchR.position.set(width * 0.22, 0.02, depth / 2 - 2.35);
      benchR.rotation.y = Math.PI;
      campus.add(benchL, benchR);

      // Bougainvillea Pergola Arch bridging walkway
      const archL = createBougainvilleaTrellis(textures, 2.4);
      archL.position.set(-width * 0.28, 0.02, depth / 2 - 2.35);
      archL.rotation.y = Math.PI / 2;
      const archR = createBougainvilleaTrellis(textures, 2.4);
      archR.position.set(width * 0.34, 0.02, depth / 2 - 2.35);
      archR.rotation.y = Math.PI / 2;
      campus.add(archL, archR);

      // Covered Residential Two-Wheeler & EV Charging Shed
      const shed = createTwoWheelerShed(textures);
      shed.position.set(-width * 0.38, 0.02, depth * 0.04);
      shed.rotation.y = Math.PI / 2;
      campus.add(shed);

      // Shaded Banyan Chabutra Platform + PMPML Bus Shelter along outer Pune avenue
      const chabutra = createTreeChabutra(textures);
      chabutra.position.set(-width * 0.42, 0.02, depth / 2 + 6.9);
      campus.add(chabutra);

      const busShelter = createPuneBusShelter();
      busShelter.position.set(width * 0.32, 0.05, depth / 2 + 6.35);
      busShelter.rotation.y = Math.PI;
      campus.add(busShelter);

      // Pathway lamp bollards along central society driveway
      [-2.8, 2.8].forEach((bx) => {
        [depth / 2 - 2.6, depth / 2 - 6.6].forEach((bz) => {
          const bollard = createGardenBollard();
          bollard.position.set(bx, 0.02, bz);
          campus.add(bollard);
        });
      });

      // Blooming Gulmohar trees framing compound
      const g1 = createIndianTree(1.06, 'gulmohar');
      g1.position.set(-width * 0.39, 0.02, depth / 2 - 2.1);
      const g2 = createIndianTree(1.0, 'gulmohar');
      g2.position.set(width * 0.41, 0.02, depth / 2 - 2.2);
      campus.add(g1, g2);
    } else {
      // Compact campus Pune corner: Tulsi Vrindavan, Lotus Fountain, Park Bench, Bougainvillea & Gulmohar
      const tulsi = createTulsiVrindavan(textures);
      tulsi.scale.setScalar(0.85);
      tulsi.position.set(-width * 0.34, 0.02, depth / 2 - 2.5);
      campus.add(tulsi);

      const lotusSmall = createLotusCourtyardFountain(textures);
      lotusSmall.scale.setScalar(0.75);
      lotusSmall.position.set(width * 0.33, 0.02, depth / 2 - 3.6);
      campus.add(lotusSmall);

      const benchC = createParkBench(textures);
      benchC.position.set(-width * 0.24, 0.02, depth / 2 - 1.6);
      benchC.rotation.y = 0.25;
      campus.add(benchC);

      const gCompact = createIndianTree(0.92, 'gulmohar');
      gCompact.position.set(width * 0.38, 0.02, depth / 2 - 2.2);
      campus.add(gCompact);

      [-width * 0.2, width * 0.2].forEach((bx) => {
        const bollard = createGardenBollard();
        bollard.position.set(bx, 0.02, depth / 2 - 1.2);
        campus.add(bollard);
      });
    }

    // 9. Terracotta marigold pots near front lawn edges
    [-width * 0.14, width * 0.14].forEach((px, idx) => {
      const pot = createTerracottaPot(textures, idx === 0 ? 0xf97316 : 0xe11d48, 1.05);
      pot.position.set(px, 0.02, depth / 2 - 1.05);
      campus.add(pot);
    });

    // 10. Additional Pune Street Life: Second Parked Bajaj Auto-Rickshaw + Classic Indian Scooters
    const secondAuto = createPuneAutoRickshaw();
    secondAuto.rotation.y = -Math.PI / 2;
    secondAuto.position.set(-width * 0.22, 0.03, depth / 2 + 2.2);
    campus.add(secondAuto);

    const scooterC = createIndianScooter(0x0284c7);
    scooterC.rotation.y = 0.24;
    scooterC.position.set(width * 0.26, 0.11, depth / 2 + 0.45);
    campus.add(scooterC);

    const scooterD = createIndianScooter(0x0f766e);
    scooterD.rotation.y = 0.15;
    scooterD.position.set(width * 0.26 + 0.56, 0.11, depth / 2 + 0.48);
    campus.add(scooterD);
  }

  return campus;
}
