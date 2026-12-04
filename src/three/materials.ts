import * as THREE from 'three';
import {
  createGateArchBannerTexture,
  createSchoolSignTexture,
  createWindowLightBeamTexture,
  createWoodPlankTexture,
} from './textures';

export interface CampusMaterials {
  // Ground, island & sea terrain
  grassMain: THREE.MeshStandardMaterial;
  grassApron: THREE.MeshStandardMaterial;
  grassBright: THREE.MeshStandardMaterial;
  beachSand: THREE.MeshStandardMaterial;
  islandCliff: THREE.MeshStandardMaterial;
  seaOcean: THREE.MeshStandardMaterial;
  seaShallow: THREE.MeshStandardMaterial;
  seaFoam: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  concreteLight: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;

  // Walls & fences
  wallYellow: THREE.MeshStandardMaterial;
  wallCapOrange: THREE.MeshStandardMaterial;
  ironBlack: THREE.MeshStandardMaterial;

  // Building walls & wood
  stuccoWhite: THREE.MeshStandardMaterial;
  stuccoCream: THREE.MeshStandardMaterial;
  wallSkyBlue: THREE.MeshStandardMaterial;
  woodTeak: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodLight: THREE.MeshStandardMaterial;

  // Roofs
  roofNavy: THREE.MeshStandardMaterial;
  roofRoyalBlue: THREE.MeshStandardMaterial;
  roofBrown: THREE.MeshStandardMaterial;
  roofRed: THREE.MeshStandardMaterial;
  roofLightGray: THREE.MeshStandardMaterial;

  // Doors, trims & accents
  trimBlue: THREE.MeshStandardMaterial;
  trimRed: THREE.MeshStandardMaterial;
  trimGreen: THREE.MeshStandardMaterial;
  trimYellow: THREE.MeshStandardMaterial;
  trimPink: THREE.MeshStandardMaterial;
  glassGreenhouse: THREE.MeshStandardMaterial;

  // Emissive / Day-Night interactive materials
  windowGlow: THREE.MeshStandardMaterial;
  windowBeam: THREE.MeshBasicMaterial;
  underFloorLight: THREE.MeshStandardMaterial;
  classroomStrip: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  schoolSignFace: THREE.MeshStandardMaterial;
  gateBannerFace: THREE.MeshStandardMaterial;

  // Foliage & sky
  treeTrunk: THREE.MeshStandardMaterial;
  foliageGreen: THREE.MeshStandardMaterial;
  pineGreen: THREE.MeshStandardMaterial;
  cloudWhite: THREE.MeshStandardMaterial;
  rainDrop: THREE.MeshBasicMaterial;
  rainPuddle: THREE.MeshStandardMaterial;
  rainRipple: THREE.MeshBasicMaterial;
  metalPole: THREE.MeshStandardMaterial;
  goldMetal: THREE.MeshStandardMaterial;

  dispose: () => void;
}

export function createCampusMaterials(maxAnisotropy: number): CampusMaterials {
  const allMaterials: THREE.Material[] = [];
  const allTextures: THREE.Texture[] = [];

  const reg = <T extends THREE.Material>(m: T): T => {
    allMaterials.push(m);
    return m;
  };

  const woodTex = createWoodPlankTexture(maxAnisotropy);
  const signTex = createSchoolSignTexture(maxAnisotropy);
  const gateTex = createGateArchBannerTexture(maxAnisotropy);
  const beamTex = createWindowLightBeamTexture(maxAnisotropy);
  allTextures.push(woodTex, signTex, gateTex, beamTex);

  const mats: Omit<CampusMaterials, 'dispose'> = {
    grassMain: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1f8f3d,
        roughness: 0.88,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    grassApron: reg(
      new THREE.MeshStandardMaterial({
        color: 0x26a348,
        roughness: 0.9,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    grassBright: reg(
      new THREE.MeshStandardMaterial({
        color: 0x35b84d,
        roughness: 0.86,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    beachSand: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        roughness: 0.9,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    islandCliff: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.88,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    seaOcean: reg(
      new THREE.MeshStandardMaterial({
        color: 0x00bfff,
        emissive: new THREE.Color(0x0ea5e9),
        emissiveIntensity: 0.18,
        roughness: 0.18,
        metalness: 0.16,
        flatShading: true,
      }),
    ),
    seaShallow: reg(
      new THREE.MeshStandardMaterial({
        color: 0x45f3ff,
        emissive: new THREE.Color(0x06b6d4),
        emissiveIntensity: 0.22,
        roughness: 0.14,
        metalness: 0.1,
        transparent: true,
        opacity: 0.88,
        flatShading: true,
      }),
    ),
    seaFoam: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: new THREE.Color(0xe0f7fa),
        emissiveIntensity: 0.16,
        roughness: 0.35,
        metalness: 0.0,
        transparent: true,
        opacity: 0.78,
        flatShading: true,
      }),
    ),
    concrete: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.84,
        metalness: 0.02,
        flatShading: true,
      }),
    ),
    concreteLight: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.02,
        flatShading: true,
      }),
    ),
    water: reg(
      new THREE.MeshStandardMaterial({
        color: 0x00b4ff,
        emissive: new THREE.Color(0x06b6d4),
        emissiveIntensity: 0.24,
        roughness: 0.14,
        metalness: 0.16,
        flatShading: true,
      }),
    ),
    rock: reg(
      new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        roughness: 0.8,
        metalness: 0.04,
        flatShading: true,
      }),
    ),

    wallYellow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffe81a,
        roughness: 0.68,
        metalness: 0.02,
        flatShading: true,
      }),
    ),
    wallCapOrange: reg(
      new THREE.MeshStandardMaterial({
        color: 0xff7b1c,
        roughness: 0.64,
        metalness: 0.04,
        flatShading: true,
      }),
    ),
    ironBlack: reg(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.42,
        metalness: 0.6,
        flatShading: true,
      }),
    ),

    stuccoWhite: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.8,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    stuccoCream: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        roughness: 0.8,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    wallSkyBlue: reg(
      new THREE.MeshStandardMaterial({
        color: 0x60d8ff,
        roughness: 0.72,
        metalness: 0.02,
        flatShading: true,
      }),
    ),
    woodTeak: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        map: woodTex,
        roughness: 0.7,
        metalness: 0.02,
        flatShading: true,
      }),
    ),
    woodDark: reg(
      new THREE.MeshStandardMaterial({
        color: 0xb45309,
        roughness: 0.72,
        metalness: 0.02,
        flatShading: true,
      }),
    ),
    woodLight: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfcd34d,
        roughness: 0.68,
        metalness: 0.02,
        flatShading: true,
      }),
    ),

    roofNavy: reg(
      new THREE.MeshStandardMaterial({
        color: 0x1d4ed8,
        roughness: 0.42,
        metalness: 0.14,
        flatShading: true,
      }),
    ),
    roofRoyalBlue: reg(
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.38,
        metalness: 0.14,
        flatShading: true,
      }),
    ),
    roofBrown: reg(
      new THREE.MeshStandardMaterial({
        color: 0xea580c,
        roughness: 0.5,
        metalness: 0.06,
        flatShading: true,
      }),
    ),
    roofRed: reg(
      new THREE.MeshStandardMaterial({
        color: 0xff2e63,
        roughness: 0.4,
        metalness: 0.1,
        flatShading: true,
      }),
    ),
    roofLightGray: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.4,
        metalness: 0.14,
        flatShading: true,
      }),
    ),

    trimBlue: reg(
      new THREE.MeshStandardMaterial({
        color: 0x00a8ff,
        roughness: 0.42,
        metalness: 0.1,
        flatShading: true,
      }),
    ),
    trimRed: reg(
      new THREE.MeshStandardMaterial({
        color: 0xff2e55,
        roughness: 0.44,
        metalness: 0.08,
        flatShading: true,
      }),
    ),
    trimGreen: reg(
      new THREE.MeshStandardMaterial({
        color: 0x15803d,
        roughness: 0.5,
        metalness: 0.04,
        flatShading: true,
      }),
    ),
    trimYellow: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffe600,
        roughness: 0.42,
        metalness: 0.1,
        flatShading: true,
      }),
    ),
    trimPink: reg(
      new THREE.MeshStandardMaterial({
        color: 0xff5ca8,
        roughness: 0.44,
        metalness: 0.08,
        flatShading: true,
      }),
    ),
    glassGreenhouse: reg(
      new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: new THREE.Color(0xfef08a),
        emissiveIntensity: 0,
        roughness: 0.16,
        metalness: 0.1,
        transparent: true,
        opacity: 0.62,
        flatShading: true,
      }),
    ),

    windowGlow: reg(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0xffe066),
        emissiveIntensity: 0,
        roughness: 0.16,
        metalness: 0.22,
        flatShading: true,
      }),
    ),
    windowBeam: reg(
      new THREE.MeshBasicMaterial({
        map: beamTex,
        color: 0xffe885,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        visible: false,
      }),
    ),
    underFloorLight: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: new THREE.Color(0xfef08a),
        emissiveIntensity: 0,
        roughness: 0.3,
        metalness: 0.1,
      }),
    ),
    classroomStrip: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: new THREE.Color(0xfff3a1),
        emissiveIntensity: 0,
        roughness: 0.22,
        metalness: 0.05,
      }),
    ),
    lampBulb: reg(
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: new THREE.Color(0xfde047),
        emissiveIntensity: 0,
        roughness: 0.2,
        metalness: 0.0,
      }),
    ),
    schoolSignFace: reg(
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: new THREE.Color(0xfffbeb),
        emissiveMap: signTex,
        emissiveIntensity: 0,
        roughness: 0.5,
        metalness: 0.04,
      }),
    ),
    gateBannerFace: reg(
      new THREE.MeshStandardMaterial({
        map: gateTex,
        emissive: new THREE.Color(0xfef3c7),
        emissiveMap: gateTex,
        emissiveIntensity: 0,
        roughness: 0.5,
        metalness: 0.04,
      }),
    ),

    treeTrunk: reg(
      new THREE.MeshStandardMaterial({
        color: 0x92400e,
        roughness: 0.86,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    foliageGreen: reg(
      new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        roughness: 0.78,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    pineGreen: reg(
      new THREE.MeshStandardMaterial({
        color: 0x116530,
        roughness: 0.78,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    cloudWhite: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.95,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    rainDrop: reg(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    ),
    rainPuddle: reg(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0284c7),
        emissiveIntensity: 0.14,
        roughness: 0.06,
        metalness: 0.35,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    ),
    rainRipple: reg(
      new THREE.MeshBasicMaterial({
        color: 0xe0f7ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
    metalPole: reg(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.3,
        metalness: 0.78,
      }),
    ),
    goldMetal: reg(
      new THREE.MeshStandardMaterial({
        color: 0xffc800,
        roughness: 0.22,
        metalness: 0.85,
      }),
    ),
  };

  return {
    ...mats,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
      allTextures.forEach((t) => t.dispose());
    },
  };
}
