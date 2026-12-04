import * as THREE from 'three';
import type { CampusMaterials } from '../materials';

export interface WalkingStudent {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  waypoints: Array<[number, number]>;
  segmentLengths: number[];
  totalLength: number;
  distance: number;
  speed: number;
  stridePhase: number;
  baseY: number;
}

export interface SoccerPlayer {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  isKeeper: boolean;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  dir: 1 | -1;
}

export interface CampusStudentParts {
  studentsGroup: THREE.Group;
  walkers: WalkingStudent[];
  soccerPlayers: SoccerPlayer[];
  soccerBall: THREE.Group;
  disposableGeometries: THREE.BufferGeometry[];
  disposableMaterials: THREE.Material[];
}

export function buildCampusStudents(
  scene: THREE.Scene,
  mats: CampusMaterials,
): CampusStudentParts {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const studentsGroup = new THREE.Group();
  scene.add(studentsGroup);
  const walkers: WalkingStudent[] = [];
  const soccerPlayers: SoccerPlayer[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };

  // Shared character materials
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfcc89b,
      roughness: 0.72,
      metalness: 0.0,
      flatShading: true,
    }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.8,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const khakiMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9c6b30,
      roughness: 0.82,
      metalness: 0.0,
      flatShading: true,
    }),
  );
  const navySkirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.78,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const redJerseyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.65,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const blueJerseyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.65,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const keeperJerseyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.65,
      metalness: 0.02,
      flatShading: true,
    }),
  );
  const sportShortsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.78,
      metalness: 0.0,
      flatShading: true,
    }),
  );
  const backpackMats = [
    mats.trimBlue,
    mats.trimRed,
    mats.trimYellow,
    mats.trimPink,
  ];

  // Shared character geometries (facing +Z)
  const headGeo = trackGeo(new THREE.SphereGeometry(0.21, 8, 7));
  const hairCapGeo = trackGeo(
    new THREE.SphereGeometry(0.225, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.56),
  );
  const ponytailGeo = trackGeo(new THREE.SphereGeometry(0.095, 6, 6));
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.026, 5, 5));
  const torsoGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.46, 0.24));
  const collarRibbonGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.26));
  const shortsGeo = trackGeo(new THREE.BoxGeometry(0.37, 0.2, 0.25));
  const skirtGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.29, 0.3, 8));
  const backpackGeo = trackGeo(new THREE.BoxGeometry(0.3, 0.34, 0.14));

  const legGeo = trackGeo(new THREE.BoxGeometry(0.125, 0.42, 0.13));
  legGeo.translate(0, -0.21, 0);
  const shoeGeo = trackGeo(new THREE.BoxGeometry(0.135, 0.1, 0.2));
  shoeGeo.translate(0, -0.43, 0.03);

  const armGeo = trackGeo(new THREE.BoxGeometry(0.105, 0.36, 0.115));
  armGeo.translate(0, -0.17, 0);
  const handGeo = trackGeo(new THREE.SphereGeometry(0.055, 6, 6));
  handGeo.translate(0, -0.36, 0);

  interface CharacterSpec {
    isGirl: boolean;
    shirtMat: THREE.Material;
    bottomMat: THREE.Material;
    scale: number;
    hasBackpack: boolean;
    backpackMat?: THREE.Material;
  }

  const createStudentCharacter = (spec: CharacterSpec) => {
    const group = new THREE.Group();
    group.scale.setScalar(spec.scale);

    // Torso
    const torso = new THREE.Mesh(torsoGeo, spec.shirtMat);
    torso.position.set(0, 0.8, 0);
    group.add(torso);

    // Uniform bow/ribbon or collar trim
    if (spec.hasBackpack) {
      const collar = new THREE.Mesh(
        collarRibbonGeo,
        spec.isGirl ? mats.trimRed : mats.trimBlue,
      );
      collar.position.set(0, 0.96, 0.01);
      group.add(collar);
    }

    // Bottom (Thai school skirt or khaki/sport shorts)
    if (spec.isGirl && spec.bottomMat === navySkirtMat) {
      const skirt = new THREE.Mesh(skirtGeo, spec.bottomMat);
      skirt.position.set(0, 0.54, 0);
      group.add(skirt);
    } else {
      const shorts = new THREE.Mesh(shortsGeo, spec.bottomMat);
      shorts.position.set(0, 0.54, 0);
      group.add(shorts);
    }

    // Optional School Backpack
    if (spec.hasBackpack && spec.backpackMat) {
      const pack = new THREE.Mesh(backpackGeo, spec.backpackMat);
      pack.position.set(0, 0.82, -0.17);
      group.add(pack);
    }

    // Head + Hair + Eyes
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.24, 0);
    const hair = new THREE.Mesh(hairCapGeo, hairMat);
    hair.position.set(0, 1.26, -0.01);
    hair.rotation.x = -0.18;
    group.add(head, hair);

    if (spec.isGirl) {
      for (const side of [-1, 1]) {
        const puff = new THREE.Mesh(ponytailGeo, hairMat);
        puff.position.set(side * 0.21, 1.24, -0.07);
        group.add(puff);
      }
    }

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, hairMat);
      eye.position.set(side * 0.075, 1.24, 0.19);
      group.add(eye);
    }

    // Articulated Legs
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.095, 0.48, 0);
    leftLeg.add(
      new THREE.Mesh(legGeo, skinMat),
      new THREE.Mesh(shoeGeo, hairMat),
    );

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.095, 0.48, 0);
    rightLeg.add(
      new THREE.Mesh(legGeo, skinMat),
      new THREE.Mesh(shoeGeo, hairMat),
    );

    // Articulated Arms (upper sleeve in shirt color + forearm/hand)
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.245, 0.98, 0);
    const lArmMesh = new THREE.Mesh(armGeo, spec.shirtMat);
    const lHand = new THREE.Mesh(handGeo, skinMat);
    leftArm.add(lArmMesh, lHand);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.245, 0.98, 0);
    const rArmMesh = new THREE.Mesh(armGeo, spec.shirtMat);
    const rHand = new THREE.Mesh(handGeo, skinMat);
    rightArm.add(rArmMesh, rHand);

    group.add(leftLeg, rightLeg, leftArm, rightArm);

    group.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    return { group, leftLeg, rightLeg, leftArm, rightArm };
  };

  // =========================================================
  // 1. WALKING STUDENTS IN THAI UNIFORMS AROUND CAMPUS
  // =========================================================
  const walkerRoutes: Array<{
    waypoints: Array<[number, number]>;
    startDist: number;
    speed: number;
    isGirl: boolean;
    scale: number;
    packIdx: number;
  }> = [
    // Central courtyard & Central Road (in front of Building 6 & Building 7)
    {
      waypoints: [[-27, -5.2], [8.5, -5.2], [8.5, 1.8], [-27, 1.8]],
      startDist: 4,
      speed: 2.35,
      isGirl: true,
      scale: 1.0,
      packIdx: 3,
    },
    {
      waypoints: [[-27, -5.2], [8.5, -5.2], [8.5, 1.8], [-27, 1.8]],
      startDist: 28,
      speed: 2.2,
      isGirl: false,
      scale: 1.04,
      packIdx: 0,
    },
    {
      waypoints: [[8.5, 2.2], [-27, 2.2], [-27, -5.0], [8.5, -5.0]],
      startDist: 16,
      speed: 2.45,
      isGirl: true,
      scale: 0.96,
      packIdx: 2,
    },
    // Entrance Road (from Gate up toward Co-op / Central Road)
    {
      waypoints: [[-33.0, 32], [-33.0, 3.0], [-30.8, 3.0], [-30.8, 32]],
      startDist: 8,
      speed: 2.3,
      isGirl: false,
      scale: 1.02,
      packIdx: 1,
    },
    {
      waypoints: [[-30.8, 32], [-30.8, 3.0], [-33.0, 3.0], [-33.0, 32]],
      startDist: 26,
      speed: 2.15,
      isGirl: true,
      scale: 0.98,
      packIdx: 0,
    },
    // Cafeteria & Co-op frontage plaza
    {
      waypoints: [[-39.0, -3.5], [-31.0, -3.5], [-31.0, 2.0], [-39.0, 2.0]],
      startDist: 5,
      speed: 2.05,
      isGirl: true,
      scale: 1.0,
      packIdx: 2,
    },
    // Kindergarten walkway (between Football field & Kindergarten Building 12)
    {
      waypoints: [[21.2, 6.8], [21.2, 29.0], [23.6, 29.0], [23.6, 6.8]],
      startDist: 10,
      speed: 1.95,
      isGirl: false,
      scale: 0.9,
      packIdx: 1,
    },
    {
      waypoints: [[23.6, 29.0], [23.6, 6.8], [21.2, 6.8], [21.2, 29.0]],
      startDist: 18,
      speed: 2.0,
      isGirl: true,
      scale: 0.9,
      packIdx: 3,
    },
    // East Central Road between Fountain, Basketball Court & Playground
    {
      waypoints: [[17.5, -2.5], [33.5, -2.5], [33.5, 2.5], [17.5, 2.5]],
      startDist: 7,
      speed: 2.4,
      isGirl: false,
      scale: 1.05,
      packIdx: 0,
    },
    {
      waypoints: [[33.5, 2.5], [17.5, 2.5], [17.5, -2.5], [33.5, -2.5]],
      startDist: 20,
      speed: 2.25,
      isGirl: true,
      scale: 1.0,
      packIdx: 2,
    },
  ];

  walkerRoutes.forEach((cfg, idx) => {
    const { group, leftLeg, rightLeg, leftArm, rightArm } = createStudentCharacter({
      isGirl: cfg.isGirl,
      shirtMat: mats.stuccoWhite,
      bottomMat: cfg.isGirl ? navySkirtMat : khakiMat,
      scale: cfg.scale,
      hasBackpack: true,
      backpackMat: backpackMats[cfg.packIdx % backpackMats.length],
    });

    const segmentLengths: number[] = [];
    let totalLength = 0;
    for (let i = 0; i < cfg.waypoints.length; i++) {
      const [x1, z1] = cfg.waypoints[i];
      const [x2, z2] = cfg.waypoints[(i + 1) % cfg.waypoints.length];
      const len = Math.hypot(x2 - x1, z2 - z1);
      segmentLengths.push(len);
      totalLength += len;
    }

    const baseY = 0.05;
    group.position.set(cfg.waypoints[0][0], baseY, cfg.waypoints[0][1]);
    studentsGroup.add(group);

    walkers.push({
      group,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      waypoints: cfg.waypoints,
      segmentLengths,
      totalLength,
      distance: cfg.startDist % totalLength,
      speed: cfg.speed,
      stridePhase: idx * 1.15,
      baseY,
    });
  });

  // =========================================================
  // 2. KIDS PLAYING SOCCER ON THE FOOTBALL FIELD (สนามฟุตบอล)
  // Football Field center is (-9, 0, 22.4), goals at (-21.2, 22.4) & (3.2, 22.4)
  // =========================================================
  const fieldCenterX = -9;
  const fieldCenterZ = 22.4;

  const soccerConfigs: Array<{
    team: 'red' | 'blue' | 'keeper';
    isGirl: boolean;
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    speed: number;
    phase: number;
    dir: 1 | -1;
  }> = [
    // 2 Goalkeepers guarding West & East goals
    { team: 'keeper', isGirl: false, cx: fieldCenterX - 11.2, cz: fieldCenterZ, rx: 0.35, rz: 1.35, speed: 1.8, phase: 0.2, dir: 1 },
    { team: 'keeper', isGirl: false, cx: fieldCenterX + 11.2, cz: fieldCenterZ, rx: 0.35, rz: 1.35, speed: 1.7, phase: 2.1, dir: -1 },
    // 4 Red-jersey players
    { team: 'red', isGirl: false, cx: fieldCenterX - 3.0, cz: fieldCenterZ - 1.5, rx: 4.5, rz: 2.6, speed: 0.85, phase: 0.4, dir: 1 },
    { team: 'red', isGirl: true, cx: fieldCenterX + 1.5, cz: fieldCenterZ + 2.2, rx: 4.2, rz: 2.4, speed: 0.92, phase: 2.2, dir: -1 },
    { team: 'red', isGirl: false, cx: fieldCenterX - 5.5, cz: fieldCenterZ + 2.0, rx: 3.2, rz: 2.5, speed: 0.8, phase: 3.9, dir: 1 },
    { team: 'red', isGirl: false, cx: fieldCenterX + 4.8, cz: fieldCenterZ - 1.8, rx: 3.4, rz: 2.3, speed: 0.88, phase: 5.0, dir: -1 },
    // 4 Blue-jersey players
    { team: 'blue', isGirl: false, cx: fieldCenterX + 2.5, cz: fieldCenterZ - 1.0, rx: 4.6, rz: 2.8, speed: 0.88, phase: 1.1, dir: -1 },
    { team: 'blue', isGirl: true, cx: fieldCenterX - 2.2, cz: fieldCenterZ + 1.8, rx: 4.0, rz: 2.6, speed: 0.9, phase: 2.9, dir: 1 },
    { team: 'blue', isGirl: false, cx: fieldCenterX + 5.6, cz: fieldCenterZ + 2.2, rx: 3.0, rz: 2.2, speed: 0.82, phase: 4.4, dir: -1 },
    { team: 'blue', isGirl: false, cx: fieldCenterX - 5.2, cz: fieldCenterZ - 2.4, rx: 3.3, rz: 2.1, speed: 0.86, phase: 5.6, dir: 1 },
  ];

  for (const sc of soccerConfigs) {
    const shirt =
      sc.team === 'keeper'
        ? keeperJerseyMat
        : sc.team === 'red'
          ? redJerseyMat
          : blueJerseyMat;

    const { group, leftLeg, rightLeg, leftArm, rightArm } = createStudentCharacter({
      isGirl: sc.isGirl,
      shirtMat: shirt,
      bottomMat: sportShortsMat,
      scale: 1.04,
      hasBackpack: false,
    });

    group.position.set(sc.cx, 0.06, sc.cz);
    studentsGroup.add(group);
    soccerPlayers.push({
      group,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      isKeeper: sc.team === 'keeper',
      cx: sc.cx,
      cz: sc.cz,
      rx: sc.rx,
      rz: sc.rz,
      speed: sc.speed,
      phase: sc.phase,
      dir: sc.dir,
    });
  }

  // Animated Low-Poly Soccer Ball on the pitch
  const soccerBall = new THREE.Group();
  const ballCore = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(0.28, 1)),
    mats.stuccoWhite,
  );
  const ballPatchGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.16, 0.58));
  const p1 = new THREE.Mesh(ballPatchGeo, sportShortsMat);
  const p2 = new THREE.Mesh(ballPatchGeo, sportShortsMat);
  p2.rotation.y = Math.PI / 2;
  const p3 = new THREE.Mesh(ballPatchGeo, sportShortsMat);
  p3.rotation.x = Math.PI / 2;
  soccerBall.add(ballCore, p1, p2, p3);
  soccerBall.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  soccerBall.position.set(fieldCenterX, 0.34, fieldCenterZ);
  studentsGroup.add(soccerBall);

  return {
    studentsGroup,
    walkers,
    soccerPlayers,
    soccerBall,
    disposableGeometries,
    disposableMaterials,
  };
}
