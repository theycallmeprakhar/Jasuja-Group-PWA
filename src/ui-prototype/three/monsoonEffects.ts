import * as THREE from 'three';

export interface PuneMonsoonOptions {
  roofY: number;
  sidewalkZ: number;
  campusWidth: number;
  campusDepth: number;
  simplified?: boolean;
  prefersReducedMotion?: boolean;
}

export interface PuneMonsoonController {
  group: THREE.Group;
  setActive: (active: boolean) => void;
  update: (dt: number, elapsedSec: number) => void;
}

/**
 * Dynamic 'Pune Monsoon' 3D weather layer:
 * 1. Gentle diagonal rainfall streaks (zero per-frame heap allocation)
 * 2. Soft drifting monsoon cloud mist layers hugging the rooftop skyline
 * 3. Custom GLSL glistening rainwater puddle shader with splash ripples & amber lamp reflections
 */
export function createPuneMonsoonEffects(
  options: PuneMonsoonOptions
): PuneMonsoonController {
  const {
    roofY,
    sidewalkZ,
    campusWidth,
    campusDepth,
    simplified = false,
    prefersReducedMotion = false,
  } = options;

  const group = new THREE.Group();
  group.name = 'pune-monsoon-weather';

  // ---------------------------------------------------------------------------
  // 1. Gentle Diagonal Monsoon Rainfall (LineSegments with pre-allocated buffer)
  // ---------------------------------------------------------------------------
  const dropCount = simplified ? 320 : 820;
  const maxRainY = roofY + 5.8;
  const minRainY = 0.08;
  const spanX = 28;
  const spanZ = 24;

  const positions = new Float32Array(dropCount * 6);
  const speeds = new Float32Array(dropCount);
  const streakLen = 0.38;
  const windX = -0.14;
  const windZ = 0.09;

  for (let i = 0; i < dropCount; i++) {
    // Deterministic spread for crisp first frame
    const rx = (((i * 73) % 1000) / 1000 - 0.5) * spanX;
    const ry = minRainY + (((i * 197) % 1000) / 1000) * (maxRainY - minRainY);
    const rz = (((i * 313) % 1000) / 1000 - 0.45) * spanZ;
    speeds[i] = 9.5 + (i % 5) * 1.15;

    const base = i * 6;
    positions[base] = rx;
    positions[base + 1] = ry;
    positions[base + 2] = rz;
    positions[base + 3] = rx + windX * streakLen;
    positions[base + 4] = ry + streakLen;
    positions[base + 5] = rz + windZ * streakLen;
  }

  const rainGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  rainGeo.setAttribute('position', posAttr);

  const rainMat = new THREE.LineBasicMaterial({
    color: 0xdcebf7,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  // ---------------------------------------------------------------------------
  // 2. Soft Cloud Fogging Around Building Roofs (Drifting FBM Mist Shaders)
  // ---------------------------------------------------------------------------
  const cloudUniformsList: Array<{ uTime: { value: number } }> = [];

  const createRoofMistLayer = (
    w: number,
    d: number,
    y: number,
    opacity: number,
    phaseOffset: number
  ) => {
    const uniforms = {
      uTime: { value: 0 },
      uOpacity: { value: opacity },
      uOffset: { value: phaseOffset },
      uMistColor: { value: new THREE.Color(0xf4f8fb) },
    };
    cloudUniformsList.push(uniforms);

    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uOffset;
        uniform vec3 uMistColor;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            v += amp * noise(p);
            p *= 2.05;
            amp *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 centered = (vUv - 0.5) * 2.0;
          float radialDist = length(centered);
          float edgeMask = 1.0 - smoothstep(0.32, 0.96, radialDist);

          // Soft cloud drift around building roof parapet & skyline
          vec2 driftUv = vUv * vec2(3.2, 2.8) + vec2(uTime * 0.032 + uOffset, -uTime * 0.015);
          float n = fbm(driftUv);
          float wisps = smoothstep(0.34, 0.78, n);
          float alpha = edgeMask * wisps * uOpacity;
          if (alpha < 0.005) discard;
          gl_FragColor = vec4(uMistColor, alpha);
        }
      `,
    });

    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = y;
    plane.renderOrder = 2;
    return plane;
  };

  group.add(createRoofMistLayer(17, 13, roofY + 0.05, 0.44, 0.0));
  group.add(createRoofMistLayer(22, 16, roofY + 0.72, 0.34, 4.2));
  if (!simplified) {
    group.add(createRoofMistLayer(28, 20, roofY + 1.45, 0.24, 9.7));
  }

  // ---------------------------------------------------------------------------
  // 3. Glistening Puddle Shaders on Stone-Paved Sidewalks & Courtyard Apron
  // ---------------------------------------------------------------------------
  const puddleTimeUniform = { value: 0 };

  const createPuddleRibbon = (
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
    densityScale: number
  ) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: puddleTimeUniform,
        uSkyReflect: { value: new THREE.Color(0xdbe9f4) },
        uAmberGlint: { value: new THREE.Color(0xffb703) },
        uWetStone: { value: new THREE.Color(0x3b444f) },
        uScale: { value: new THREE.Vector2(w * densityScale, d * densityScale) },
      },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSkyReflect;
        uniform vec3 uAmberGlint;
        uniform vec3 uWetStone;
        uniform vec2 uScale;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float rippleField(vec2 p, float t) {
          vec2 cell = floor(p);
          vec2 local = fract(p) - 0.5;
          float h = hash(cell);
          float phase = fract(t * 0.85 + h * 6.28);
          vec2 centerOffset = (vec2(hash(cell + 1.3), hash(cell + 4.7)) - 0.5) * 0.45;
          float dist = length(local - centerOffset);
          float radius = phase * 0.48;
          float ring = exp(-abs(dist - radius) * 28.0) * sin((dist - radius) * 48.0);
          return ring * (1.0 - phase);
        }

        void main() {
          vec2 pCoord = vUv * uScale;
          float baseNoise = noise(pCoord) * 0.65 + noise(pCoord * 2.2) * 0.35;

          // Fade cleanly near edges of ribbon
          float edgeFade =
            smoothstep(0.0, 0.08, vUv.x) *
            smoothstep(1.0, 0.92, vUv.x) *
            smoothstep(0.0, 0.12, vUv.y) *
            smoothstep(1.0, 0.88, vUv.y);

          float puddleMask = smoothstep(0.54, 0.68, baseNoise) * edgeFade;
          float dampMask = smoothstep(0.42, 0.58, baseNoise) * edgeFade;

          if (dampMask < 0.01) discard;

          // Raindrop splash ripples inside puddles
          float rip =
            rippleField(pCoord * 2.6, uTime) +
            rippleField(pCoord * 3.4 + 3.1, uTime * 1.12);

          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(viewDir.y, 0.0), 2.4);

          // Reflected cool monsoon sky + warm amber Pune streetlamp/lantern glints
          float glint = clamp(0.45 + rip * 0.9, 0.0, 1.0);
          float lampProximity =
            exp(-abs(vWorldPos.x - 6.0) * 0.28) +
            exp(-abs(vWorldPos.x + 6.0) * 0.28) +
            exp(-abs(vWorldPos.x - 1.65) * 0.35) * 0.7 +
            exp(-abs(vWorldPos.x + 1.65) * 0.35) * 0.7;

          vec3 reflectCol = mix(uWetStone, uSkyReflect, 0.42 + 0.45 * fresnel);
          reflectCol += uAmberGlint * clamp(lampProximity, 0.0, 1.2) * (0.24 + 0.42 * glint);
          reflectCol += vec3(1.0) * max(rip, 0.0) * 0.35 * puddleMask;

          float alpha = mix(dampMask * 0.22, 0.62 + 0.16 * fresnel, puddleMask);
          gl_FragColor = vec4(reflectCol, alpha);
        }
      `,
    });

    const puddleMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    puddleMesh.rotation.x = -Math.PI / 2;
    puddleMesh.position.set(x, y, z);
    puddleMesh.renderOrder = 1;
    return puddleMesh;
  };

  // Glistening puddle shader directly on the stone-paved near sidewalk
  group.add(
    createPuddleRibbon(campusWidth + 14, 1.46, 0, 0.116, sidewalkZ, 0.48)
  );
  // Subtle glistening rainwater puddles on the front compound stone apron & walkway
  group.add(
    createPuddleRibbon(campusWidth * 0.8, 3.1, 0, 0.044, campusDepth / 2 - 1.9, 0.35)
  );

  let active = true;

  return {
    group,
    setActive: (next: boolean) => {
      active = next;
      group.visible = next;
    },
    update: (dt: number, elapsedSec: number) => {
      if (!active) return;

      // Update cloud mist drift & glistening puddle splash ripples
      for (let i = 0; i < cloudUniformsList.length; i++) {
        cloudUniformsList[i].uTime.value = elapsedSec;
      }
      puddleTimeUniform.value = elapsedSec;

      if (prefersReducedMotion) return;

      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < dropCount; i++) {
        const base = i * 6;
        const speed = speeds[i];
        let x = arr[base] + windX * speed * dt;
        let y = arr[base + 1] - speed * dt;
        let z = arr[base + 2] + windZ * speed * dt;

        if (y < minRainY) {
          y = maxRainY - (minRainY - y);
          x = (((i * 73 + Math.floor(elapsedSec * 17)) % 1000) / 1000 - 0.5) * spanX;
          z = (((i * 313 + Math.floor(elapsedSec * 13)) % 1000) / 1000 - 0.45) * spanZ;
        }

        arr[base] = x;
        arr[base + 1] = y;
        arr[base + 2] = z;
        arr[base + 3] = x + windX * streakLen;
        arr[base + 4] = y + streakLen;
        arr[base + 5] = z + windZ * streakLen;
      }
      posAttr.needsUpdate = true;
    },
  };
}
