import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  Sun,
} from 'lucide-react';
import type { PhotoRecord } from '../types/scrapbook';

interface MemoryShowcase3DProps {
  photos: PhotoRecord[];
  onSelectPhoto: (photo: PhotoRecord) => void;
}

type LightingPreset = 'studio' | 'sunset' | 'arcade';
type CameraPreset = 'hero' | 'overview' | 'macro';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [0, 3.05, 8.6], target: [0, 1.35, 0] },
  overview: { pos: [6.4, 6.2, 6.8], target: [0, 0.9, 0] },
  macro: { pos: [2.4, 2.35, 4.35], target: [0, 1.65, 0] },
};

const LIGHTING_PRESETS: Record<
  LightingPreset,
  {
    bg: number;
    fog: number;
    keyColor: number;
    keyIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    rimColor: number;
    rimIntensity: number;
    ringGlow: number;
    label: string;
  }
> = {
  studio: {
    bg: 0xf4eee1,
    fog: 0xf4eee1,
    keyColor: 0xfff4de,
    keyIntensity: 2.3,
    hemiSky: 0xdceeff,
    hemiGround: 0x8b6e4e,
    hemiIntensity: 1.05,
    rimColor: 0x62d5cd,
    rimIntensity: 0.9,
    ringGlow: 0x008f8c,
    label: 'Daylight',
  },
  sunset: {
    bg: 0xf7dfc9,
    fog: 0xf7dfc9,
    keyColor: 0xffb36b,
    keyIntensity: 2.6,
    hemiSky: 0xffd2be,
    hemiGround: 0x5c3847,
    hemiIntensity: 0.95,
    rimColor: 0xe84855,
    rimIntensity: 1.25,
    ringGlow: 0xe84855,
    label: 'Sunset',
  },
  arcade: {
    bg: 0x1c1830,
    fog: 0x1c1830,
    keyColor: 0xffe0b2,
    keyIntensity: 1.9,
    hemiSky: 0x6678e8,
    hemiGround: 0x2f1847,
    hemiIntensity: 1.15,
    rimColor: 0x00e5d6,
    rimIntensity: 1.65,
    ringGlow: 0xf4b400,
    label: 'Arcade',
  },
};

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      12,
      size / 2,
      size / 2,
      size / 2
    );
    g.addColorStop(0, 'rgba(20, 16, 30, 0.45)');
    g.addColorStop(0.55, 'rgba(20, 16, 30, 0.16)');
    g.addColorStop(1, 'rgba(20, 16, 30, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createRainbowStripeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bands = ['#E84855', '#F4B400', '#00A896', '#2B59C3', '#6B3FA0'];
    const bandH = canvas.height / bands.length;
    bands.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      ctx.fillRect(0, idx * bandH, canvas.width, bandH + 1);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPolaroidCaptionTexture(
  title: string,
  dateTaken: string,
  category: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#1a1824';
    ctx.font = 'bold 30px sans-serif';
    ctx.textBaseline = 'middle';
    const trimmed = title.length > 24 ? `${title.slice(0, 23)}…` : title;
    ctx.fillText(trimmed, 24, 48);

    ctx.fillStyle = '#524d63';
    ctx.font = '600 20px monospace';
    ctx.fillText(category, 24, 92);

    ctx.fillStyle = '#e84855';
    ctx.textAlign = 'right';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(dateTaken, canvas.width - 24, 92);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFallbackPhotoTexture(title: string, colorHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(410, 90, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1824';
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title.slice(0, 22), canvas.width / 2, canvas.height / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPlatterTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#242033';
    ctx.fillRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    ctx.strokeStyle = 'rgba(244, 180, 0, 0.25)';
    ctx.lineWidth = 2;
    for (let r = 60; r <= 230; r += 34) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0, 178, 169, 0.2)';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
      ctx.lineTo(cx + Math.cos(a) * 235, cy + Math.sin(a) * 235);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildRetroCameraGroup(
  rainbowTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): THREE.Group {
  const cameraGroup = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x262235,
    roughness: 0.62,
    metalness: 0.15,
  });
  const creamShellMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    roughness: 0.45,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b54a,
    roughness: 0.22,
    metalness: 0.92,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e1ec,
    roughness: 0.18,
    metalness: 0.95,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xe84855,
    roughness: 0.35,
    metalness: 0.1,
  });
  const tealMat = new THREE.MeshStandardMaterial({
    color: 0x008f8c,
    roughness: 0.38,
    metalness: 0.15,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x8be2ff,
    roughness: 0.06,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 1,
    ior: 1.52,
    thickness: 0.4,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    map: rainbowTex,
    roughness: 0.42,
    metalness: 0.05,
  });

  // 1. Lower dark body plinth
  const baseBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.52, 1.05),
    bodyMat
  );
  baseBody.position.set(0, 0.26, 0);
  baseBody.castShadow = !isSoftwareGl;
  baseBody.receiveShadow = !isSoftwareGl;
  cameraGroup.add(baseBody);

  // 2. Upper cream instant-camera housing
  const topBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.62, 0.88),
    creamShellMat
  );
  topBody.position.set(0, 0.8, -0.06);
  topBody.castShadow = !isSoftwareGl;
  topBody.receiveShadow = !isSoftwareGl;
  cameraGroup.add(topBody);

  // 3. Rainbow Polaroid front racing stripe
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.56, 0.04),
    stripeMat
  );
  stripe.position.set(0, 0.82, 0.39);
  cameraGroup.add(stripe);

  // 4. Stepped brass lens mount ring
  const lensCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.42, 0.16, 36),
    brassMat
  );
  lensCollar.rotation.x = Math.PI / 2;
  lensCollar.position.set(0, 0.72, 0.44);
  lensCollar.castShadow = !isSoftwareGl;
  cameraGroup.add(lensCollar);

  // 5. Matte black lens barrel
  const lensBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.34, 0.28, 36),
    bodyMat
  );
  lensBarrel.rotation.x = Math.PI / 2;
  lensBarrel.position.set(0, 0.72, 0.56);
  lensBarrel.castShadow = !isSoftwareGl;
  cameraGroup.add(lensBarrel);

  // 6. Chrome inner bezel ring
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.032, 16, 36),
    chromeMat
  );
  bezel.position.set(0, 0.72, 0.69);
  cameraGroup.add(bezel);

  // 7. Optical glass lens dome
  const lensGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.45),
    glassMat
  );
  lensGlass.rotation.x = Math.PI / 2;
  lensGlass.position.set(0, 0.72, 0.56);
  cameraGroup.add(lensGlass);

  // 8. Dark interior iris disc
  const iris = new THREE.Mesh(
    new THREE.CircleGeometry(0.24, 24),
    new THREE.MeshStandardMaterial({ color: 0x0e0f17, roughness: 0.25, metalness: 0.6 })
  );
  iris.position.set(0, 0.72, 0.62);
  cameraGroup.add(iris);

  // 9. Coral shutter button on front-right
  const shutterBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.13, 0.08, 24),
    chromeMat
  );
  shutterBase.rotation.x = Math.PI / 2;
  shutterBase.position.set(-0.5, 0.64, 0.41);
  cameraGroup.add(shutterBase);

  const shutterBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.09, 24),
    coralMat
  );
  shutterBtn.rotation.x = Math.PI / 2;
  shutterBtn.position.set(-0.5, 0.64, 0.46);
  cameraGroup.add(shutterBtn);

  // 10. Top flash bar & teal accent cap
  const flashHouse = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.26, 0.38),
    tealMat
  );
  flashHouse.position.set(-0.24, 1.24, -0.05);
  flashHouse.castShadow = !isSoftwareGl;
  cameraGroup.add(flashHouse);

  const flashDiffuser = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.16, 0.04),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff0c4,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.0,
    })
  );
  flashDiffuser.position.set(-0.24, 1.24, 0.15);
  cameraGroup.add(flashDiffuser);

  // 11. Viewfinder cube on right shoulder
  const viewfinder = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.26, 0.46),
    bodyMat
  );
  viewfinder.position.set(0.46, 1.22, -0.04);
  viewfinder.castShadow = !isSoftwareGl;
  cameraGroup.add(viewfinder);

  const vfLens = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.18, 0.04),
    glassMat
  );
  vfLens.position.set(0.46, 1.22, 0.2);
  cameraGroup.add(vfLens);

  // 12. Printed Polaroid ejection slot + tiny photo card poking out
  const ejectSlot = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x100e17, roughness: 0.85, metalness: 0.1 })
  );
  ejectSlot.position.set(0, 0.24, 0.54);
  cameraGroup.add(ejectSlot);

  const miniPrint = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.025, 0.46),
    creamShellMat
  );
  miniPrint.position.set(0, 0.23, 0.72);
  miniPrint.rotation.x = 0.08;
  cameraGroup.add(miniPrint);

  const miniPhoto = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x008f8c, roughness: 0.4, metalness: 0.0 })
  );
  miniPhoto.rotation.x = -Math.PI / 2 + 0.08;
  miniPhoto.position.set(0, 0.246, 0.7);
  cameraGroup.add(miniPhoto);

  return cameraGroup;
}

export function MemoryShowcase3D({ photos, onSelectPhoto }: MemoryShowcase3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const photosRef = useRef<PhotoRecord[]>(photos);
  const onSelectRef = useRef(onSelectPhoto);

  const [autoSpin, setAutoSpin] = useState(true);
  const [lighting, setLighting] = useState<LightingPreset>('studio');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [controlsOpen, setControlsOpen] = useState(true);
  const [hoveredTitle, setHoveredTitle] = useState<string | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const spinRef = useRef(autoSpin);
  const lightingRef = useRef<LightingPreset>(lighting);
  const targetCamRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.hero.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.hero.target),
  });

  const applyLightingRef = useRef<((preset: LightingPreset) => void) | null>(null);
  const rebuildFramesRef = useRef<((list: PhotoRecord[]) => void) | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelectPhoto;
  }, [onSelectPhoto]);

  useEffect(() => {
    spinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    lightingRef.current = lighting;
    applyLightingRef.current?.(lighting);
  }, [lighting]);

  useEffect(() => {
    photosRef.current = photos;
    rebuildFramesRef.current?.(photos);
  }, [photos]);

  const selectCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    targetCamRef.current.pos.set(...CAMERA_PRESETS[preset].pos);
    targetCamRef.current.target.set(...CAMERA_PRESETS[preset].target);
    targetCamRef.current.active = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(360, container.clientHeight);

    const scene = new THREE.Scene();
    const initLight = LIGHTING_PRESETS[lightingRef.current];
    scene.background = new THREE.Color(initLight.bg);
    scene.fog = new THREE.Fog(initLight.fog, 14, 34);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.hero.pos);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Procedural Studio Environment Map
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm/Cool 3-point studio lighting rig
    const keyLight = new THREE.DirectionalLight(initLight.keyColor, initLight.keyIntensity);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(
      initLight.hemiSky,
      initLight.hemiGround,
      initLight.hemiIntensity
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(initLight.rimColor, initLight.rimIntensity);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 15;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.16;
    controls.update();

    controls.addEventListener('start', () => {
      targetCamRef.current.active = false;
    });

    // Grounded shadow plane
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 11.5),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.01;
    scene.add(shadowPlane);

    // Pedestal Stage Group
    const stageGroup = new THREE.Group();
    const walnutMat = new THREE.MeshStandardMaterial({
      color: 0x3a2a24,
      roughness: 0.72,
      metalness: 0.05,
    });
    const brassRingMat = new THREE.MeshStandardMaterial({
      color: 0xe6b54a,
      roughness: 0.22,
      metalness: 0.92,
    });
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: initLight.ringGlow,
      emissive: initLight.ringGlow,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.25,
    });

    const platterTex = createPlatterTexture();
    platterTex.anisotropy = maxAnisotropy;

    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 4.15, 0.36, 64),
      walnutMat
    );
    baseDisc.position.y = 0.18;
    baseDisc.receiveShadow = !isSoftwareGl;
    baseDisc.castShadow = !isSoftwareGl;
    stageGroup.add(baseDisc);

    const upperDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.55, 3.65, 0.14, 64),
      new THREE.MeshStandardMaterial({
        map: platterTex,
        roughness: 0.42,
        metalness: 0.2,
      })
    );
    upperDeck.position.y = 0.43;
    upperDeck.receiveShadow = !isSoftwareGl;
    stageGroup.add(upperDeck);

    const outerBrass = new THREE.Mesh(
      new THREE.TorusGeometry(3.62, 0.055, 16, 72),
      brassRingMat
    );
    outerBrass.rotation.x = Math.PI / 2;
    outerBrass.position.y = 0.43;
    stageGroup.add(outerBrass);

    const neonHalo = new THREE.Mesh(
      new THREE.TorusGeometry(3.96, 0.04, 12, 72),
      accentGlowMat
    );
    neonHalo.rotation.x = Math.PI / 2;
    neonHalo.position.y = 0.22;
    stageGroup.add(neonHalo);

    // Center camera pedestal riser
    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.38, 0.52, 40),
      new THREE.MeshStandardMaterial({ color: 0xf4b400, roughness: 0.4, metalness: 0.12 })
    );
    riser.position.y = 0.76;
    riser.castShadow = !isSoftwareGl;
    riser.receiveShadow = !isSoftwareGl;
    stageGroup.add(riser);

    const riserTrim = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.045, 14, 48),
      brassRingMat
    );
    riserTrim.rotation.x = Math.PI / 2;
    riserTrim.position.y = 1.02;
    stageGroup.add(riserTrim);

    scene.add(stageGroup);

    // Retro 90s Instant Camera Hero Model (12+ part composite group)
    const rainbowTex = createRainbowStripeTexture();
    const heroCameraGroup = buildRetroCameraGroup(rainbowTex, isSoftwareGl);
    heroCameraGroup.position.set(0, 1.02, 0);
    scene.add(heroCameraGroup);

    // Orbiting Polaroid photo gallery ring
    const carouselGroup = new THREE.Group();
    scene.add(carouselGroup);

    const clickableMeshes: THREE.Object3D[] = [];
    const disposableFrameAssets: {
      geometries: THREE.BufferGeometry[];
      materials: THREE.Material[];
      textures: THREE.Texture[];
    } = { geometries: [], materials: [], textures: [] };

    const frameOrderColors = [0x008f8c, 0xe84855, 0xf4b400, 0x2b59c3, 0x6b3fa0];
    const fallbackColors = ['#d7f3ef', '#ffe3e6', '#fff3c4', '#dde7ff', '#ece2fb'];

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');

    const clearCarousel = () => {
      while (carouselGroup.children.length > 0) {
        carouselGroup.remove(carouselGroup.children[0]);
      }
      clickableMeshes.length = 0;
      disposableFrameAssets.geometries.forEach((g) => g.dispose());
      disposableFrameAssets.materials.forEach((m) => m.dispose());
      disposableFrameAssets.textures.forEach((t) => t.dispose());
      disposableFrameAssets.geometries = [];
      disposableFrameAssets.materials = [];
      disposableFrameAssets.textures = [];
    };

    const rebuildCarousel = (list: PhotoRecord[]) => {
      clearCarousel();
      const showcaseList = list.slice(0, 8);
      if (showcaseList.length === 0) return;

      const count = showcaseList.length;
      const radius = 2.95;

      // Ensure visual fullness even with 2 starter photos: repeat symmetrically if count < 4
      const ringItems =
        count === 1
          ? [showcaseList[0], showcaseList[0], showcaseList[0], showcaseList[0]]
          : count === 2
            ? [showcaseList[0], showcaseList[1], showcaseList[0], showcaseList[1]]
            : count === 3
              ? [...showcaseList, showcaseList[0]]
              : showcaseList;

      const cardGeo = new THREE.BoxGeometry(1.92, 1.98, 0.08);
      const photoGeo = new THREE.PlaneGeometry(1.72, 1.3);
      const captionGeo = new THREE.PlaneGeometry(1.72, 0.43);
      const clipGeo = new THREE.BoxGeometry(0.32, 0.16, 0.12);
      const rodGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.35, 12);
      disposableFrameAssets.geometries.push(cardGeo, photoGeo, captionGeo, clipGeo, rodGeo);

      const frameMat = new THREE.MeshStandardMaterial({
        color: 0xfffdf9,
        roughness: 0.48,
        metalness: 0.04,
      });
      disposableFrameAssets.materials.push(frameMat);

      ringItems.forEach((photo, idx) => {
        const angle = (idx / ringItems.length) * Math.PI * 2;
        const holder = new THREE.Group();
        holder.position.set(
          Math.cos(angle) * radius,
          1.78 + (idx % 2 === 0 ? 0.14 : -0.06),
          Math.sin(angle) * radius
        );
        holder.lookAt(
          Math.cos(angle) * (radius + 6),
          holder.position.y,
          Math.sin(angle) * (radius + 6)
        );
        holder.userData.baseY = holder.position.y;
        holder.userData.phase = idx * 1.1;

        const board = new THREE.Mesh(cardGeo, frameMat);
        board.castShadow = !isSoftwareGl;
        board.receiveShadow = !isSoftwareGl;
        board.userData.photo = photo;
        holder.add(board);
        clickableMeshes.push(board);

        // Support rod connecting frame down to deck
        const rod = new THREE.Mesh(rodGeo, brassRingMat);
        rod.position.set(0, -1.02, -0.02);
        holder.add(rod);

        // Vibrant color-coded clip on top
        const clipMat = new THREE.MeshStandardMaterial({
          color: frameOrderColors[idx % frameOrderColors.length],
          roughness: 0.35,
          metalness: 0.15,
        });
        disposableFrameAssets.materials.push(clipMat);
        const clip = new THREE.Mesh(clipGeo, clipMat);
        clip.position.set(0, 1.01, 0.02);
        holder.add(clip);

        // Photo face texture with crisp fallback
        const fallbackTex = createFallbackPhotoTexture(
          photo.title,
          fallbackColors[idx % fallbackColors.length]
        );
        fallbackTex.anisotropy = maxAnisotropy;
        disposableFrameAssets.textures.push(fallbackTex);

        const photoMat = new THREE.MeshStandardMaterial({
          map: fallbackTex,
          roughness: 0.35,
          metalness: 0.02,
        });
        disposableFrameAssets.materials.push(photoMat);

        textureLoader.load(
          photo.imageSource,
          (loadedTex) => {
            loadedTex.colorSpace = THREE.SRGBColorSpace;
            loadedTex.anisotropy = maxAnisotropy;
            disposableFrameAssets.textures.push(loadedTex);
            photoMat.map = loadedTex;
            photoMat.needsUpdate = true;
          },
          undefined,
          () => {
            // Keeps clean fallback canvas texture on error
          }
        );

        const photoPlane = new THREE.Mesh(photoGeo, photoMat);
        photoPlane.position.set(0, 0.2, 0.044);
        photoPlane.userData.photo = photo;
        holder.add(photoPlane);
        clickableMeshes.push(photoPlane);

        // Caption strip
        const capTex = createPolaroidCaptionTexture(
          photo.title,
          photo.dateTaken,
          photo.category
        );
        capTex.anisotropy = maxAnisotropy;
        disposableFrameAssets.textures.push(capTex);

        const capMat = new THREE.MeshStandardMaterial({
          map: capTex,
          roughness: 0.55,
          metalness: 0.0,
        });
        disposableFrameAssets.materials.push(capMat);

        const capPlane = new THREE.Mesh(captionGeo, capMat);
        capPlane.position.set(0, -0.7, 0.044);
        holder.add(capPlane);

        // Rear stamped card color accent
        const backMat = new THREE.MeshStandardMaterial({
          color: frameOrderColors[idx % frameOrderColors.length],
          roughness: 0.55,
          metalness: 0.05,
        });
        disposableFrameAssets.materials.push(backMat);
        const backAccent = new THREE.Mesh(photoGeo, backMat);
        backAccent.rotation.y = Math.PI;
        backAccent.position.set(0, 0.2, -0.044);
        holder.add(backAccent);

        carouselGroup.add(holder);
      });
    };

    rebuildFramesRef.current = rebuildCarousel;
    rebuildCarousel(photosRef.current);

    // Instanced orbiting geometric 90s confetti stars
    const confettiCount = 48;
    const confettiGeo = new THREE.OctahedronGeometry(0.085, 0);
    const confettiMat = new THREE.MeshStandardMaterial({
      roughness: 0.3,
      metalness: 0.4,
    });
    const confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
    const confettiMeta: {
      radius: number;
      angle: number;
      height: number;
      speed: number;
      scale: number;
    }[] = [];
    const confettiPalette = [0xe84855, 0xf4b400, 0x00b2a9, 0x2b59c3, 0x6b3fa0];

    for (let i = 0; i < confettiCount; i++) {
      const r = 4.4 + (i % 5) * 0.42;
      const a = (i / confettiCount) * Math.PI * 2;
      const h = 0.9 + ((i * 37) % 100) * 0.032;
      const speed = 0.14 + (i % 4) * 0.05;
      const scale = 0.65 + (i % 4) * 0.2;
      confettiMeta.push({ radius: r, angle: a, height: h, speed, scale });
      _dummy.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      confettiMesh.setMatrixAt(i, _dummy.matrix);
      _color.setHex(confettiPalette[i % confettiPalette.length]);
      confettiMesh.setColorAt(i, _color);
    }
    confettiMesh.instanceMatrix.needsUpdate = true;
    if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;
    confettiMesh.frustumCulled = false;
    scene.add(confettiMesh);

    // Lighting preset switch
    const applyLighting = (preset: LightingPreset) => {
      const cfg = LIGHTING_PRESETS[preset];
      scene.background = new THREE.Color(cfg.bg);
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.setHex(cfg.fog);
      }
      keyLight.color.setHex(cfg.keyColor);
      keyLight.intensity = cfg.keyIntensity;
      hemiLight.color.setHex(cfg.hemiSky);
      hemiLight.groundColor.setHex(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;
      rimLight.color.setHex(cfg.rimColor);
      rimLight.intensity = cfg.rimIntensity;
      accentGlowMat.color.setHex(cfg.ringGlow);
      accentGlowMat.emissive.setHex(cfg.ringGlow);
    };
    applyLightingRef.current = applyLighting;

    // Raycasting for hover & click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 45) return;
      lastHoverTime = now;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitPhoto = hits[0].object.userData.photo as PhotoRecord | undefined;
        renderer.domElement.style.cursor = 'pointer';
        setHoveredTitle(hitPhoto ? hitPhoto.title : null);
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredTitle(null);
      }
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - pointerDownPos.x;
      const dy = ev.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 8) return; // Ignore drags
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitPhoto = hits[0].object.userData.photo as PhotoRecord | undefined;
        if (hitPhoto) {
          onSelectRef.current(hitPhoto);
        }
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize observer
    const handleResize = () => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(360, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation loop paced properly for software WebGL and paused off-screen
    let frameId = 0;
    let disposed = false;
    let isVisible = true;
    let loopRunning = false;
    const clock = new THREE.Clock();

    function scheduleNext(cb: () => void) {
      if (disposed || !isVisible || document.hidden) {
        loopRunning = false;
        return;
      }
      if (isSoftwareGl) {
        afterDraw(cb);
      } else {
        frameId = requestAnimationFrame(cb);
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || !isVisible || document.hidden) {
          if (sync) gl.deleteSync(sync);
          loopRunning = false;
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          if (isVisible && !document.hidden) {
            frameId = window.setTimeout(cb, 80);
          } else {
            loopRunning = false;
          }
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed || !isVisible || document.hidden) {
        loopRunning = false;
        return;
      }
      loopRunning = true;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (spinRef.current) {
        carouselGroup.rotation.y += delta * 0.28;
        heroCameraGroup.rotation.y -= delta * 0.16;
      }

      // Gentle float on polaroid holders
      for (const child of carouselGroup.children) {
        const baseY = typeof child.userData.baseY === 'number' ? child.userData.baseY : 1.75;
        const phase = typeof child.userData.phase === 'number' ? child.userData.phase : 0;
        child.position.y = baseY + Math.sin(elapsed * 1.4 + phase) * 0.08;
      }

      // Animate instanced confetti stars
      for (let i = 0; i < confettiCount; i++) {
        const m = confettiMeta[i];
        const a = m.angle + elapsed * m.speed * (spinRef.current ? 1 : 0.2);
        _dummy.position.set(
          Math.cos(a) * m.radius,
          m.height + Math.sin(elapsed * 1.8 + i) * 0.12,
          Math.sin(a) * m.radius
        );
        _dummy.rotation.set(elapsed * 0.7 + i, elapsed * 0.5, 0);
        _dummy.scale.setScalar(m.scale);
        _dummy.updateMatrix();
        confettiMesh.setMatrixAt(i, _dummy.matrix);
      }
      confettiMesh.instanceMatrix.needsUpdate = true;

      // Smoothly damp camera preset transitions
      if (targetCamRef.current.active) {
        const lerpAlpha = 1 - Math.exp(-5.5 * delta);
        _vec3A.copy(camera.position).lerp(targetCamRef.current.pos, lerpAlpha);
        _vec3B.copy(controls.target).lerp(targetCamRef.current.target, lerpAlpha);
        camera.position.copy(_vec3A);
        controls.target.copy(_vec3B);
        if (
          camera.position.distanceTo(targetCamRef.current.pos) < 0.03 &&
          controls.target.distanceTo(targetCamRef.current.target) < 0.03
        ) {
          targetCamRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      scheduleNext(tick);
    }

    const startIfReady = () => {
      if (!disposed && isVisible && !document.hidden && !loopRunning) {
        clock.getDelta();
        tick();
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = Boolean(entry && entry.isIntersecting);
        if (isVisible) {
          startIfReady();
        } else {
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
          loopRunning = false;
        }
      },
      { threshold: 0.01, rootMargin: '200px 0px' }
    );
    intersectionObserver.observe(container);

    const onVisibilityChange = () => {
      if (document.hidden) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        loopRunning = false;
      } else {
        startIfReady();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Render one crisp initial frame immediately
    renderer.render(scene, camera);
    startIfReady();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      clearCarousel();
      shadowTex.dispose();
      rainbowTex.dispose();
      platterTex.dispose();
      envTex.dispose();
      confettiGeo.dispose();
      confettiMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      id="stage-3d"
      className="py-12 sm:py-16 border-b border-white/20 bg-gradient-to-b from-[#3d1559]/40 via-[#152052]/40 to-[#1a1040]/45"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="space-y-1.5">
            <p className="font-mono text-xs font-semibold text-amber-300 uppercase tracking-wider">
              Interactive 3D Memory Diorama
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Spin Our 3D Camera Stage
            </h2>
            <p className="text-sm text-slate-100/90 max-w-[60ch]">
              Drag to orbit, scroll to zoom, and click any floating 3D Polaroid frame to inspect
              and download that memory in full resolution.
            </p>
          </div>
          {hoveredTitle && (
            <p className="font-mono text-xs font-bold text-amber-300 whitespace-nowrap">
              Click to open: {hoveredTitle}
            </p>
          )}
        </div>

        {/* Clean 3D viewport container with unified collapsible bottom control dock */}
        <div className="relative rounded-2xl overflow-hidden bg-[#f4eee1] border-2 border-amber-300/90 shadow-[0_22px_50px_rgba(12,8,34,0.55)]">
          {webglUnavailable ? (
            <div className="w-full h-[260px] sm:h-[320px] flex flex-col items-center justify-center gap-2 p-6 text-center bg-gradient-to-br from-butter via-paper to-mint">
              <Camera className="w-10 h-10 text-ink" aria-hidden="true" />
              <p className="font-display text-lg font-bold text-ink">
                3D Camera Stage unavailable on this browser
              </p>
              <p className="text-xs text-ink-muted max-w-sm">
                Enable hardware acceleration or view all batch memories in the Photo Gallery above.
              </p>
            </div>
          ) : (
            <div
              ref={mountRef}
              className="w-full h-[380px] sm:h-[520px] lg:h-[590px] touch-none"
            />
          )}

          {/* Top-left minimal label */}
          <div className="pointer-events-none absolute top-4 left-4 bg-white/95 border-2 border-ink rounded-lg px-3 py-1.5 text-xs font-mono font-semibold text-ink">
            3D Instant Camera · {photos.slice(0, 8).length} Frames Loaded
          </div>

          {/* Collapsible Bottom Control Dock (Zero backdrop-filter over WebGL) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[94%]">
            <button
              type="button"
              onClick={() => setControlsOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border-2 border-ink rounded-lg text-xs font-semibold text-ink cursor-pointer hover:bg-butter"
            >
              {controlsOpen ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hide Controls</span>
                </>
              ) : (
                <>
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show Controls</span>
                </>
              )}
            </button>

            {controlsOpen && (
              <div className="bg-white border-2 border-ink rounded-xl px-3.5 py-2.5 shadow-[4px_4px_0_#1a1824] flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                {/* Auto Spin Toggle */}
                <button
                  type="button"
                  onClick={() => setAutoSpin((s) => !s)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-ink text-xs font-bold cursor-pointer whitespace-nowrap ${
                    autoSpin ? 'bg-teal text-white' : 'bg-paper text-ink'
                  }`}
                >
                  {autoSpin ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pause Spin</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Spin Stage</span>
                    </>
                  )}
                </button>

                <span className="hidden sm:inline h-5 w-px bg-ink/20" aria-hidden="true" />

                {/* Lighting Presets */}
                <div className="flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-ink-muted shrink-0" aria-hidden="true" />
                  {(['studio', 'sunset', 'arcade'] as LightingPreset[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setLighting(key)}
                      className={`px-2.5 py-1 rounded-md border border-ink text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        lighting === key
                          ? 'bg-mustard text-ink'
                          : 'bg-paper text-ink-muted hover:bg-butter'
                      }`}
                    >
                      {LIGHTING_PRESETS[key].label}
                    </button>
                  ))}
                </div>

                <span className="hidden sm:inline h-5 w-px bg-ink/20" aria-hidden="true" />

                {/* Camera Angles */}
                <div className="flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-ink-muted shrink-0" aria-hidden="true" />
                  {(
                    [
                      { id: 'hero', label: 'Front' },
                      { id: 'overview', label: 'Overview' },
                      { id: 'macro', label: 'Camera' },
                    ] as const
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => selectCamera(cam.id)}
                      className={`px-2.5 py-1 rounded-md border border-ink text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        cameraPreset === cam.id
                          ? 'bg-cobalt text-white'
                          : 'bg-paper text-ink-muted hover:bg-skywash'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => selectCamera('hero')}
                    aria-label="Reset camera view"
                    className="p-1.5 rounded-md border border-ink bg-paper text-ink hover:bg-paper-alt cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
