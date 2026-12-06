import * as THREE from 'three';
import { ProceduralTextureSet } from './webglUtils';

/**
 * Creates two concentric rings of layered Sahyadri (Western Ghats) foothills
 * framing the horizon with Deccan plateau escarpments and distant Pune skyline blocks.
 */
export function createSahyadriHorizon(simplified = false): THREE.Group {
  const horizon = new THREE.Group();
  horizon.name = 'sahyadri-horizon';

  const makeRidgeRing = (
    innerR: number,
    outerR: number,
    segments: number,
    baseHeight: number,
    peakAmp: number,
    seedOffset: number,
    lowColorHex: number,
    highColorHex: number
  ) => {
    const radialSteps = 3;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const lowCol = new THREE.Color(lowColorHex);
    const highCol = new THREE.Color(highColorHex);
    const tmpCol = new THREE.Color();

    for (let s = 0; s <= segments; s++) {
      const t = (s / segments) * Math.PI * 2;
      const cos = Math.cos(t);
      const sin = Math.sin(t);

      const ridgeWave =
        0.52 +
        0.26 * Math.sin(t * 3 + seedOffset) +
        0.15 * Math.cos(t * 7 - seedOffset * 1.3) +
        0.09 * Math.sin(t * 13 + seedOffset * 0.7);
      // Slight flat-top Deccan mesa plateau look on higher peaks
      const mesa = Math.min(0.92, Math.max(0.18, ridgeWave));
      const crestY = baseHeight + peakAmp * mesa;
      const midR = innerR + (outerR - innerR) * (0.48 + 0.08 * Math.sin(t * 5 + seedOffset));

      positions.push(cos * innerR, -0.1, sin * innerR);
      colors.push(lowCol.r, lowCol.g, lowCol.b);

      positions.push(cos * midR, crestY, sin * midR);
      tmpCol.copy(lowCol).lerp(highCol, mesa);
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);

      positions.push(cos * outerR, -0.2, sin * outerR);
      colors.push(lowCol.r, lowCol.g, lowCol.b);
    }

    const stride = radialSteps;
    for (let s = 0; s < segments; s++) {
      const a0 = s * stride;
      const b0 = (s + 1) * stride;
      indices.push(a0, a0 + 1, b0);
      indices.push(b0, a0 + 1, b0 + 1);
      indices.push(a0 + 1, a0 + 2, b0 + 1);
      indices.push(b0 + 1, a0 + 2, b0 + 2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    return mesh;
  };

  horizon.add(
    makeRidgeRing(42, 60, simplified ? 40 : 76, 1.9, 5.4, 0.4, 0xc3d5c8, 0x8ea99a)
  );

  if (!simplified) {
    horizon.add(makeRidgeRing(56, 86, 88, 3.8, 9.2, 2.1, 0xd4e2dc, 0x97b0bc));

    // Distant Pune neighborhood residential silhouettes along valley edges
    const count = 26;
    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    const blockMat = new THREE.MeshStandardMaterial({
      color: 0xdbe3e6,
      roughness: 0.85,
      metalness: 0.02,
    });
    const inst = new THREE.InstancedMesh(blockGeo, blockMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const angle = Math.PI + ((i / (count - 1)) - 0.5) * 2.8;
      const dist = 30 + (i % 4) * 3.5;
      const w = 1.9 + (i % 3) * 0.85;
      const h = 1.8 + ((i * 7) % 6) * 0.65;
      const d = 1.7 + (i % 2) * 0.75;
      dummy.position.set(Math.cos(angle) * dist, h / 2 - 0.05, Math.sin(angle) * dist);
      dummy.rotation.y = angle + 0.25;
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    horizon.add(inst);
  }

  return horizon;
}

/**
 * Native Indian & Pune residential landscape trees:
 * - 'gulmohar': Wide umbrella canopy bursting with vibrant vermilion-orange flowers
 * - 'neem': Dense layered shade tree
 * - 'ashok': Tall columnar Indian compound evergreen
 * - 'palm': Slender coconut / areca palm
 * - 'banyan': Broad sacred Peepal/Banyan shade tree with aerial prop roots
 */
export function createIndianTree(
  scale = 1,
  variant: 'gulmohar' | 'neem' | 'ashok' | 'palm' | 'banyan' = 'neem'
): THREE.Group {
  const tree = new THREE.Group();

  const trunkMat = new THREE.MeshStandardMaterial({
    color: variant === 'gulmohar' ? 0x6e5442 : 0x5c4333,
    roughness: 0.9,
    metalness: 0.02,
  });

  if (variant === 'palm') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.14, 2.6, 8),
      trunkMat
    );
    trunk.position.y = 1.3;
    trunk.castShadow = true;
    tree.add(trunk);

    const frondMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.78,
      metalness: 0.03,
    });
    for (let i = 0; i < 8; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.42, 5), frondMat);
      const angle = (i / 8) * Math.PI * 2;
      frond.position.set(Math.cos(angle) * 0.45, 2.52, Math.sin(angle) * 0.45);
      frond.rotation.z = -Math.cos(angle) * 1.1;
      frond.rotation.x = Math.sin(angle) * 1.1;
      frond.castShadow = true;
      tree.add(frond);
    }
  } else if (variant === 'ashok') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.13, 0.9, 7),
      trunkMat
    );
    trunk.position.y = 0.45;
    trunk.castShadow = true;
    tree.add(trunk);

    const ashokLeaf = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.82,
      metalness: 0.02,
    });
    const tiers = [
      { y: 1.15, r: 0.46, h: 1.15 },
      { y: 1.85, r: 0.39, h: 1.1 },
      { y: 2.5, r: 0.28, h: 0.95 },
    ];
    tiers.forEach((tier) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 8), ashokLeaf);
      cone.position.y = tier.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    });
  } else if (variant === 'banyan') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.32, 1.45, 9),
      trunkMat
    );
    trunk.position.y = 0.72;
    trunk.castShadow = true;
    tree.add(trunk);

    // Hanging aerial prop roots
    [
      [-0.65, 0.2],
      [0.62, -0.25],
      [0.15, 0.65],
    ].forEach(([rx, rz]) => {
      const prop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.045, 1.65, 6),
        trunkMat
      );
      prop.position.set(rx, 0.82, rz);
      prop.castShadow = true;
      tree.add(prop);
    });

    const banyanLeaf = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.84,
    });
    const brightLeaf = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.82,
    });
    const puffs: Array<[number, number, number, number, boolean]> = [
      [0, 2.05, 0, 1.12, true],
      [-0.78, 1.82, 0.3, 0.78, false],
      [0.82, 1.85, -0.25, 0.82, true],
      [0.12, 2.38, 0.48, 0.72, false],
    ];
    puffs.forEach(([x, y, z, r, dark]) => {
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        dark ? banyanLeaf : brightLeaf
      );
      crown.scale.set(1.22, 0.68, 1.18);
      crown.position.set(x, y, z);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);
    });
  } else if (variant === 'gulmohar') {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.18, 1.25, 8),
      trunkMat
    );
    trunk.position.y = 0.62;
    trunk.castShadow = true;
    tree.add(trunk);

    [-0.35, 0.35].forEach((dir) => {
      const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.95, 6), trunkMat);
      limb.position.set(dir * 0.65, 1.38, dir * 0.2);
      limb.rotation.z = -dir * 0.62;
      limb.castShadow = true;
      tree.add(limb);
    });

    const greenMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.84,
      metalness: 0.02,
    });
    const scarletMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.72,
      metalness: 0.02,
    });
    const crimsonMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.74,
      metalness: 0.02,
    });

    const greens: Array<[number, number, number, number]> = [
      [0, 1.88, 0, 0.82],
      [-0.65, 1.76, 0.22, 0.62],
      [0.68, 1.78, -0.2, 0.64],
      [0.08, 1.84, 0.58, 0.56],
    ];
    greens.forEach(([x, y, z, r]) => {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), greenMat);
      crown.scale.set(1.18, 0.58, 1.18);
      crown.position.set(x, y, z);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);
    });

    const blooms: Array<[number, number, number, number, boolean]> = [
      [-0.45, 2.1, 0.36, 0.42, true],
      [0.52, 2.08, 0.14, 0.45, false],
      [0.05, 2.22, -0.34, 0.4, true],
      [-0.78, 1.94, -0.2, 0.34, false],
      [0.72, 1.96, 0.42, 0.32, true],
    ];
    blooms.forEach(([x, y, z, r, isScarlet]) => {
      const flowerCrown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        isScarlet ? scarletMat : crimsonMat
      );
      flowerCrown.scale.set(1.2, 0.55, 1.15);
      flowerCrown.position.set(x, y, z);
      flowerCrown.castShadow = true;
      tree.add(flowerCrown);
    });
  } else {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.19, 1.48, 8),
      trunkMat
    );
    trunk.position.y = 0.74;
    trunk.castShadow = true;
    tree.add(trunk);

    const leafPalette = [0x15803d, 0x16a34a, 0x166534];
    const puffs = [
      { pos: [0, 2.02, 0], r: 0.88, c: leafPalette[0] },
      { pos: [-0.48, 1.72, 0.28], r: 0.64, c: leafPalette[1] },
      { pos: [0.5, 1.78, -0.24], r: 0.65, c: leafPalette[2] },
      { pos: [0.16, 2.38, 0.18], r: 0.56, c: leafPalette[1] },
    ];
    puffs.forEach((p) => {
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(p.r, 1),
        new THREE.MeshStandardMaterial({
          color: p.c,
          roughness: 0.84,
          metalness: 0.02,
        })
      );
      crown.position.set(p.pos[0], p.pos[1], p.pos[2]);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);
    });
  }

  tree.scale.setScalar(scale);
  return tree;
}

/**
 * Traditional Pune circular basalt-and-sandstone Chabutra (raised seating platform)
 * surrounding a grand Banyan shade tree.
 */
export function createTreeChabutra(textures: ProceduralTextureSet): THREE.Group {
  const chabutra = new THREE.Group();

  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.deccanBasalt,
    roughness: 0.84,
  });
  const travMat = new THREE.MeshStandardMaterial({
    map: textures.travertine,
    roughness: 0.74,
  });

  const lowerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.65, 0.26, 16),
    basaltMat
  );
  lowerRing.position.y = 0.13;
  lowerRing.receiveShadow = true;
  lowerRing.castShadow = true;

  const seatRim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.46, 0.18, 16),
    travMat
  );
  seatRim.position.y = 0.34;
  seatRim.receiveShadow = true;
  seatRim.castShadow = true;

  const soilBed = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 0.06, 14),
    new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.95 })
  );
  soilBed.position.y = 0.44;

  const banyan = createIndianTree(1.05, 'banyan');
  banyan.position.y = 0.42;

  chabutra.add(lowerRing, seatRim, soilBed, banyan);
  return chabutra;
}

/**
 * Stepped Deccan basalt lotus fountain kund for Pune residential courtyards.
 */
export function createLotusCourtyardFountain(
  textures: ProceduralTextureSet
): THREE.Group {
  const fountain = new THREE.Group();

  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.deccanBasalt,
    roughness: 0.8,
  });
  const travMat = new THREE.MeshStandardMaterial({
    map: textures.travertine,
    roughness: 0.7,
  });

  const basinWall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.65, 0.34, 8),
    basaltMat
  );
  basinWall.position.y = 0.17;
  basinWall.castShadow = true;
  basinWall.receiveShadow = true;

  const coping = new THREE.Mesh(
    new THREE.CylinderGeometry(1.62, 1.62, 0.07, 8),
    travMat
  );
  coping.position.y = 0.36;

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.36, 0.05, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.82,
    })
  );
  water.position.y = 0.31;

  // Sculpted sandstone central pedestal & double bowl
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.65, 10), travMat);
  stem.position.y = 0.62;
  stem.castShadow = true;

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.24, 0.16, 12), travMat);
  bowl.position.y = 0.94;
  bowl.castShadow = true;

  const topFinial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), travMat);
  topFinial.position.y = 1.08;

  // Floating lotus lily pads & pink lotus blossoms
  const padMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 });
  const pads: Array<[number, number, boolean]> = [
    [-0.65, 0.42, true],
    [0.72, -0.35, true],
    [-0.45, -0.68, false],
    [0.52, 0.66, false],
  ];
  pads.forEach(([px, pz, withFlower]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 10), padMat);
    pad.position.set(px, 0.34, pz);
    fountain.add(pad);
    if (withFlower) {
      const flower = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.1, 7), lotusMat);
      flower.rotation.x = Math.PI;
      flower.position.set(px, 0.39, pz);
      fountain.add(flower);
    }
  });

  fountain.add(basinWall, coping, water, stem, bowl, topFinial);
  return fountain;
}

/**
 * Indian garden jhula (teak pergola swing with Mangalore-tile gable roof).
 */
export function createSocietyGardenSwing(textures: ProceduralTextureSet): THREE.Group {
  const jhula = new THREE.Group();

  const teakMat = new THREE.MeshStandardMaterial({ map: textures.teakWood, roughness: 0.58 });
  const tileMat = new THREE.MeshStandardMaterial({ map: textures.mangaloreTile, roughness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.85,
  });

  // Ground stone pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.08, 1.55),
    new THREE.MeshStandardMaterial({ map: textures.cobblePath, roughness: 0.86 })
  );
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  jhula.add(pad);

  // Side timber columns
  [-0.95, 0.95].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.95, 0.14), teakMat);
    col.position.set(px, 1.0, 0);
    col.castShadow = true;
    jhula.add(col);
  });

  // Top crossbeam + Mangalore-tile overhang
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.16), teakMat);
  beam.position.set(0, 1.98, 0);
  beam.castShadow = true;

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.08, 1.25), tileMat);
  canopy.position.set(0, 2.12, 0);
  canopy.rotation.x = 0.08;
  canopy.castShadow = true;
  jhula.add(beam, canopy);

  // Suspension chains/rods + cushioned swing seat
  [-0.62, 0.62].forEach((sx) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.32, 6), steelMat);
    rod.position.set(sx, 1.3, 0);
    jhula.add(rod);
  });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.09, 0.54), teakMat);
  seat.position.set(0, 0.64, 0);
  seat.castShadow = true;

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.34, 0.07), teakMat);
  backrest.position.set(0, 0.82, -0.24);

  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.07, 0.44),
    new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.78 })
  );
  cushion.position.set(0, 0.71, 0.02);

  jhula.add(seat, backrest, cushion);
  return jhula;
}

/**
 * Covered residential society two-wheeler & EV charging shed with parked scooters.
 */
export function createTwoWheelerShed(textures: ProceduralTextureSet): THREE.Group {
  const shed = new THREE.Group();

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.68,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.35,
    metalness: 0.45,
  });

  // Concrete pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.06, 2.1),
    new THREE.MeshStandardMaterial({ map: textures.paverDriveway, roughness: 0.85 })
  );
  pad.position.y = 0.03;
  pad.receiveShadow = true;
  shed.add(pad);

  // 4 steel support posts
  [-1.5, 1.5].forEach((px) => {
    [-0.75, 0.75].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.65, 8), frameMat);
      post.position.set(px, 0.85, pz);
      post.castShadow = true;
      shed.add(post);
    });
  });

  // Sloped sheet canopy
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 2.25), canopyMat);
  roof.position.set(0, 1.72, 0);
  roof.rotation.x = 0.14;
  roof.castShadow = true;
  shed.add(roof);

  // EV Charging Wall Totem inside shed
  const evBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.52, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  evBox.position.set(-1.32, 0.78, -0.72);
  const evLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.05, 0.03),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.7,
    })
  );
  evLed.position.set(-1.32, 0.92, -0.63);
  shed.add(evBox, evLed);

  // 3 Parked Indian scooters neatly lined inside
  const colors = [0x0f766e, 0xf8fafc, 0xe11d48];
  [-0.75, 0.1, 0.95].forEach((sx, i) => {
    const sc = createIndianScooter(colors[i]);
    sc.position.set(sx, 0.06, 0.05);
    sc.rotation.y = 0.12;
    shed.add(sc);
  });

  return shed;
}

/**
 * Pune PMPML-inspired avenue bus shelter canopy along the city street curb.
 */
export function createPuneBusShelter(): THREE.Group {
  const shelter = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.78,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x047857,
    roughness: 0.42,
    metalness: 0.25,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.48,
  });

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.08, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 })
  );
  base.position.y = 0.04;
  base.receiveShadow = true;
  shelter.add(base);

  [-1.55, 1.55].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.9, 8), steelMat);
    post.position.set(px, 0.98, -0.45);
    post.castShadow = true;
    shelter.add(post);
  });

  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.38, 0.04), glassMat);
  backGlass.position.set(0, 1.05, -0.45);
  shelter.add(backGlass);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.08, 1.45), steelMat);
  roof.position.set(0, 1.96, 0.08);
  roof.rotation.x = -0.06;
  roof.castShadow = true;
  shelter.add(roof);

  const fascia = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.16, 0.06), emeraldMat);
  fascia.position.set(0, 1.92, 0.78);
  shelter.add(fascia);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.42), steelMat);
  bench.position.set(-0.2, 0.48, -0.18);
  bench.castShadow = true;
  shelter.add(bench);

  // Route sign totem beside shelter
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.05, 0.12), emeraldMat);
  signPost.position.set(2.05, 1.02, 0);
  signPost.castShadow = true;
  shelter.add(signPost);

  return shelter;
}

/**
 * Traditional Pune heritage cast-iron & brass street lamp with glowing warm amber lantern.
 */
export function createPuneStreetLamp(withWarmLight = false): THREE.Group {
  const lamp = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.3,
    metalness: 0.82,
  });

  // Fluted octagonal heritage base pedestal
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 8), ironMat);
  plinth.position.y = 0.21;
  plinth.castShadow = true;

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.16, 8), brassMat);
  collar.position.y = 0.48;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 2.85, 8), ironMat);
  pole.position.y = 1.92;
  pole.castShadow = true;

  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 6, 12), brassMat);
  midRing.rotation.x = Math.PI / 2;
  midRing.position.y = 2.05;

  // Curved heritage bracket arm & scroll brace
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.055, 0.055), ironMat);
  arm.position.set(0.37, 3.32, 0);

  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.035, 0.035), brassMat);
  brace.position.set(0.22, 3.12, 0);
  brace.rotation.z = 0.68;

  // Traditional hexagonal Pune amber glass lantern housing + brass crown cap
  const lanternX = 0.74;
  const lanternY = 3.08;

  const amberGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.1, 0.28, 6),
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xff9500,
      emissiveIntensity: 1.55,
      roughness: 0.22,
    })
  );
  amberGlass.position.set(lanternX, lanternY, 0);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 6), ironMat);
  lanternCap.position.set(lanternX, lanternY + 0.21, 0);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), brassMat);
  finial.position.set(lanternX, lanternY + 0.31, 0);

  // Subtle translucent warm amber halo around globe
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshBasicMaterial({
      color: 0xffb703,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    })
  );
  halo.position.set(lanternX, lanternY, 0);

  lamp.add(plinth, collar, pole, midRing, arm, brace, amberGlass, lanternCap, finial, halo);

  if (withWarmLight) {
    const pt = new THREE.PointLight(0xffa726, 2.6, 10.5, 1.7);
    pt.position.set(lanternX, lanternY - 0.06, 0);
    lamp.add(pt);
  }

  return lamp;
}

/**
 * Decorative traditional Pune hanging brass & warm-amber glass lantern (Kandil).
 */
export function createDecorativeHangingLantern(
  amberHex = 0xff9f1c,
  withWarmLight = false,
  scale = 1
): THREE.Group {
  const lantern = new THREE.Group();

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.84,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.45,
    metalness: 0.72,
  });

  // Suspension chain stem hanging downward from local y = 0
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), darkMetal);
  stem.position.y = -0.11;

  const topDome = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.11, 6), brassMat);
  topDome.position.y = -0.25;

  const glassCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.085, 0.22, 6),
    new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: amberHex,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    })
  );
  glassCore.position.y = -0.4;

  const bottomCup = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.09, 6), brassMat);
  bottomCup.rotation.x = Math.PI;
  bottomCup.position.y = -0.54;

  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshBasicMaterial({
      color: amberHex,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
  );
  aura.position.y = -0.4;

  lantern.add(stem, topDome, glassCore, bottomCup, aura);

  if (withWarmLight) {
    const pt = new THREE.PointLight(amberHex, 1.85, 7.2, 1.8);
    pt.position.set(0, -0.42, 0);
    lantern.add(pt);
  }

  lantern.scale.setScalar(scale);
  return lantern;
}

/**
 * Curved wrought-iron shepherd's-hook walkway post suspending a glowing Pune brass lantern.
 */
export function createWalkwayLanternPost(withWarmLight = false): THREE.Group {
  const post = new THREE.Group();

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.72,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x525c68,
    roughness: 0.82,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 8), stoneMat);
  base.position.y = 0.11;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 2.05, 8), ironMat);
  pole.position.y = 1.14;
  pole.castShadow = true;

  const hookArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), ironMat);
  hookArm.position.set(0.18, 2.15, 0);
  hookArm.rotation.z = 0.12;

  const hangingLantern = createDecorativeHangingLantern(0xff9f1c, withWarmLight, 0.85);
  hangingLantern.position.set(0.36, 2.16, 0);

  post.add(base, pole, hookArm, hangingLantern);
  return post;
}

/**
 * Festive Pune walkway arch suspending 5 glowing hanging lanterns across a curved catenary cable.
 */
export function createHangingLanternGarland(
  textures: ProceduralTextureSet,
  spanWidth = 4.6,
  withWarmLight = false
): THREE.Group {
  const garland = new THREE.Group();

  const postMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.7,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    map: textures.deccanBasalt,
    roughness: 0.82,
  });

  [-spanWidth / 2, spanWidth / 2].forEach((px) => {
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), baseMat);
    footing.position.set(px, 0.17, 0);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.052, 2.55, 8), postMat);
    pole.position.set(px, 1.45, 0);
    pole.castShadow = true;
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.8 })
    );
    cap.position.set(px, 2.74, 0);
    garland.add(footing, pole, cap);
  });

  // Curved catenary wire + 5 warm amber hanging lanterns
  const segments = 12;
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  for (let i = 0; i < segments; i++) {
    const u0 = i / segments;
    const u1 = (i + 1) / segments;
    const x0 = (u0 - 0.5) * spanWidth;
    const x1 = (u1 - 0.5) * spanWidth;
    const y0 = 2.66 - Math.sin(u0 * Math.PI) * 0.34;
    const y1 = 2.66 - Math.sin(u1 * Math.PI) * 0.34;
    const len = Math.hypot(x1 - x0, y1 - y0);
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 6), cableMat);
    seg.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
    seg.rotation.z = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2;
    garland.add(seg);
  }

  const hues = [0xff9500, 0xffb703, 0xfb8500, 0xffb703, 0xff9500];
  for (let j = 0; j < 5; j++) {
    const u = (j + 1) / 6;
    const lx = (u - 0.5) * spanWidth;
    const ly = 2.66 - Math.sin(u * Math.PI) * 0.34;
    const lantern = createDecorativeHangingLantern(
      hues[j],
      withWarmLight && j === 2,
      0.78
    );
    lantern.position.set(lx, ly, 0);
    garland.add(lantern);
  }

  return garland;
}

/**
 * Lush cascading pink/magenta Bougainvillea pergola arch over courtyard walkways with central hanging lantern.
 */
export function createBougainvilleaTrellis(
  textures: ProceduralTextureSet,
  width = 2.6
): THREE.Group {
  const arch = new THREE.Group();

  const teakMat = new THREE.MeshStandardMaterial({ map: textures.teakWood, roughness: 0.6 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.65 });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.65 });

  [-width / 2, width / 2].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.05, 0.14), teakMat);
    post.position.set(px, 1.025, 0);
    post.castShadow = true;
    arch.add(post);
  });

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.45, 0.14, 0.55), teakMat);
  topBeam.position.set(0, 2.08, 0);
  topBeam.castShadow = true;
  arch.add(topBeam);

  const centerLantern = createDecorativeHangingLantern(0xff9f1c, false, 0.72);
  centerLantern.position.set(0, 2.02, 0);
  arch.add(centerLantern);

  // Draping green vines + vivid pink bougainvillea floral clouds
  for (let i = 0; i < 6; i++) {
    const x = -width * 0.44 + (i / 5) * (width * 0.88);
    const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), leafMat);
    leaf.position.set(x, 2.18, (i % 2 === 0 ? 1 : -1) * 0.08);
    leaf.castShadow = true;
    const flower = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.2, 1),
      i % 2 === 0 ? pinkMat : coralMat
    );
    flower.position.set(x + 0.06, 2.26, (i % 2 === 0 ? -1 : 1) * 0.12);
    arch.add(leaf, flower);
  }

  return arch;
}

/**
 * Modern Indian luxury society monolith signboard pylon beside entrance.
 */
export function createSocietySignTotem(textures: ProceduralTextureSet): THREE.Group {
  const totem = new THREE.Group();

  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.deccanBasalt,
    roughness: 0.8,
  });
  const travMat = new THREE.MeshStandardMaterial({
    map: textures.travertine,
    roughness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.85,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.22, 0.68), basaltMat);
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;

  const monolith = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.55, 0.34), travMat);
  monolith.position.y = 0.98;
  monolith.castShadow = true;

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.72, 0.42), basaltMat);
  fin.position.set(-0.52, 1.05, 0);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.42, 0.04), brassMat);
  plaque.position.set(0.1, 1.15, 0.18);

  totem.add(plinth, monolith, fin, plaque);
  return totem;
}

/**
 * Cast-iron & slatted teakwood Pune society park bench.
 */
export function createParkBench(textures: ProceduralTextureSet): THREE.Group {
  const bench = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ map: textures.teakWood, roughness: 0.62 });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.7,
  });

  [-0.55, 0.55].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.46), ironMat);
    leg.position.set(lx, 0.21, 0);
    leg.castShadow = true;
    bench.add(leg);
  });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.07, 0.46), woodMat);
  seat.position.set(0, 0.42, 0);
  seat.castShadow = true;

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.32, 0.06), woodMat);
  back.position.set(0, 0.64, -0.2);
  back.rotation.x = -0.15;
  back.castShadow = true;

  bench.add(seat, back);
  return bench;
}

/**
 * Detailed Bajaj RE-style Pune black-and-yellow auto-rickshaw.
 * Pivot at ground center (y = 0).
 */
export function createPuneAutoRickshaw(): THREE.Group {
  const auto = new THREE.Group();

  const yellowPaint = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    roughness: 0.28,
    metalness: 0.35,
    clearcoat: 0.85,
  });
  const blackHoodMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.82,
    metalness: 0.06,
  });
  const trimBlackMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
    metalness: 0.2,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.62,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85,
  });
  const indicatorMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });

  // Lower yellow chassis & sculpted rear passenger body
  const rearTub = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.34, 0.82), yellowPaint);
  rearTub.position.set(0, 0.27, -0.15);
  rearTub.castShadow = true;
  auto.add(rearTub);

  // Classic Pune black-and-yellow mid belt stripe
  const beltStripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.84), trimBlackMat);
  beltStripe.position.set(0, 0.43, -0.15);
  auto.add(beltStripe);

  // Sculpted angled front Bajaj nose cowl + yellow front wheel mudguard
  const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.34), yellowPaint);
  frontCowl.position.set(0, 0.3, 0.38);
  frontCowl.rotation.x = 0.12;
  frontCowl.castShadow = true;
  auto.add(frontCowl);

  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10, 1, false, 0, Math.PI),
    yellowPaint
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, 0.14, 0.44);
  auto.add(frontFender);

  // Driver & passenger cushioned benches + fare meter box
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.24), seatMat);
  driverSeat.position.set(0, 0.34, 0.16);
  const meterBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.07), trimBlackMat);
  meterBox.position.set(0.16, 0.48, 0.34);
  auto.add(driverSeat, meterBox);

  // Iconic curved black rexine canopy hood with structural side frame
  const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.36, 0.94), blackHoodMat);
  canopyTop.position.set(0, 0.65, -0.1);
  canopyTop.castShadow = true;
  auto.add(canopyTop);

  const canopyCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.92, 10, 1, false, -Math.PI / 2, Math.PI),
    blackHoodMat
  );
  canopyCrown.rotation.x = Math.PI / 2;
  canopyCrown.scale.set(1.02, 0.22, 1.0);
  canopyCrown.position.set(0, 0.82, -0.1);
  auto.add(canopyCrown);

  // Framed front windshield + wiper + chrome side mirrors
  const windFrame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.035), trimBlackMat);
  windFrame.position.set(0, 0.62, 0.41);
  windFrame.rotation.x = -0.22;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.23, 0.042), glassMat);
  windshield.position.copy(windFrame.position);
  windshield.rotation.x = -0.22;
  auto.add(windFrame, windshield);

  [-0.29, 0.29].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.025), chromeMat);
    mirror.position.set(mx, 0.66, 0.39);
    auto.add(mirror);
  });

  // Round chrome-bezel Bajaj headlamp + amber turn indicators
  const headBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.05, 12),
    chromeMat
  );
  headBezel.rotation.x = Math.PI / 2;
  headBezel.position.set(0, 0.36, 0.56);
  const headlamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.055, 12),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 0.6,
      roughness: 0.16,
    })
  );
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, 0.36, 0.565);
  auto.add(headBezel, headlamp);

  [-0.2, 0.2].forEach((ix) => {
    const ind = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.04), indicatorMat);
    ind.position.set(ix, 0.38, 0.54);
    auto.add(ind);
  });

  // Rear yellow MH-12 number plate + tail lamps + chrome bumper
  const numPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.075, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 })
  );
  numPlate.position.set(0, 0.24, -0.57);
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.4,
  });
  [-0.24, 0.24].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.03), tailMat);
    tl.position.set(tx, 0.26, -0.57);
    auto.add(tl);
  });
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.045, 0.05), chromeMat);
  bumper.position.set(0, 0.15, -0.58);
  auto.add(numPlate, bumper);

  // 3 wheels (1 front steerable, 2 rear)
  const wheelGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.085, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.095, 8);
  hubGeo.rotateZ(Math.PI / 2);

  const wheelCoords: Array<[number, number, number]> = [
    [0, 0.115, 0.44],
    [-0.34, 0.115, -0.34],
    [0.34, 0.115, -0.34],
  ];
  wheelCoords.forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    hub.position.set(wx, wy, wz);
    auto.add(tire, hub);
  });

  return auto;
}

/**
 * Classic Indian commuter scooter (Chetak / Activa silhouette with curved front shield,
 * teardrop side pods, twin seat, chrome grab rail & round mirrors).
 */
export function createIndianScooter(bodyColorHex = 0xe11d48): THREE.Group {
  const scooter = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: bodyColorHex,
    roughness: 0.26,
    metalness: 0.45,
    clearcoat: 0.88,
  });
  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x3b281c,
    roughness: 0.84,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.9,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.26,
    metalness: 0.85,
  });

  // Floorboard deck & rubber step mat
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.56), seatMat);
  deck.position.set(0, 0.16, 0);

  // Curved rear chassis + classic side engine cowl pods
  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.46), bodyMat);
  rearBody.position.set(0, 0.29, -0.18);
  rearBody.castShadow = true;

  [-0.14, 0.14].forEach((sx) => {
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bodyMat);
    pod.scale.set(0.55, 0.85, 1.55);
    pod.position.set(sx, 0.28, -0.2);
    scooter.add(pod);
  });

  // Cushioned two-up saddle + chrome pillion grab rail
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 0.44), seatMat);
  seat.position.set(0, 0.42, -0.15);
  const grabRail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.08), metalMat);
  grabRail.position.set(0, 0.44, -0.39);
  scooter.add(deck, rearBody, seat, grabRail);

  // Classic curved front leg shield & chrome mudguard bead
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.36, 0.11), bodyMat);
  apron.position.set(0, 0.34, 0.25);
  apron.rotation.x = -0.18;
  apron.castShadow = true;

  const frontFender = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10, 1, false, 0, Math.PI),
    bodyMat
  );
  frontFender.rotation.z = Math.PI / 2;
  frontFender.position.set(0, 0.15, 0.28);

  // Handlebar nacelle + glowing round headlamp + twin chrome mirrors
  const headCowl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.13), bodyMat);
  headCowl.position.set(0, 0.56, 0.21);
  const headlamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.04, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.55,
    })
  );
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, 0.56, 0.28);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), metalMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.56, 0.19);
  [-0.18, 0.18].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.015, 8), metalMat);
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(mx, 0.65, 0.2);
    scooter.add(mirror);
  });

  // Exhaust muffler on right side
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.3, 8), metalMat);
  muffler.rotation.x = Math.PI / 2;
  muffler.position.set(0.13, 0.14, -0.22);

  scooter.add(apron, frontFender, headCowl, headlamp, handlebar, muffler);

  // Front & rear 10-inch wheels with metallic hubs
  const wheelGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.072, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.08, 8);
  rimGeo.rotateZ(Math.PI / 2);
  [0.27, -0.27].forEach((wz) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(0, 0.11, wz);
    w.castShadow = true;
    const r = new THREE.Mesh(rimGeo, metalMat);
    r.position.set(0, 0.11, wz);
    scooter.add(w, r);
  });

  return scooter;
}

/**
 * Traditional Pune stone-paved sidewalk with Shahabad/basalt flagstones,
 * alternating white-and-basalt kerbstones, and pedestrian safety bollards.
 */
export function createStonePavedSidewalk(
  textures: ProceduralTextureSet,
  length: number,
  width = 1.6,
  withBollards = true
): THREE.Group {
  const sidewalk = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneSidewalk,
    roughness: 0.86,
    metalness: 0.03,
  });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(length, 0.11, width), stoneMat);
  slab.position.y = 0.055;
  slab.receiveShadow = true;
  sidewalk.add(slab);

  // Alternating classic Pune dark-basalt and crisp-white painted kerb stones along outer road edge
  const whiteKerb = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 });
  const darkKerb = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 });
  const kerbCount = Math.max(4, Math.floor(length / 0.95));
  const segLen = length / kerbCount;
  for (let i = 0; i < kerbCount; i++) {
    const kerb = new THREE.Mesh(
      new THREE.BoxGeometry(segLen - 0.03, 0.13, 0.16),
      i % 2 === 0 ? whiteKerb : darkKerb
    );
    kerb.position.set(-length / 2 + segLen / 2 + i * segLen, 0.065, width / 2 + 0.06);
    kerb.receiveShadow = true;
    sidewalk.add(kerb);
  }

  // Cast-iron Pune pedestrian footpath bollards spaced along sidewalk edge
  if (withBollards) {
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.4,
    });
    const step = 4.4;
    for (let x = -length / 2 + 2.2; x <= length / 2 - 2.2; x += step) {
      // Leave central entrance driveway clear
      if (Math.abs(x) < 3.2) continue;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 0.56, 8), postMat);
      post.position.set(x, 0.34, width / 2 - 0.12);
      post.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.07, 8), bandMat);
      band.position.set(x, 0.52, width / 2 - 0.12);
      sidewalk.add(post, band);
    }
  }

  return sidewalk;
}

/**
 * Festive Indian marigold & mango-leaf toran for apartment lobby entrances and society gates.
 */
export function createMarigoldToran(
  textures: ProceduralTextureSet,
  width = 1.55
): THREE.Group {
  const toran = new THREE.Group();

  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.14, 0.035),
    new THREE.MeshStandardMaterial({
      map: textures.marigoldGarland,
      roughness: 0.65,
      metalness: 0.02,
    })
  );
  toran.add(banner);

  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.68 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.68 });
  const count = 7;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const x = (u - 0.5) * (width * 0.88);
    const dip = Math.sin(u * Math.PI) * 0.05;
    const bloom = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 8, 6),
      i % 2 === 0 ? saffronMat : yellowMat
    );
    bloom.position.set(x, -0.075 - dip, 0.015);
    toran.add(bloom);
  }

  return toran;
}

/**
 * Traditional terracotta planter pot with bright marigold or bougainvillea flowers.
 */
export function createTerracottaPot(
  textures: ProceduralTextureSet,
  bloomColorHex = 0xf97316,
  scale = 1
): THREE.Group {
  const potGroup = new THREE.Group();

  const clayMat = new THREE.MeshStandardMaterial({
    map: textures.terracotta,
    roughness: 0.82,
    metalness: 0.02,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.095, 0.22, 10), clayMat);
  body.position.y = 0.11;
  body.castShadow = true;

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.145, 0.04, 10), clayMat);
  rim.position.y = 0.21;

  const shrub = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.14, 1),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.84 })
  );
  shrub.position.y = 0.29;
  shrub.castShadow = true;

  const bloomMat = new THREE.MeshStandardMaterial({ color: bloomColorHex, roughness: 0.68 });
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), bloomMat);
  b1.position.set(0.05, 0.37, 0.04);
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 7, 6), bloomMat);
  b2.position.set(-0.06, 0.35, -0.03);

  potGroup.add(body, rim, shrub, b1, b2);
  potGroup.scale.setScalar(scale);
  return potGroup;
}

/**
 * Traditional Pune society courtyard Tulsi Vrindavan planter pedestal.
 */
export function createTulsiVrindavan(textures: ProceduralTextureSet): THREE.Group {
  const group = new THREE.Group();

  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: textures.travertine,
    roughness: 0.78,
  });
  const terraMat = new THREE.MeshStandardMaterial({
    map: textures.terracotta,
    roughness: 0.78,
  });

  const baseStep = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.86), sandstoneMat);
  baseStep.position.y = 0.06;
  baseStep.castShadow = true;
  baseStep.receiveShadow = true;

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.56), terraMat);
  pedestal.position.y = 0.39;
  pedestal.castShadow = true;

  const crownMolding = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.66), sandstoneMat);
  crownMolding.position.y = 0.7;

  const diyaGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf97316,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    })
  );
  diyaGlow.position.set(0, 0.44, 0.29);

  const tulsiBush = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.24, 1),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.82 })
  );
  tulsiBush.position.y = 0.88;
  tulsiBush.castShadow = true;

  group.add(baseStep, pedestal, crownMolding, diyaGlow, tulsiBush);
  return group;
}

/**
 * Landscaped Pune society courtyard gazebo with Mangalore clay roof, basalt columns & benches.
 */
export function createCourtyardGazebo(textures: ProceduralTextureSet): THREE.Group {
  const gazebo = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.deccanBasalt,
    roughness: 0.82,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.teakWood,
    roughness: 0.58,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.mangaloreTile,
    roughness: 0.72,
  });

  const floorPlinth = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 3.1), stoneMat);
  floorPlinth.position.y = 0.08;
  floorPlinth.receiveShadow = true;
  floorPlinth.castShadow = true;
  gazebo.add(floorPlinth);

  const pillarOffsets: Array<[number, number]> = [
    [-1.25, -1.25],
    [1.25, -1.25],
    [-1.25, 1.25],
    [1.25, 1.25],
  ];
  pillarOffsets.forEach(([px, pz]) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.28), stoneMat);
    base.position.set(px, 0.37, pz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.18), woodMat);
    post.position.set(px, 1.35, pz);
    post.castShadow = true;
    gazebo.add(base, post);
  });

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.45, 0.95, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 2.55;
  roof.castShadow = true;
  gazebo.add(roof);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.78 })
  );
  finial.position.y = 3.06;
  gazebo.add(finial);

  [-0.78, 0.78].forEach((bz) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.42), woodMat);
    bench.position.set(0, 0.46, bz);
    bench.castShadow = true;
    gazebo.add(bench);
  });

  return gazebo;
}

/**
 * Grand Deccan basalt & travertine Pune society entrance gate with wrought-iron gate wings,
 * Mangalore-tiled security cabin, and boom barrier.
 */
export function createSocietyEntranceGate(
  textures: ProceduralTextureSet,
  gateOpeningWidth = 6.2
): THREE.Group {
  const gate = new THREE.Group();

  const basaltMat = new THREE.MeshStandardMaterial({
    map: textures.deccanBasalt,
    roughness: 0.8,
  });
  const travMat = new THREE.MeshStandardMaterial({
    map: textures.travertine,
    roughness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.32,
    metalness: 0.82,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.72,
  });

  const halfGap = gateOpeningWidth / 2;
  [-halfGap, halfGap].forEach((px, sideIdx) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.3, 0.76), basaltMat);
    pillar.position.set(px, 1.15, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), travMat);
    cap.position.set(px, 2.38, 0);

    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfde047,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      })
    );
    lamp.position.set(px, 2.58, 0);

    // Wrought-iron gate wing swung open inside driveway
    const wing = new THREE.Group();
    wing.position.set(px + (sideIdx === 0 ? 0.42 : -0.42), 0, -0.15);
    wing.rotation.y = sideIdx === 0 ? -1.42 : 1.42;

    const railBottom = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.06), ironMat);
    railBottom.position.set(sideIdx === 0 ? 0.88 : -0.88, 0.28, 0);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.06), ironMat);
    railTop.position.set(sideIdx === 0 ? 0.88 : -0.88, 1.38, 0);
    wing.add(railBottom, railTop);

    for (let b = 0; b < 6; b++) {
      const barX = (sideIdx === 0 ? 1 : -1) * (0.2 + b * 0.28);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.25, 6), ironMat);
      bar.position.set(barX, 0.82, 0);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 6), brassMat);
      tip.position.set(barX, 1.48, 0);
      wing.add(bar, tip);
    }

    gate.add(pillar, cap, lamp, wing);
  });

  const archBeam = new THREE.Mesh(
    new THREE.BoxGeometry(gateOpeningWidth + 0.9, 0.34, 0.58),
    travMat
  );
  archBeam.position.set(0, 2.6, 0);
  archBeam.castShadow = true;
  gate.add(archBeam);

  const brassPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.18, 0.04),
    brassMat
  );
  brassPlaque.position.set(0, 2.6, 0.31);
  gate.add(brassPlaque);

  const toran = createMarigoldToran(textures, gateOpeningWidth * 0.72);
  toran.position.set(0, 2.36, 0.26);
  gate.add(toran);

  // Striped boom barrier arm at entrance
  const boomPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.78, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
  );
  boomPost.position.set(-halfGap + 0.65, 0.39, 0.45);
  gate.add(boomPost);

  const boomArm = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.06, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
  );
  boomArm.position.set(-halfGap + 1.85, 0.72, 0.45);
  boomArm.rotation.z = 0.08;
  gate.add(boomArm);

  // Security watchman cabin with Mangalore-tiled pitched roof
  const cabinGroup = new THREE.Group();
  cabinGroup.position.set(-halfGap - 1.55, 0, -0.55);

  const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.45, 1.55), travMat);
  cabinBody.position.y = 0.725;
  cabinBody.castShadow = true;
  cabinBody.receiveShadow = true;

  const cabinWindow = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.52, 1.6),
    new THREE.MeshPhysicalMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 0.32,
      roughness: 0.12,
      clearcoat: 1.0,
    })
  );
  cabinWindow.position.y = 0.92;

  const cabinRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.42, 0.58, 4),
    new THREE.MeshStandardMaterial({ map: textures.mangaloreTile, roughness: 0.72 })
  );
  cabinRoof.rotation.y = Math.PI / 4;
  cabinRoof.position.y = 1.72;
  cabinRoof.castShadow = true;

  cabinGroup.add(cabinBody, cabinWindow, cabinRoof);
  gate.add(cabinGroup);

  return gate;
}

/**
 * Warm amber pathway garden bollard light.
 */
export function createGardenBollard(): THREE.Group {
  const b = new THREE.Group();
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.48, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 })
  );
  post.position.y = 0.24;
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.054, 0.054, 0.11, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xff9500,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );
  lantern.position.y = 0.51;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.032, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 })
  );
  cap.position.y = 0.58;
  b.add(post, lantern, cap);
  return b;
}
