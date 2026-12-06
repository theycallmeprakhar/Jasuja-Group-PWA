import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface WebGLCapabilities {
  supported: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  isMobile: boolean;
}

export function detectWebGLCapabilities(): WebGLCapabilities {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  if (typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: true, prefersReducedMotion: false, isMobile };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { supported: false, isSoftwareGl: true, prefersReducedMotion, isMobile };
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl, prefersReducedMotion, isMobile };
  } catch {
    return { supported: false, isSoftwareGl: true, prefersReducedMotion, isMobile };
  }
}

export function createArchitecturalRenderer(
  container: HTMLElement,
  caps: WebGLCapabilities
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    antialias: !caps.isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });

  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  renderer.setSize(width, height);

  const maxDpr = caps.isSoftwareGl ? 1 : caps.isMobile ? 1.25 : 1.75;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !caps.isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0xeef5f8, 1);

  container.appendChild(renderer.domElement);
  return renderer;
}

export function setupStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): () => void {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmremGenerator.dispose();

  return () => {
    envTarget.dispose();
  };
}

export type SkyAtmosphere = 'daylight' | 'golden_evening' | 'pune_monsoon';

function getAtmosphereConfig(atmosphere: SkyAtmosphere) {
  if (atmosphere === 'golden_evening') {
    return {
      topColor: 0x7eaed6,
      midColor: 0xe7dfd9,
      horizonColor: 0xfbe8d3,
      sunDir: new THREE.Vector3(28, 17, 20).normalize(),
      fogColor: 0xf6efe8,
      fogDensity: 0.0056,
      hemiSky: 0xf5e8dc,
      hemiGround: 0xc8b5a0,
      hemiIntensity: 0.78,
      sunColor: 0xffdfb8,
      sunIntensity: 1.65,
      sunPos: [28, 19, 20] as [number, number, number],
      rimColor: 0xc7d2fe,
      rimIntensity: 0.58,
    };
  }
  if (atmosphere === 'pune_monsoon') {
    return {
      topColor: 0x89a8c4,
      midColor: 0xcbd8e4,
      horizonColor: 0xeef3f6,
      sunDir: new THREE.Vector3(22, 26, 18).normalize(),
      fogColor: 0xeaf0f4,
      fogDensity: 0.0086,
      hemiSky: 0xe4ecf2,
      hemiGround: 0xb9c5bc,
      hemiIntensity: 0.96,
      sunColor: 0xf7f2e8,
      sunIntensity: 1.15,
      sunPos: [22, 26, 18] as [number, number, number],
      rimColor: 0xcbd5e1,
      rimIntensity: 0.62,
    };
  }
  return {
    topColor: 0x9ecae8,
    midColor: 0xdcebf4,
    horizonColor: 0xf4f8fa,
    sunDir: new THREE.Vector3(24, 34, 22).normalize(),
    fogColor: 0xf2f7f9,
    fogDensity: 0.0056,
    hemiSky: 0xeef6fc,
    hemiGround: 0xd8d3c8,
    hemiIntensity: 0.9,
    sunColor: 0xfff5e4,
    sunIntensity: 1.85,
    sunPos: [24, 34, 22] as [number, number, number],
    rimColor: 0xdbeafe,
    rimIntensity: 0.52,
  };
}

export function createDaylightSkyDome(
  scene: THREE.Scene,
  atmosphere: SkyAtmosphere = 'daylight'
) {
  const cfg = getAtmosphereConfig(atmosphere);
  const skyGeo = new THREE.SphereGeometry(120, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(cfg.topColor) },
      midColor: { value: new THREE.Color(cfg.midColor) },
      horizonColor: { value: new THREE.Color(cfg.horizonColor) },
      sunDir: { value: cfg.sunDir.clone() },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 sky = mix(horizonColor, midColor, smoothstep(0.0, 0.25, h));
        sky = mix(sky, topColor, smoothstep(0.25, 0.85, h));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        sky += vec3(1.0, 0.96, 0.88) * pow(sunAmt, 36.0) * 0.28;
        sky += vec3(1.0, 0.98, 0.92) * pow(sunAmt, 6.0) * 0.08;
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);
  return sky;
}

export function setupDaylightRig(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  atmosphere: SkyAtmosphere = 'daylight'
) {
  const cfg = getAtmosphereConfig(atmosphere);
  const bg = new THREE.Color(cfg.fogColor);
  const fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
  scene.background = bg;
  scene.fog = fog;

  const sky = createDaylightSkyDome(scene, atmosphere);

  const hemi = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity);
  hemi.position.set(0, 50, 0);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(cfg.sunColor, cfg.sunIntensity);
  sun.position.set(cfg.sunPos[0], cfg.sunPos[1], cfg.sunPos[2]);
  if (!isSoftwareGl) {
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 90;
    const d = 26;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
  }
  scene.add(sun);

  const rim = new THREE.DirectionalLight(cfg.rimColor, cfg.rimIntensity);
  rim.position.set(-20, 16, -18);
  scene.add(rim);

  const setAtmosphere = (next: SkyAtmosphere) => {
    const nextCfg = getAtmosphereConfig(next);
    bg.setHex(nextCfg.fogColor);
    fog.color.setHex(nextCfg.fogColor);
    fog.density = nextCfg.fogDensity;

    const skyMat = sky.material as THREE.ShaderMaterial;
    skyMat.uniforms.topColor.value.setHex(nextCfg.topColor);
    skyMat.uniforms.midColor.value.setHex(nextCfg.midColor);
    skyMat.uniforms.horizonColor.value.setHex(nextCfg.horizonColor);
    skyMat.uniforms.sunDir.value.copy(nextCfg.sunDir);

    hemi.color.setHex(nextCfg.hemiSky);
    hemi.groundColor.setHex(nextCfg.hemiGround);
    hemi.intensity = nextCfg.hemiIntensity;

    sun.color.setHex(nextCfg.sunColor);
    sun.intensity = nextCfg.sunIntensity;
    sun.position.set(nextCfg.sunPos[0], nextCfg.sunPos[1], nextCfg.sunPos[2]);

    rim.color.setHex(nextCfg.rimColor);
    rim.intensity = nextCfg.rimIntensity;
  };

  return { hemi, sun, rim, sky, setAtmosphere };
}

export interface ProceduralTextureSet {
  windowFacade: THREE.CanvasTexture;
  windowNightGlow: THREE.CanvasTexture;
  travertine: THREE.CanvasTexture;
  teakWood: THREE.CanvasTexture;
  paverDriveway: THREE.CanvasTexture;
  radialShadow: THREE.CanvasTexture;
  deccanBasalt: THREE.CanvasTexture;
  terracotta: THREE.CanvasTexture;
  marigoldGarland: THREE.CanvasTexture;
  jaaliScreen: THREE.CanvasTexture;
  mangaloreTile: THREE.CanvasTexture;
  cobblePath: THREE.CanvasTexture;
  stoneSidewalk: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextureSet(
  renderer: THREE.WebGLRenderer
): ProceduralTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // 1. Photorealistic Glazed Apartment Window + Interior Room Depth Texture
  const winCanvas = document.createElement('canvas');
  winCanvas.width = 512;
  winCanvas.height = 256;
  const wCtx = winCanvas.getContext('2d')!;

  // Painted exterior plaster surround
  wCtx.fillStyle = '#F5F4F0';
  wCtx.fillRect(0, 0, 512, 256);

  // Subtle top/bottom floor slab shadow reveal
  wCtx.fillStyle = '#D6D3CD';
  wCtx.fillRect(0, 0, 512, 12);
  wCtx.fillRect(0, 244, 512, 12);

  // 3 wide sliding-glass bay openings showing warm interior rooms behind tinted glass
  const bayW = 136;
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 512;
  glowCanvas.height = 256;
  const gCtx = glowCanvas.getContext('2d')!;
  gCtx.fillStyle = '#000000';
  gCtx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 3; i++) {
    const x = 24 + i * 162;
    const y = 26;
    const h = 198;

    // Warm interior room ceiling & wall depth
    const roomGrad = wCtx.createLinearGradient(x, y, x, y + h);
    roomGrad.addColorStop(0, '#D9CFC1');
    roomGrad.addColorStop(0.32, '#EAE3D8');
    roomGrad.addColorStop(1, '#B8AF9F');
    wCtx.fillStyle = roomGrad;
    wCtx.fillRect(x, y, bayW, h);

    // Subtle interior sheer curtain drape on left/right of sliding bay
    wCtx.fillStyle = 'rgba(255, 252, 246, 0.55)';
    wCtx.fillRect(x, y, 22, h);
    wCtx.fillRect(x + bayW - 18, y, 18, h);

    // Interior warm recessed ceiling light strip
    wCtx.fillStyle = 'rgba(255, 232, 185, 0.72)';
    wCtx.fillRect(x + 28, y + 6, bayW - 56, 8);

    // Subtle furniture/artwork silhouette in room
    wCtx.fillStyle = 'rgba(71, 85, 105, 0.24)';
    wCtx.fillRect(x + 34, y + h - 42, 66, 28);

    // Tinted low-E architectural glass reflection overlay
    const glassGrad = wCtx.createLinearGradient(x, y, x + bayW, y + h);
    glassGrad.addColorStop(0, 'rgba(186, 230, 253, 0.36)');
    glassGrad.addColorStop(0.45, 'rgba(224, 242, 254, 0.14)');
    glassGrad.addColorStop(1, 'rgba(15, 23, 42, 0.18)');
    wCtx.fillStyle = glassGrad;
    wCtx.fillRect(x, y, bayW, h);

    // Emissive warm interior window glow
    gCtx.fillStyle = i === 1 ? '#FFEAD0' : '#E8DCC8';
    gCtx.fillRect(x + 8, y + 8, bayW - 16, h - 16);

    // Dark anodized bronze-charcoal aluminum outer frame + 3-track mullions
    wCtx.strokeStyle = '#334155';
    wCtx.lineWidth = 6;
    wCtx.strokeRect(x, y, bayW, h);

    wCtx.lineWidth = 3;
    wCtx.beginPath();
    wCtx.moveTo(x + bayW * 0.34, y);
    wCtx.lineTo(x + bayW * 0.34, y + h);
    wCtx.moveTo(x + bayW * 0.67, y);
    wCtx.lineTo(x + bayW * 0.67, y + h);
    wCtx.stroke();
  }

  const windowFacade = new THREE.CanvasTexture(winCanvas);
  windowFacade.colorSpace = THREE.SRGBColorSpace;
  windowFacade.anisotropy = maxAniso;

  const windowNightGlow = new THREE.CanvasTexture(glowCanvas);
  windowNightGlow.colorSpace = THREE.SRGBColorSpace;

  // 2. Travertine Stone Texture (podium & compound walls)
  const travCanvas = document.createElement('canvas');
  travCanvas.width = 256;
  travCanvas.height = 256;
  const tCtx = travCanvas.getContext('2d')!;
  tCtx.fillStyle = '#E7E0D3';
  tCtx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const tone = row % 2 === 0 ? '#E3DBCC' : '#ECE6DA';
    tCtx.fillStyle = tone;
    tCtx.fillRect(0, y, 256, 31);
    tCtx.fillStyle = 'rgba(120, 113, 108, 0.14)';
    tCtx.fillRect(0, y + 31, 256, 1);
    const offset = (row % 2) * 64;
    for (let col = 0; col < 3; col++) {
      tCtx.fillRect((col * 128 + offset) % 256, y, 1, 32);
    }
    // Fine natural limestone veining
    tCtx.fillStyle = 'rgba(168, 162, 158, 0.18)';
    tCtx.fillRect(10, y + 10, 140, 2);
    tCtx.fillRect(90, y + 20, 120, 1.5);
  }
  const travertine = new THREE.CanvasTexture(travCanvas);
  travertine.colorSpace = THREE.SRGBColorSpace;
  travertine.wrapS = THREE.RepeatWrapping;
  travertine.wrapT = THREE.RepeatWrapping;
  travertine.repeat.set(3, 1.5);
  travertine.anisotropy = maxAniso;

  // 3. Teak Wood Architectural Louver Texture
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wdCtx = woodCanvas.getContext('2d')!;
  wdCtx.fillStyle = '#9A6338';
  wdCtx.fillRect(0, 0, 256, 256);
  for (let s = 0; s < 16; s++) {
    const x = s * 16;
    wdCtx.fillStyle = s % 2 === 0 ? '#A56C40' : '#8B5730';
    wdCtx.fillRect(x, 0, 13, 256);
    wdCtx.fillStyle = '#4A2C16';
    wdCtx.fillRect(x + 13, 0, 3, 256);
  }
  const teakWood = new THREE.CanvasTexture(woodCanvas);
  teakWood.colorSpace = THREE.SRGBColorSpace;
  teakWood.anisotropy = maxAniso;

  // 4. Interlocking Stone Paver Driveway Texture
  const pavCanvas = document.createElement('canvas');
  pavCanvas.width = 256;
  pavCanvas.height = 256;
  const pCtx = pavCanvas.getContext('2d')!;
  pCtx.fillStyle = '#CBD5E1';
  pCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) {
    const y = r * 16;
    const shift = (r % 2) * 16;
    for (let c = -1; c < 9; c++) {
      const shade = (r + c) % 3 === 0 ? '#CBD5E1' : (r + c) % 2 === 0 ? '#D8DFE7' : '#BFC9D6';
      pCtx.fillStyle = shade;
      pCtx.fillRect(c * 32 + shift + 1, y + 1, 30, 14);
    }
  }
  const paverDriveway = new THREE.CanvasTexture(pavCanvas);
  paverDriveway.colorSpace = THREE.SRGBColorSpace;
  paverDriveway.wrapS = THREE.RepeatWrapping;
  paverDriveway.wrapT = THREE.RepeatWrapping;
  paverDriveway.repeat.set(8, 8);
  paverDriveway.anisotropy = maxAniso;

  // 5. Soft Radial Contact Shadow
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const shCtx = shCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(128, 128, 22, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.28)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.1)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 256, 256);
  const radialShadow = new THREE.CanvasTexture(shCanvas);
  radialShadow.colorSpace = THREE.SRGBColorSpace;

  // 6. Deccan Basalt Coursed Stone (Pune compound walls & gate pillars)
  const basCanvas = document.createElement('canvas');
  basCanvas.width = 256;
  basCanvas.height = 256;
  const bCtx = basCanvas.getContext('2d')!;
  bCtx.fillStyle = '#475569';
  bCtx.fillRect(0, 0, 256, 256);
  const basaltTones = ['#525C68', '#47515C', '#5E6875', '#3F4852'];
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const shift = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const tone = basaltTones[(row * 3 + col + 4) % basaltTones.length];
      bCtx.fillStyle = tone;
      bCtx.fillRect(col * 64 + shift + 2, y + 2, 60, 28);
      bCtx.fillStyle = 'rgba(255,255,255,0.06)';
      bCtx.fillRect(col * 64 + shift + 4, y + 4, 54, 4);
      bCtx.fillStyle = 'rgba(15,23,42,0.16)';
      bCtx.fillRect(col * 64 + shift + 8, y + 18, 22, 2);
    }
  }
  const deccanBasalt = new THREE.CanvasTexture(basCanvas);
  deccanBasalt.colorSpace = THREE.SRGBColorSpace;
  deccanBasalt.wrapS = THREE.RepeatWrapping;
  deccanBasalt.wrapT = THREE.RepeatWrapping;
  deccanBasalt.repeat.set(3, 1);
  deccanBasalt.anisotropy = maxAniso;

  // 7. Warm Kiln-Fired Terracotta Clay (pots, Tulsi Vrindavan, accents)
  const terCanvas = document.createElement('canvas');
  terCanvas.width = 128;
  terCanvas.height = 128;
  const tcCtx = terCanvas.getContext('2d')!;
  tcCtx.fillStyle = '#C2593F';
  tcCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 8) {
    tcCtx.fillStyle = i % 16 === 0 ? 'rgba(255, 220, 195, 0.14)' : 'rgba(120, 35, 18, 0.14)';
    tcCtx.fillRect(0, i, 128, 3);
  }
  const terracotta = new THREE.CanvasTexture(terCanvas);
  terracotta.colorSpace = THREE.SRGBColorSpace;
  terracotta.anisotropy = maxAniso;

  // 8. Festive Marigold & Mango-Leaf Toran Strip
  const marCanvas = document.createElement('canvas');
  marCanvas.width = 256;
  marCanvas.height = 64;
  const mCtx = marCanvas.getContext('2d')!;
  mCtx.fillStyle = '#15803D';
  mCtx.fillRect(0, 0, 256, 22);
  mCtx.fillStyle = '#F97316';
  for (let x = 12; x < 256; x += 24) {
    mCtx.fillStyle = (x / 12) % 2 === 1 ? '#F97316' : '#FACC15';
    mCtx.beginPath();
    mCtx.arc(x, 34, 12, 0, Math.PI * 2);
    mCtx.fill();
    mCtx.fillStyle = '#166534';
    mCtx.beginPath();
    mCtx.moveTo(x - 10, 10);
    mCtx.lineTo(x, 30);
    mCtx.lineTo(x + 10, 10);
    mCtx.fill();
  }
  const marigoldGarland = new THREE.CanvasTexture(marCanvas);
  marigoldGarland.colorSpace = THREE.SRGBColorSpace;
  marigoldGarland.anisotropy = maxAniso;

  // 9. Traditional Indian Architectural Jaali Lattice Screen
  const jaaliCanvas = document.createElement('canvas');
  jaaliCanvas.width = 256;
  jaaliCanvas.height = 256;
  const jCtx = jaaliCanvas.getContext('2d')!;
  jCtx.fillStyle = '#D6C7B2';
  jCtx.fillRect(0, 0, 256, 256);
  const cell = 32;
  for (let y = 0; y < 256; y += cell) {
    for (let x = 0; x < 256; x += cell) {
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      jCtx.fillStyle = '#3B2F2A';
      jCtx.beginPath();
      jCtx.moveTo(cx, cy - 10);
      jCtx.lineTo(cx + 10, cy);
      jCtx.lineTo(cx, cy + 10);
      jCtx.lineTo(cx - 10, cy);
      jCtx.closePath();
      jCtx.fill();
      jCtx.strokeStyle = '#EFE6D8';
      jCtx.lineWidth = 2;
      jCtx.stroke();
    }
  }
  const jaaliScreen = new THREE.CanvasTexture(jaaliCanvas);
  jaaliScreen.colorSpace = THREE.SRGBColorSpace;
  jaaliScreen.wrapS = THREE.RepeatWrapping;
  jaaliScreen.wrapT = THREE.RepeatWrapping;
  jaaliScreen.anisotropy = maxAniso;

  // 10. Ribbed Mangalore Clay Roof Tiles (Pune pitched roofs & canopies)
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 256;
  tileCanvas.height = 256;
  const tlCtx = tileCanvas.getContext('2d')!;
  tlCtx.fillStyle = '#A8442A';
  tlCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    tlCtx.fillStyle = row % 2 === 0 ? '#B54B30' : '#9B3D25';
    tlCtx.fillRect(0, y, 256, 30);
    tlCtx.fillStyle = 'rgba(45, 16, 10, 0.25)';
    tlCtx.fillRect(0, y + 29, 256, 3);
    for (let col = 0; col < 16; col++) {
      tlCtx.fillStyle = col % 2 === 0 ? 'rgba(255,215,190,0.12)' : 'rgba(60,20,10,0.16)';
      tlCtx.fillRect(col * 16, y, 7, 30);
    }
  }
  const mangaloreTile = new THREE.CanvasTexture(tileCanvas);
  mangaloreTile.colorSpace = THREE.SRGBColorSpace;
  mangaloreTile.wrapS = THREE.RepeatWrapping;
  mangaloreTile.wrapT = THREE.RepeatWrapping;
  mangaloreTile.repeat.set(2, 2);
  mangaloreTile.anisotropy = maxAniso;

  // 11. Warm Sandstone & Terracotta Brick Garden Walkway Texture
  const cobCanvas = document.createElement('canvas');
  cobCanvas.width = 256;
  cobCanvas.height = 256;
  const cCtx = cobCanvas.getContext('2d')!;
  cCtx.fillStyle = '#D9CFC1';
  cCtx.fillRect(0, 0, 256, 256);
  const brickTones = ['#C98A6B', '#D6B99E', '#B9785C', '#DEC8B2'];
  for (let r = 0; r < 16; r++) {
    const y = r * 16;
    const shift = (r % 2) * 16;
    for (let c = -1; c < 9; c++) {
      cCtx.fillStyle = brickTones[(r * 3 + c + 8) % brickTones.length];
      cCtx.fillRect(c * 32 + shift + 1, y + 1, 30, 14);
    }
  }
  const cobblePath = new THREE.CanvasTexture(cobCanvas);
  cobblePath.colorSpace = THREE.SRGBColorSpace;
  cobblePath.wrapS = THREE.RepeatWrapping;
  cobblePath.wrapT = THREE.RepeatWrapping;
  cobblePath.repeat.set(6, 2);
  cobblePath.anisotropy = maxAniso;

  // 12. Traditional Pune Stone-Paved Sidewalk (Shahabad & Basalt Flagstones)
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const swCtx = swCanvas.getContext('2d')!;
  swCtx.fillStyle = '#949B9E';
  swCtx.fillRect(0, 0, 256, 256);
  const flagTones = ['#C9C2B6', '#BDB6AA', '#D2CCC1', '#B2ABA0', '#C4BDB2'];
  for (let row = 0; row < 4; row++) {
    const y = row * 64;
    const shift = (row % 2) * 42;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + shift;
      swCtx.fillStyle = flagTones[(row * 5 + col + 8) % flagTones.length];
      swCtx.fillRect(x + 2, y + 2, 60, 60);
      swCtx.fillStyle = 'rgba(255,255,255,0.14)';
      swCtx.fillRect(x + 4, y + 4, 56, 5);
      swCtx.fillStyle = 'rgba(51,65,85,0.18)';
      swCtx.fillRect(x + 6, y + 54, 52, 4);
    }
  }
  const stoneSidewalk = new THREE.CanvasTexture(swCanvas);
  stoneSidewalk.colorSpace = THREE.SRGBColorSpace;
  stoneSidewalk.wrapS = THREE.RepeatWrapping;
  stoneSidewalk.wrapT = THREE.RepeatWrapping;
  stoneSidewalk.repeat.set(16, 1.5);
  stoneSidewalk.anisotropy = maxAniso;

  return {
    windowFacade,
    windowNightGlow,
    travertine,
    teakWood,
    paverDriveway,
    radialShadow,
    deccanBasalt,
    terracotta,
    marigoldGarland,
    jaaliScreen,
    mangaloreTile,
    cobblePath,
    stoneSidewalk,
    dispose: () => {
      windowFacade.dispose();
      windowNightGlow.dispose();
      travertine.dispose();
      teakWood.dispose();
      paverDriveway.dispose();
      radialShadow.dispose();
      deccanBasalt.dispose();
      terracotta.dispose();
      marigoldGarland.dispose();
      jaaliScreen.dispose();
      mangaloreTile.dispose();
      cobblePath.dispose();
      stoneSidewalk.dispose();
    },
  };
}

export function afterDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  registerTimer: (id: number) => void
) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (!gl || typeof gl.fenceSync !== 'function') {
    registerTimer(window.setTimeout(cb, 80));
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      registerTimer(window.setTimeout(poll, 5));
    } else {
      if (sync) gl.deleteSync(sync);
      registerTimer(window.setTimeout(cb, 80));
    }
  };
  registerTimer(window.setTimeout(poll, 5));
}

export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        m.dispose();
      });
    } else if (obj instanceof THREE.Light) {
      obj.dispose();
    }
  });
}
