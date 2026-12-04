import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMPUS_LOCATIONS, OVERVIEW_CAMERA } from '../data/locations';
import type { CampusLocation, WeatherMode } from '../types/campus';
import { createCampusMaterials, type CampusMaterials } from './materials';
import { buildAllCampusBuildings, type AnimatedCampusParts } from './builders/buildings';
import { buildCampusEnvironment, type CampusEnvironmentParts } from './builders/environment';
import { buildCampusStudents, type CampusStudentParts } from './builders/students';

// Reusable module-scope helpers (zero GC inside animation loop)
const _projVec = new THREE.Vector3();
const _dayBg = new THREE.Color(0x4cd6ff);
const _sunsetBg = new THREE.Color(0xfb923c);
const _nightBg = new THREE.Color(0x0b132b);
const _rainDayBg = new THREE.Color(0x647d96);
const _rainNightBg = new THREE.Color(0x070e1f);
const _tempColor = new THREE.Color();
const _tempRainBg = new THREE.Color();

const _daySunColor = new THREE.Color(0xfffbeb);
const _sunsetSunColor = new THREE.Color(0xff9e5e);
const _nightMoonColor = new THREE.Color(0x93c5fd);
const _rainSunColor = new THREE.Color(0xcbd5e1);

const _dayHemiSky = new THREE.Color(0xe0f7ff);
const _nightHemiSky = new THREE.Color(0x1e293b);
const _rainHemiSky = new THREE.Color(0x94a3b8);
const _dayHemiGround = new THREE.Color(0x2e8b3c);
const _nightHemiGround = new THREE.Color(0x0f172a);

const _dayOceanColor = new THREE.Color(0x00bfff);
const _nightOceanColor = new THREE.Color(0x082f49);
const _rainOceanColor = new THREE.Color(0x0369a1);
const _dayShallowColor = new THREE.Color(0x45f3ff);
const _nightShallowColor = new THREE.Color(0x0e4f6e);
const _rainShallowColor = new THREE.Color(0x0e7490);

const _clearCloudColor = new THREE.Color(0xffffff);
const _rainCloudDayColor = new THREE.Color(0x94a3b8);
const _rainCloudNightColor = new THREE.Color(0x334155);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export interface SceneCallbacks {
  onSelectLocation: (locationId: string | null) => void;
  onContextLost?: (lost: boolean) => void;
}

export class CampusSceneManager {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private envRT: THREE.WebGLRenderTarget;

  private mats: CampusMaterials;
  private buildingParts: AnimatedCampusParts;
  private envParts: CampusEnvironmentParts;
  private studentParts: CampusStudentParts;

  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;

  private raycaster = new THREE.Raycaster();
  private pointerVec = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private lastHoverCheck = 0;

  private labelElements = new Map<string, HTMLElement>();
  private labelsVisible = true;
  private locationMap = new Map<string, CampusLocation>();
  private clickableRoots: THREE.Object3D[] = [];
  private studentsActive = true;
  private vehiclesActive = true;

  // Smooth camera flight state
  private flyActive = false;
  private flyCamTarget = new THREE.Vector3(...OVERVIEW_CAMERA.position);
  private flyLookTarget = new THREE.Vector3(...OVERVIEW_CAMERA.target);

  // Smooth time-of-day state (hours 0..24) & weather state (0=clear, 1=rain)
  private currentHour = 13.0;
  private targetHour = 13.0;
  private currentRain = 0.0;
  private targetRain = 0.0;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Bound listeners for cleanup
  private onResizeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    CAMPUS_LOCATIONS.forEach((loc) => this.locationMap.set(loc.id, loc));

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = _dayBg.clone();
    this.fog = new THREE.FogExp2(_dayBg.getHex(), 0.0017);
    this.scene.fog = this.fog;

    // Camera
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 560);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Studio RoomEnvironment IBL
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // OrbitControls (smooth 360 rotation, zoom, pan)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.rotateSpeed = 0.78;
    this.controls.zoomSpeed = 0.95;
    this.controls.panSpeed = 0.85;
    this.controls.minDistance = 11;
    this.controls.maxDistance = 175;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      // Cancel scripted camera fly if user grabs canvas
      this.flyActive = false;
    });

    // 3-Point Outdoor Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xbfe9ff, 0x4d7c0f, 0.75);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5d6, 1.7);
    this.sunLight.position.set(48, 66, 38);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    const d = 76;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.42);
    this.rimLight.position.set(-45, 32, -48);
    this.scene.add(this.rimLight);

    // Build Campus Geometry & Materials
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.mats = createCampusMaterials(maxAniso);
    this.envParts = buildCampusEnvironment(this.scene, this.mats, maxAniso);
    this.buildingParts = buildAllCampusBuildings(this.scene, this.mats, maxAniso);
    this.studentParts = buildCampusStudents(this.scene, this.mats);
    this.clickableRoots = [
      ...this.buildingParts.clickableRoots,
      ...this.envParts.clickableRoots,
    ];

    // Pre-compile shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Apply initial lighting
    this.applyAtmosphere(this.currentHour, this.currentRain);

    // Event Listeners
    this.onResizeBound = () => this.handleResize();
    this.onPointerDownBound = (e: PointerEvent) => this.handlePointerDown(e);
    this.onPointerUpBound = (e: PointerEvent) => this.handlePointerUp(e);
    this.onPointerMoveBound = (e: PointerEvent) => this.handlePointerMove(e);
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost?.(true);
    };
    this.onContextRestoredBound = () => {
      this.callbacks.onContextLost?.(false);
    };

    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMoveBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.startLoop();
  }

  public registerLabelElement(id: string, el: HTMLElement | null) {
    if (el) {
      this.labelElements.set(id, el);
    } else {
      this.labelElements.delete(id);
    }
  }

  public setLabelsVisible(visible: boolean) {
    this.labelsVisible = visible;
    this.labelElements.forEach((el) => {
      el.style.display = visible ? '' : 'none';
    });
  }

  public setAutoRotate(enabled: boolean) {
    if (!this.isSoftwareGl) {
      this.controls.autoRotate = enabled;
    }
  }

  public setVehiclesVisible(visible: boolean) {
    this.vehiclesActive = visible;
    this.envParts.vehiclesGroup.visible = visible;
  }

  public setTimeOfDay(hour: number) {
    this.targetHour = Math.max(0, Math.min(24, hour));
  }

  public setWeatherMode(mode: WeatherMode) {
    this.targetRain = mode === 'rain' ? 1.0 : 0.0;
  }

  public flyToOverview() {
    this.flyCamTarget.set(...OVERVIEW_CAMERA.position);
    this.flyLookTarget.set(...OVERVIEW_CAMERA.target);
    this.flyActive = true;
  }

  public flyToLocation(locationId: string) {
    const loc = this.locationMap.get(locationId);
    if (!loc) return;
    const tOff = loc.targetOffset ?? [0, 2, 0];
    this.flyLookTarget.set(
      loc.position[0] + tOff[0],
      loc.position[1] + tOff[1],
      loc.position[2] + tOff[2],
    );
    this.flyCamTarget.set(
      loc.position[0] + loc.cameraOffset[0],
      loc.position[1] + loc.cameraOffset[1],
      loc.position[2] + loc.cameraOffset[2],
    );
    this.flyActive = true;
  }

  private handleResize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handlePointerDown(e: PointerEvent) {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  }

  private handlePointerUp(e: PointerEvent) {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    // Ignore drag-orbit gestures
    if (dist > 6) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerVec, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableRoots, true);

    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData.locationId) {
        obj = obj.parent;
      }
      const locId = obj?.userData.locationId as string | undefined;
      if (locId) {
        this.callbacks.onSelectLocation(locId);
        this.flyToLocation(locId);
        return;
      }
    }
  }

  private handlePointerMove(e: PointerEvent) {
    const now = performance.now();
    if (now - this.lastHoverCheck < 55) return;
    this.lastHoverCheck = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerVec.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerVec.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerVec, this.camera);
    const hits = this.raycaster.intersectObjects(this.clickableRoots, true);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  }

  private applyAtmosphere(hour: number, rain: number) {
    // Normalize hour 0..24 into day/sunset/night factors
    // Sun above horizon from 6:00 to 18:30
    const sunProgress = (hour - 6) / 12.5; // 0 at 6am, 0.5 around 12:15pm, 1 at 6:30pm
    const isDayArc = hour >= 5.5 && hour <= 19.0;

    // Night factor: 0 during bright day (8:30..16:30), ramps to 1 at 19:30..05:00
    let nightFactor = 0;
    if (hour >= 16.5 && hour <= 19.5) {
      nightFactor = THREE.MathUtils.smoothstep(hour, 16.5, 19.5);
    } else if (hour > 19.5 || hour < 5.0) {
      nightFactor = 1;
    } else if (hour >= 5.0 && hour <= 8.0) {
      nightFactor = 1 - THREE.MathUtils.smoothstep(hour, 5.0, 8.0);
    }

    // Sunset / Dawn golden warm factor (peaks around 17:45 and 06:15)
    let sunsetFactor = 0;
    if (hour >= 16.2 && hour <= 19.2) {
      sunsetFactor = Math.sin(((hour - 16.2) / 3.0) * Math.PI);
    } else if (hour >= 5.3 && hour <= 7.8) {
      sunsetFactor = Math.sin(((hour - 5.3) / 2.5) * Math.PI) * 0.85;
    }
    sunsetFactor *= 1 - rain * 0.78;

    // Sky & Fog color (blended with overcast rainy sky)
    _tempColor.copy(_dayBg).lerp(_nightBg, nightFactor);
    _tempColor.lerp(_sunsetBg, sunsetFactor * 0.72);
    _tempRainBg.copy(_rainDayBg).lerp(_rainNightBg, nightFactor);
    _tempColor.lerp(_tempRainBg, rain * 0.86);

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_tempColor);
    }
    this.fog.color.copy(_tempColor);
    this.fog.density = THREE.MathUtils.lerp(0.0017, 0.0044, rain);

    // Sun / Moon directional orbit & color
    if (isDayArc) {
      const angle = THREE.MathUtils.clamp(sunProgress, 0.02, 0.98) * Math.PI;
      const sx = Math.cos(angle) * -75;
      const sy = Math.max(8, Math.sin(angle) * 76);
      this.sunLight.position.set(sx, sy, 32);
      this.envParts.sunMesh.visible = rain < 0.72;
      this.envParts.sunMesh.position.set(sx * 1.15, sy * 1.15, -48);
      this.envParts.moonMesh.visible = false;

      _tempColor.copy(_daySunColor).lerp(_sunsetSunColor, sunsetFactor);
      _tempColor.lerp(_rainSunColor, rain * 0.7);
      this.sunLight.color.copy(_tempColor);
      const clearSunIntensity = THREE.MathUtils.lerp(2.15, 0.55, nightFactor);
      this.sunLight.intensity = THREE.MathUtils.lerp(clearSunIntensity, 0.78, rain * 0.75);
    } else {
      // Moonlight from upper left
      this.sunLight.position.set(-45, 58, 28);
      this.sunLight.color.copy(_nightMoonColor);
      this.sunLight.intensity = THREE.MathUtils.lerp(0.62, 0.36, rain);
      this.envParts.sunMesh.visible = false;
      this.envParts.moonMesh.visible = rain < 0.72;
      this.envParts.moonMesh.position.set(-55, 54, -50);
    }

    // Hemisphere & Rim light
    _tempColor.copy(_dayHemiSky).lerp(_nightHemiSky, nightFactor);
    _tempColor.lerp(_rainHemiSky, rain * 0.68 * (1 - nightFactor * 0.5));
    this.hemiLight.color.copy(_tempColor);
    this.hemiLight.groundColor.copy(_dayHemiGround).lerp(_nightHemiGround, nightFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1.3, 0.38, nightFactor),
      THREE.MathUtils.lerp(0.95, 0.34, nightFactor),
      rain,
    );
    this.rimLight.intensity = THREE.MathUtils.lerp(0.65, 0.25, nightFactor);

    // Ocean day-night + rainy storm tinting
    _tempColor.copy(_dayOceanColor).lerp(_nightOceanColor, nightFactor);
    _tempColor.lerp(_rainOceanColor, rain * 0.65 * (1 - nightFactor * 0.6));
    this.mats.seaOcean.color.copy(_tempColor);
    this.mats.seaOcean.emissiveIntensity = THREE.MathUtils.lerp(0.18, 0.03, Math.max(nightFactor, rain * 0.65));

    _tempColor.copy(_dayShallowColor).lerp(_nightShallowColor, nightFactor);
    _tempColor.lerp(_rainShallowColor, rain * 0.6 * (1 - nightFactor * 0.6));
    this.mats.seaShallow.color.copy(_tempColor);
    this.mats.seaShallow.emissiveIntensity = THREE.MathUtils.lerp(0.22, 0.04, Math.max(nightFactor, rain * 0.65));
    this.mats.seaFoam.opacity = THREE.MathUtils.lerp(0.78, 0.32, nightFactor) + rain * 0.12;

    // Cloud tint & extra storm cloud scale/visibility
    _tempColor.copy(_clearCloudColor).lerp(_rainCloudDayColor, rain);
    _tempColor.lerp(_rainCloudNightColor, rain * nightFactor * 0.85);
    this.mats.cloudWhite.color.copy(_tempColor);

    for (const sc of this.envParts.stormClouds) {
      const baseSc = (sc.userData.baseScale as number) || 1.3;
      sc.visible = rain > 0.03;
      sc.scale.setScalar(Math.max(0.01, baseSc * rain));
    }

    // Stars visibility (hidden behind rain clouds)
    const starVis = THREE.MathUtils.smoothstep(nightFactor, 0.45, 0.98) * 0.95 * (1 - rain);
    this.envParts.starsMaterial.opacity = starVis;
    this.envParts.starsMesh.visible = starVis > 0.02;

    // Raindrops, puddles & ripples visibility/opacity
    const rainActive = rain > 0.02;
    this.envParts.rainMesh.visible = rainActive;
    this.mats.rainDrop.opacity = rain * (0.64 - nightFactor * 0.14);

    this.envParts.rainPuddleGroup.visible = rainActive;
    this.mats.rainPuddle.opacity = rain * 0.66;
    this.mats.rainPuddle.emissiveIntensity = THREE.MathUtils.lerp(0.12, 0.28, nightFactor);

    this.envParts.rainRippleMesh.visible = rainActive;
    this.mats.rainRipple.opacity = rain * (0.58 - nightFactor * 0.12);

    // Illumination (turns on brightly at night AND glows warmly during daytime rain)
    const nightLampOn = THREE.MathUtils.smoothstep(nightFactor, 0.32, 0.85);
    const lampOn = Math.max(nightLampOn, rain * 0.5);

    this.mats.windowGlow.emissiveIntensity = lampOn * 2.95;
    this.mats.windowBeam.opacity = lampOn * (0.44 + rain * 0.08);
    this.mats.windowBeam.visible = lampOn > 0.02;
    this.mats.glassGreenhouse.emissiveIntensity = lampOn * 0.55;
    this.mats.underFloorLight.emissiveIntensity = lampOn * 2.35;
    this.mats.classroomStrip.emissiveIntensity = lampOn * 2.75;
    this.mats.lampBulb.emissiveIntensity = lampOn * 2.9;
    this.mats.schoolSignFace.emissiveIntensity = lampOn * 1.15;
    this.mats.gateBannerFace.emissiveIntensity = lampOn * 0.95;

    for (const pt of this.envParts.streetLights) {
      pt.intensity = lampOn * 22;
    }
    for (const pt of this.buildingParts.buildingLights) {
      pt.intensity = lampOn * 18;
    }

    // Hide walking students & football kids during rain or nighttime
    const showStudents = rain < 0.2 && nightFactor < 0.38;
    this.studentsActive = showStudents;
    this.studentParts.studentsGroup.visible = showStudents;
  }

  private updateAnimatedProps(elapsed: number, delta: number) {
    // 1. Waving Thai Flag on flagpole (stronger breeze in rain)
    const windMult = 1 + this.currentRain * 0.45;
    const pos = this.buildingParts.flagGeometry.attributes.position;
    const base = this.buildingParts.flagBasePositions;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const factor = bx / 3.0; // 0 at pole, 1 at trailing edge
      const wave =
        Math.sin(bx * 2.6 - elapsed * 5.2 * windMult) * 0.16 * factor * windMult +
        Math.cos(by * 2.0 - elapsed * 3.4 * windMult) * 0.04 * factor;
      pos.setZ(i, wave);
    }
    pos.needsUpdate = true;

    // 2. Playground Carousel gentle spin
    this.buildingParts.carouselGroup.rotation.y += delta * 0.65;

    // 3. Central Fountain water droplets
    for (const drop of this.envParts.fountainDrops) {
      const phase = (drop.userData.phase as number) + elapsed * 3.2;
      const t = (phase % 2.0) / 2.0; // 0..1 arc
      const angle = drop.userData.angle as number;
      const r = 0.25 + t * 1.25;
      const y = 1.65 + Math.sin(t * Math.PI) * 0.85 - t * 1.25;
      drop.position.set(Math.cos(angle) * r, Math.max(0.35, y), Math.sin(angle) * r);
    }

    // 4. Drifting low-poly clouds (faster in rainy breeze)
    const cloudSpeed = 0.55 + this.currentRain * 1.35;
    for (const cloud of this.envParts.clouds) {
      cloud.position.x += delta * cloudSpeed;
      if (cloud.position.x > 85) cloud.position.x = -85;
    }

    // 5. Gentle island surf & moored boat bobbing (livelier in rainy swell)
    const waveSpeed = 1.45 + this.currentRain * 0.9;
    const waveAmp = 1 + this.currentRain * 0.75;
    const surfWave = Math.sin(elapsed * waveSpeed);
    this.envParts.seaFoamMesh.scale.setScalar(1 + surfWave * 0.008 * waveAmp);
    this.envParts.seaFoamMesh.position.y = -1.16 + surfWave * 0.03 * waveAmp;

    for (let i = 0; i < this.envParts.ferryBoats.length; i++) {
      const ferry = this.envParts.ferryBoats[i];
      const phase = i * 1.65;
      ferry.position.y =
        -1.2 + Math.sin(elapsed * 1.55 * (1 + this.currentRain * 0.35) + phase) * 0.1 * waveAmp;
      ferry.rotation.z = Math.sin(elapsed * 1.15 + phase) * 0.032 * waveAmp;
      ferry.rotation.x = Math.cos(elapsed * 1.0 + phase) * 0.022 * waveAmp;
    }

    // 6. Raindrops & expanding puddle/water splash ripples (zero-GC array updates)
    if (this.currentRain > 0.02) {
      const { rainMesh, rainX, rainY, rainZ, rainSpeed } = this.envParts;
      const rainArr = rainMesh.instanceMatrix.array as Float32Array;
      const dropCount = rainX.length;
      for (let i = 0; i < dropCount; i++) {
        const spd = rainSpeed[i];
        let y = rainY[i] - spd * delta;
        let x = rainX[i] - spd * 0.11 * delta;
        if (y < 0) {
          y += 56;
          x = (((i * 73.13) % 190) - 95) + ((i % 7) - 3) * 0.45;
        }
        rainY[i] = y;
        rainX[i] = x;

        const baseIdx = i * 16;
        rainArr[baseIdx + 12] = x;
        rainArr[baseIdx + 13] = y;
        rainArr[baseIdx + 14] = rainZ[i];
      }
      rainMesh.instanceMatrix.needsUpdate = true;

      const {
        rainRippleMesh,
        rainRippleX,
        rainRippleY,
        rainRippleZ,
        rainRipplePhase,
      } = this.envParts;
      const ripArr = rainRippleMesh.instanceMatrix.array as Float32Array;
      const ripCount = rainRippleX.length;
      for (let i = 0; i < ripCount; i++) {
        const p = (rainRipplePhase[i] + elapsed * 1.45) % 1.0;
        // Smooth expand and shrink-to-zero pulse so no abrupt pop
        const sc = Math.sin(p * Math.PI) * 1.55;
        const baseIdx = i * 16;
        ripArr[baseIdx] = sc;
        ripArr[baseIdx + 5] = sc;
        ripArr[baseIdx + 10] = sc;
        ripArr[baseIdx + 12] = rainRippleX[i];
        ripArr[baseIdx + 13] = rainRippleY[i];
        ripArr[baseIdx + 14] = rainRippleZ[i];
      }
      rainRippleMesh.instanceMatrix.needsUpdate = true;
    }

    // 7. Sharks & diverse fish swimming inside the Pond (zero-GC)
    const swimmers = this.buildingParts.pondSwimmers;
    for (let i = 0; i < swimmers.length; i++) {
      const s = swimmers[i];
      const theta = s.phase + elapsed * s.speed * s.dir;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const x = s.cx + cosT * s.rx;
      const z = s.cz + sinT * s.rz;
      const y = s.baseY + Math.sin(elapsed * 2.5 + s.phase) * s.bobAmp;

      s.group.position.set(x, y, z);

      // Tangent velocity heading (+Z forward)
      const dx = -sinT * s.rx * s.dir;
      const dz = cosT * s.rz * s.dir;
      s.group.rotation.y = Math.atan2(dx, dz);

      // Gentle tail swish
      s.tail.rotation.y = Math.sin(elapsed * s.wiggleSpeed + s.phase) * 0.4;
    }

    // 8. Students in Thai school uniforms walking around campus (hidden during rain/night)
    if (this.studentsActive) {
      const walkers = this.studentParts.walkers;
      for (let i = 0; i < walkers.length; i++) {
        const w = walkers[i];
        w.distance = (w.distance + w.speed * delta) % w.totalLength;
        let rem = w.distance;
        let segIdx = 0;
        const segs = w.segmentLengths;
        while (segIdx < segs.length - 1 && rem > segs[segIdx]) {
          rem -= segs[segIdx];
          segIdx++;
        }
        const p1 = w.waypoints[segIdx];
        const p2 = w.waypoints[(segIdx + 1) % w.waypoints.length];
        const segLen = segs[segIdx] || 1;
        const t = rem / segLen;

        const x = p1[0] + (p2[0] - p1[0]) * t;
        const z = p1[1] + (p2[1] - p1[1]) * t;
        const stride = elapsed * 8.5 + w.stridePhase;
        const swing = Math.sin(stride) * 0.56;
        const y = w.baseY + Math.abs(Math.sin(stride)) * 0.045;

        w.group.position.set(x, y, z);

        const targetYaw = Math.atan2(p2[0] - p1[0], p2[1] - p1[1]);
        let diff = targetYaw - w.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        w.group.rotation.y += diff * Math.min(1, delta * 10);

        w.leftLeg.rotation.x = swing;
        w.rightLeg.rotation.x = -swing;
        w.leftArm.rotation.x = -swing * 0.78;
        w.rightArm.rotation.x = swing * 0.78;
      }

      // 9. Kids playing soccer on the football field & bouncing soccer ball (zero-GC)
      const players = this.studentParts.soccerPlayers;
      for (let i = 0; i < players.length; i++) {
        const p = players[i];
        const theta = p.phase + elapsed * p.speed * p.dir;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const x = p.cx + cosT * p.rx;
        const z = p.cz + sinT * p.rz;
        const stride = elapsed * (p.isKeeper ? 9.5 : 13.0) + p.phase;
        const swing = Math.sin(stride) * (p.isKeeper ? 0.34 : 0.74);
        const y = 0.06 + Math.abs(Math.sin(stride)) * (p.isKeeper ? 0.035 : 0.065);

        p.group.position.set(x, y, z);

        if (p.isKeeper) {
          // Goalkeepers face toward center of pitch
          p.group.rotation.y = p.cx < -9 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          const dx = -sinT * p.rx * p.dir;
          const dz = cosT * p.rz * p.dir;
          p.group.rotation.y = Math.atan2(dx, dz);
        }

        p.leftLeg.rotation.x = swing;
        p.rightLeg.rotation.x = -swing;
        p.leftArm.rotation.x = -swing * 0.85;
        p.rightArm.rotation.x = swing * 0.85;
      }

      // Animated soccer ball bouncing across midfield
      const ball = this.studentParts.soccerBall;
      ball.position.set(
        -9 + Math.sin(elapsed * 1.15) * 7.2,
        0.34 + Math.abs(Math.sin(elapsed * 4.2)) * 0.42,
        22.4 + Math.sin(elapsed * 1.75) * 3.4,
      );
      ball.rotation.x += delta * 5.2;
      ball.rotation.z += delta * 3.6;
    }

    // 10. Driving vehicles back and forth along front island road (zero-GC)
    if (this.vehiclesActive) {
      const vehicles = this.envParts.roadVehicles;
      for (let i = 0; i < vehicles.length; i++) {
        const v = vehicles[i];
        v.x += v.dir * v.speed * delta;
        if (v.x > 72) v.x = -72;
        else if (v.x < -72) v.x = 72;
        v.group.position.x = v.x;

        const wheelSpin = v.speed * delta * 2.2;
        for (let w = 0; w < v.wheels.length; w++) {
          v.wheels[w].rotation.x += wheelSpin;
        }
      }
    }
  }

  private updateFloatingLabels() {
    if (!this.labelsVisible) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    CAMPUS_LOCATIONS.forEach((loc) => {
      const el = this.labelElements.get(loc.id);
      if (!el) return;

      _projVec.set(
        loc.position[0] + loc.labelOffset[0],
        loc.position[1] + loc.labelOffset[1],
        loc.position[2] + loc.labelOffset[2],
      );
      _projVec.project(this.camera);

      // Hide if behind camera
      if (_projVec.z > 1 || _projVec.z < -1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      const x = (_projVec.x * 0.5 + 0.5) * width;
      const y = (-_projVec.y * 0.5 + 0.5) * height;

      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const delta = Math.min(this.clock.getDelta(), 0.1);
      const elapsed = this.clock.elapsedTime;

      // Smooth Day/Night & Season/Rain transition
      const hourChanged = Math.abs(this.currentHour - this.targetHour) > 0.005;
      const rainChanged = Math.abs(this.currentRain - this.targetRain) > 0.004;
      if (hourChanged || rainChanged) {
        if (hourChanged) {
          this.currentHour = THREE.MathUtils.damp(this.currentHour, this.targetHour, 6.0, delta);
        } else {
          this.currentHour = this.targetHour;
        }
        if (rainChanged) {
          this.currentRain = THREE.MathUtils.damp(this.currentRain, this.targetRain, 3.8, delta);
        } else {
          this.currentRain = this.targetRain;
        }
        this.applyAtmosphere(this.currentHour, this.currentRain);
      }

      // Smooth Camera Flight
      if (this.flyActive) {
        const lambda = this.isSoftwareGl ? 12 : 4.8;
        this.camera.position.x = THREE.MathUtils.damp(
          this.camera.position.x,
          this.flyCamTarget.x,
          lambda,
          delta,
        );
        this.camera.position.y = THREE.MathUtils.damp(
          this.camera.position.y,
          this.flyCamTarget.y,
          lambda,
          delta,
        );
        this.camera.position.z = THREE.MathUtils.damp(
          this.camera.position.z,
          this.flyCamTarget.z,
          lambda,
          delta,
        );

        this.controls.target.x = THREE.MathUtils.damp(
          this.controls.target.x,
          this.flyLookTarget.x,
          lambda,
          delta,
        );
        this.controls.target.y = THREE.MathUtils.damp(
          this.controls.target.y,
          this.flyLookTarget.y,
          lambda,
          delta,
        );
        this.controls.target.z = THREE.MathUtils.damp(
          this.controls.target.z,
          this.flyLookTarget.z,
          lambda,
          delta,
        );

        const posDist = this.camera.position.distanceTo(this.flyCamTarget);
        const tgtDist = this.controls.target.distanceTo(this.flyLookTarget);
        if (posDist < 0.08 && tgtDist < 0.08) {
          this.flyActive = false;
        }
      }

      this.controls.update();
      this.updateAnimatedProps(elapsed, delta);
      this.renderer.render(this.scene, this.camera);
      this.updateFloatingLabels();

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      tick();
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMoveBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.onContextRestoredBound,
    );

    this.controls.dispose();
    this.envRT.dispose();
    this.mats.dispose();

    this.buildingParts.disposableGeometries.forEach((g) => g.dispose());
    this.buildingParts.disposableTextures.forEach((t) => t.dispose());
    this.buildingParts.disposableMaterials.forEach((m) => m.dispose());

    this.envParts.disposableGeometries.forEach((g) => g.dispose());
    this.envParts.disposableTextures.forEach((t) => t.dispose());
    this.envParts.disposableMaterials.forEach((m) => m.dispose());

    this.studentParts.disposableGeometries.forEach((g) => g.dispose());
    this.studentParts.disposableMaterials.forEach((m) => m.dispose());

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
