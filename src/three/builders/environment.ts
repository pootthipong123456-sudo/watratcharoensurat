import * as THREE from 'three';
import type { CampusMaterials } from '../materials';
import { createPierSignTexture, createRoadTexture, createTileWalkwayTexture } from '../textures';

export interface RoadVehicle {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  x: number;
  z: number;
  dir: 1 | -1;
  speed: number;
}

export interface CampusEnvironmentParts {
  streetLights: THREE.PointLight[];
  fountainDrops: THREE.Mesh[];
  clouds: THREE.Group[];
  stormClouds: THREE.Group[];
  rainMesh: THREE.InstancedMesh;
  rainX: Float32Array;
  rainY: Float32Array;
  rainZ: Float32Array;
  rainSpeed: Float32Array;
  rainPuddleGroup: THREE.Group;
  rainRippleMesh: THREE.InstancedMesh;
  rainRippleX: Float32Array;
  rainRippleY: Float32Array;
  rainRippleZ: Float32Array;
  rainRipplePhase: Float32Array;
  seaFoamMesh: THREE.Mesh;
  ferryBoats: THREE.Group[];
  vehiclesGroup: THREE.Group;
  roadVehicles: RoadVehicle[];
  clickableRoots: THREE.Object3D[];
  sunMesh: THREE.Mesh;
  moonMesh: THREE.Group;
  starsMesh: THREE.InstancedMesh;
  starsMaterial: THREE.MeshBasicMaterial;
  disposableGeometries: THREE.BufferGeometry[];
  disposableTextures: THREE.Texture[];
  disposableMaterials: THREE.Material[];
}

function createIslandShape(extraRadius: number, segments = 48): THREE.Shape {
  const shape = new THREE.Shape();
  const centerZ = 3;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const norm = Math.pow(Math.abs(cos), 2.5) + Math.pow(Math.abs(sin), 2.5);
    const baseR = 1 / Math.pow(norm, 1 / 2.5);
    const wave =
      Math.sin(a * 3 + 0.4) * 3.0 +
      Math.cos(a * 5 - 0.8) * 1.7 +
      Math.sin(a * 7 + 1.2) * 1.0;
    const x = cos * baseR * (96 + extraRadius + wave);
    const z = centerZ + sin * baseR * (68 + extraRadius + wave * 0.75);
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  shape.closePath();
  return shape;
}

export function buildCampusEnvironment(
  scene: THREE.Scene,
  mats: CampusMaterials,
  maxAnisotropy: number,
): CampusEnvironmentParts {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableTextures: THREE.Texture[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const streetLights: THREE.PointLight[] = [];
  const fountainDrops: THREE.Mesh[] = [];
  const clouds: THREE.Group[] = [];
  const ferryBoats: THREE.Group[] = [];
  const roadVehicles: RoadVehicle[] = [];
  const clickableRoots: THREE.Object3D[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  // =========================================================
  // 1. TROPICAL OCEAN, REEF, SANDY BEACH & ISLAND PLATEAU
  // =========================================================
  // Vast sparkling low-poly sea surrounding the island
  const oceanGeo = track(new THREE.PlaneGeometry(820, 820, 44, 44));
  const oceanPos = oceanGeo.attributes.position;
  for (let i = 0; i < oceanPos.count; i++) {
    const vx = oceanPos.getX(i);
    const vy = oceanPos.getY(i);
    // Keep water calm near the main island and gently wavy further out
    const dist = Math.hypot(vx, vy);
    const waveAmp = dist > 110 ? 0.28 : 0.08;
    const ripple = Math.sin(vx * 0.09) * Math.cos(vy * 0.09) * waveAmp;
    oceanPos.setZ(i, ripple);
  }
  oceanGeo.computeVertexNormals();
  const oceanMesh = new THREE.Mesh(oceanGeo, mats.seaOcean);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -1.45;
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  // Shallow turquoise lagoon reef around the island
  const reefShape = createIslandShape(20, 48);
  const reefGeo = track(
    new THREE.ExtrudeGeometry(reefShape, {
      depth: 0.2,
      bevelEnabled: false,
      steps: 1,
    }),
  );
  reefGeo.rotateX(Math.PI / 2);
  const reefMesh = new THREE.Mesh(reefGeo, mats.seaShallow);
  reefMesh.position.y = -1.26;
  reefMesh.receiveShadow = true;
  scene.add(reefMesh);

  // Animated seafoam shoreline ring
  const foamOuter = createIslandShape(12.6, 48);
  const foamHole = createIslandShape(9.4, 48);
  foamOuter.holes.push(foamHole);
  const foamGeo = track(new THREE.ShapeGeometry(foamOuter));
  foamGeo.rotateX(Math.PI / 2);
  const seaFoamMesh = new THREE.Mesh(foamGeo, mats.seaFoam);
  seaFoamMesh.position.y = -1.16;
  scene.add(seaFoamMesh);

  // Golden sandy beach layer
  const beachShape = createIslandShape(10.0, 48);
  const beachGeo = track(
    new THREE.ExtrudeGeometry(beachShape, {
      depth: 0.85,
      bevelEnabled: true,
      bevelThickness: 0.18,
      bevelSize: 1.4,
      bevelSegments: 1,
    }),
  );
  beachGeo.rotateX(Math.PI / 2);
  const beachMesh = new THREE.Mesh(beachGeo, mats.beachSand);
  beachMesh.position.y = -0.82;
  beachMesh.receiveShadow = true;
  beachMesh.castShadow = true;
  scene.add(beachMesh);

  // Lush green island plateau holding the entire school campus
  const islandShape = createIslandShape(0, 48);
  const islandGeo = track(
    new THREE.ExtrudeGeometry(islandShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.85,
      bevelSegments: 1,
    }),
  );
  islandGeo.rotateX(Math.PI / 2);
  const islandPlateau = new THREE.Mesh(islandGeo, mats.grassApron);
  islandPlateau.position.y = -0.18;
  islandPlateau.receiveShadow = true;
  islandPlateau.castShadow = true;
  scene.add(islandPlateau);

  const campusLawn = new THREE.Mesh(track(new THREE.BoxGeometry(114, 0.08, 72)), mats.grassMain);
  campusLawn.position.set(0, -0.02, 0);
  campusLawn.receiveShadow = true;
  scene.add(campusLawn);

  // =========================================================
  // 2. ROADS, COASTAL PIER, BOAT & PAVED WALKWAYS
  // =========================================================
  const makeRoadMat = (repeatLen: number) => {
    const tex = createRoadTexture(maxAnisotropy, repeatLen);
    disposableTextures.push(tex);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    disposableMaterials.push(mat);
    return mat;
  };

  // Island South Coastal Road (East-West across the south side of the island)
  const outerRoad = new THREE.Mesh(
    track(new THREE.PlaneGeometry(8.5, 148)),
    makeRoadMat(10),
  );
  outerRoad.rotation.x = -Math.PI / 2;
  outerRoad.rotation.z = Math.PI / 2;
  outerRoad.position.set(0, 0.03, 42.5);
  outerRoad.receiveShadow = true;
  scene.add(outerRoad);

  // Entrance Road (ทางเข้า): Vertical North-South at X = -32 from Z=42.5 up to Z=2
  const entranceRoad = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.6, 42)),
    makeRoadMat(5),
  );
  entranceRoad.rotation.x = -Math.PI / 2;
  entranceRoad.position.set(-32, 0.04, 21.5);
  entranceRoad.receiveShadow = true;
  scene.add(entranceRoad);

  // Central Horizontal Road (ถนน): East-West along Z = 2 from X = -34.8 to X = 36
  const centralRoad = new THREE.Mesh(
    track(new THREE.PlaneGeometry(5.6, 71)),
    makeRoadMat(8),
  );
  centralRoad.rotation.x = -Math.PI / 2;
  centralRoad.rotation.z = Math.PI / 2;
  centralRoad.position.set(0.6, 0.045, 2);
  centralRoad.receiveShadow = true;
  scene.add(centralRoad);

  // Paved walkways
  const walkTex = createTileWalkwayTexture(maxAnisotropy, 12, 3);
  disposableTextures.push(walkTex);
  const walkMat = new THREE.MeshStandardMaterial({
    map: walkTex,
    roughness: 0.84,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  disposableMaterials.push(walkMat);

  // Courtyard paving connecting Flagpole, #6, #7, #11
  const centralCourtyard = new THREE.Mesh(track(new THREE.PlaneGeometry(66, 7.0)), walkMat);
  centralCourtyard.rotation.x = -Math.PI / 2;
  centralCourtyard.position.set(-2, 0.035, -3.8);
  centralCourtyard.receiveShadow = true;
  scene.add(centralCourtyard);

  const kindergartenPath = new THREE.Mesh(track(new THREE.PlaneGeometry(6.5, 27)), walkMat);
  kindergartenPath.rotation.x = -Math.PI / 2;
  kindergartenPath.position.set(22.5, 0.035, 20.5);
  kindergartenPath.receiveShadow = true;
  scene.add(kindergartenPath);

  // Island South Boardwalk & Twin Ferry Terminal (ท่าที่ 1 & ท่าที่ 2)
  const boardwalk = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.16, 24)), mats.woodLight);
  boardwalk.position.set(-32, 0.04, 58);
  boardwalk.receiveShadow = true;
  scene.add(boardwalk);

  const terminalGroup = new THREE.Group();
  // Cross-pier concourse header linking Berth 1 (x = -40) and Berth 2 (x = -24)
  const concourseDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(23.5, 0.26, 5.4)),
    mats.woodLight,
  );
  concourseDeck.position.set(-32, -0.22, 72.2);
  concourseDeck.castShadow = true;
  concourseDeck.receiveShadow = true;
  terminalGroup.add(concourseDeck);

  const pilingGeo = track(new THREE.CylinderGeometry(0.18, 0.21, 2.5, 7));
  for (const cx of [-42, -36, -32, -28, -22]) {
    for (const cz of [70.2, 74.2]) {
      const p = new THREE.Mesh(pilingGeo, mats.woodDark);
      p.position.set(cx, -1.05, cz);
      p.castShadow = true;
      terminalGroup.add(p);
    }
  }
  scene.add(terminalGroup);

  const tagEnvClickable = (root: THREE.Object3D, id: string) => {
    root.userData.locationId = id;
    root.traverse((c) => {
      c.userData.locationId = id;
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    clickableRoots.push(root);
  };

  // Helper to build a Ferry Berth finger (ท่าที่ 1 / ท่าที่ 2) + its docked Ferry Boat
  const buildFerryBerthAndBoat = (spec: {
    id: 'ferry1' | 'ferry2';
    pierX: number;
    boatX: number;
    berthLabel: string;
    signColorHex: string;
    roofMat: THREE.Material;
    stripeMat: THREE.Material;
    gangwaySide: -1 | 1;
  }) => {
    const berthGroup = new THREE.Group();

    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.24, 19.5)), mats.woodLight);
    deck.position.set(spec.pierX, -0.22, 84.5);
    berthGroup.add(deck);

    for (const pz of [76.5, 81, 85.5, 90, 93.5]) {
      for (const ox of [-1.9, 1.9]) {
        const piling = new THREE.Mesh(pilingGeo, mats.woodDark);
        piling.position.set(spec.pierX + ox, -1.05, pz);
        berthGroup.add(piling);
      }
    }

    // Mooring bollards
    const bollardGeo = track(new THREE.CylinderGeometry(0.16, 0.2, 0.45, 7));
    for (const bz of [79, 85, 91]) {
      const bol = new THREE.Mesh(bollardGeo, mats.ironBlack);
      bol.position.set(spec.pierX + spec.gangwaySide * 1.85, 0.12, bz);
      berthGroup.add(bol);
    }

    // Covered passenger waiting shelter on the pier
    const shelterPostGeo = track(new THREE.CylinderGeometry(0.08, 0.09, 2.3, 7));
    for (const ox of [-1.5, 1.5]) {
      for (const oz of [77.5, 81.5]) {
        const sp = new THREE.Mesh(shelterPostGeo, mats.stuccoWhite);
        sp.position.set(spec.pierX + ox, 1.0, oz);
        berthGroup.add(sp);
      }
    }
    const shelterRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.8, 0.2, 5.2)),
      spec.roofMat,
    );
    shelterRoof.position.set(spec.pierX, 2.25, 79.5);
    berthGroup.add(shelterRoof);

    // Berth Signboard ("FERRY ท่าที่ 1" / "FERRY ท่าที่ 2")
    const signTex = createPierSignTexture(maxAnisotropy, spec.berthLabel, spec.signColorHex);
    disposableTextures.push(signTex);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: new THREE.Color(0xfef9c3),
      emissiveMap: signTex,
      emissiveIntensity: 0.25,
      roughness: 0.45,
    });
    disposableMaterials.push(signMat);

    const signBoard = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 1.4, 0.2)), mats.stuccoWhite);
    signBoard.position.set(spec.pierX, 3.25, 76.9);
    const signFaceFront = new THREE.Mesh(track(new THREE.PlaneGeometry(3.6, 1.25)), signMat);
    signFaceFront.position.set(spec.pierX, 3.25, 77.02);
    const signFaceBack = new THREE.Mesh(track(new THREE.PlaneGeometry(3.6, 1.25)), signMat);
    signFaceBack.rotation.y = Math.PI;
    signFaceBack.position.set(spec.pierX, 3.25, 76.78);
    berthGroup.add(signBoard, signFaceFront, signFaceBack);

    // Boarding gangway bridge from pier deck to ferry
    const gangway = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 0.12, 2.4)), mats.trimYellow);
    gangway.position.set(spec.pierX + spec.gangwaySide * 2.5, -0.02, 85.2);
    gangway.rotation.z = spec.gangwaySide * -0.06;
    berthGroup.add(gangway);

    // Pier-end warm lantern
    const pierPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 2.8, 8)), mats.ironBlack);
    pierPost.position.set(spec.pierX - spec.gangwaySide * 1.4, 1.25, 93.4);
    const pierBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 8, 8)), mats.lampBulb);
    pierBulb.position.set(spec.pierX - spec.gangwaySide * 1.4, 2.7, 93.4);
    const pierLight = new THREE.PointLight(0xffcf6e, 0, 22, 1.45);
    pierLight.position.set(spec.pierX - spec.gangwaySide * 1.4, 2.6, 93.4);
    streetLights.push(pierLight);
    berthGroup.add(pierPost, pierBulb, pierLight);

    tagEnvClickable(berthGroup, spec.id);
    scene.add(berthGroup);

    // --- Docked 2-Deck Low-Poly Ferry Boat ---
    const ferry = new THREE.Group();
    ferry.position.set(spec.boatX, -1.2, 85.5);

    // Main lower hull
    const lowerHull = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.6, 1.15, 11.4)),
      spec.roofMat,
    );
    lowerHull.position.y = 0.25;

    // Tapered bow & stern wedges
    const bow = new THREE.Mesh(track(new THREE.ConeGeometry(2.3, 2.8, 4)), spec.roofMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.0, 1.0, 0.36);
    bow.position.set(0, 0.28, 7.05);

    const stern = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 1.05, 1.4)), spec.roofMat);
    stern.position.set(0, 0.28, -6.3);

    // Crisp white main passenger deck cabin
    const mainCabin = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.1, 1.45, 9.2)),
      mats.stuccoWhite,
    );
    mainCabin.position.set(0, 1.5, -0.2);

    // Accent stripe band around ferry
    const stripeBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.72, 0.26, 11.5)),
      spec.stripeMat,
    );
    stripeBand.position.set(0, 0.72, 0);

    // Main deck glowing cabin windows on both sides
    const winGeo = track(new THREE.BoxGeometry(4.22, 0.52, 1.15));
    for (const wz of [-3.4, -1.6, 0.2, 2.0, 3.6]) {
      const w = new THREE.Mesh(winGeo, mats.windowGlow);
      w.position.set(0, 1.62, wz);
      ferry.add(w);
    }

    // Upper deck floor & railing
    const upperDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.3, 0.22, 9.6)),
      spec.roofMat,
    );
    upperDeck.position.set(0, 2.32, -0.3);

    // Captain's Bridge & upper passenger lounge
    const bridge = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.2, 1.15, 4.4)),
      mats.stuccoWhite,
    );
    bridge.position.set(0, 2.98, 1.2);
    const bridgeWin = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.3, 0.5, 3.6)),
      mats.windowGlow,
    );
    bridgeWin.position.set(0, 3.08, 1.35);
    const bridgeRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.5, 0.18, 4.7)),
      spec.roofMat,
    );
    bridgeRoof.position.set(0, 3.62, 1.2);

    // Smokestack funnel
    const funnel = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.32, 0.42, 1.2, 8)),
      spec.roofMat,
    );
    funnel.position.set(0, 3.0, -2.5);
    const funnelTop = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 8)),
      mats.ironBlack,
    );
    funnelTop.position.set(0, 3.62, -2.5);

    // Bow mast & warm deck navigation lights
    const mastPole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.07, 0.09, 1.5, 6)),
      mats.metalPole,
    );
    mastPole.position.set(0, 4.35, 2.2);
    const mastBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.18, 7, 7)), mats.lampBulb);
    mastBulb.position.set(0, 5.15, 2.2);

    // Lifebuoys on sides
    const buoyGeo = track(new THREE.TorusGeometry(0.24, 0.08, 6, 10));
    for (const side of [-1, 1]) {
      const buoy = new THREE.Mesh(buoyGeo, mats.trimRed);
      buoy.rotation.y = Math.PI / 2;
      buoy.position.set(side * 2.12, 1.45, -3.9);
      ferry.add(buoy);
    }

    ferry.add(
      lowerHull,
      bow,
      stern,
      mainCabin,
      stripeBand,
      upperDeck,
      bridge,
      bridgeWin,
      bridgeRoof,
      funnel,
      funnelTop,
      mastPole,
      mastBulb,
    );
    tagEnvClickable(ferry, spec.id);
    scene.add(ferry);
    ferryBoats.push(ferry);
  };

  const ferryRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.42,
    metalness: 0.08,
    flatShading: true,
  });
  const ferryGreenMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.42,
    metalness: 0.08,
    flatShading: true,
  });
  disposableMaterials.push(ferryRedMat, ferryGreenMat);

  buildFerryBerthAndBoat({
    id: 'ferry1',
    pierX: -40,
    boatX: -45.5,
    berthLabel: 'ท่าที่ 1',
    signColorHex: '#DC2626',
    roofMat: ferryRedMat,
    stripeMat: mats.trimYellow,
    gangwaySide: -1,
  });

  buildFerryBerthAndBoat({
    id: 'ferry2',
    pierX: -24,
    boatX: -18.5,
    berthLabel: 'ท่าที่ 2',
    signColorHex: '#16A34A',
    roofMat: ferryGreenMat,
    stripeMat: mats.trimYellow,
    gangwaySide: 1,
  });

  // =========================================================
  // 2B. DRIVING VEHICLES ON FRONT ISLAND ROAD (Toggleable!)
  // outerRoad runs East-West at Z = 42.5, X: -74..+74
  // =========================================================
  const vehiclesGroup = new THREE.Group();
  scene.add(vehiclesGroup);

  const wheelGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10));
  wheelGeo.rotateZ(Math.PI / 2);
  const headlightGeo = track(new THREE.BoxGeometry(0.24, 0.18, 0.1));
  const taillightGeo = track(new THREE.BoxGeometry(0.24, 0.16, 0.1));

  const vehicleSpecs: Array<{
    kind: 'bus' | 'sedan' | 'van';
    bodyMat: THREE.Material;
    x: number;
    z: number;
    dir: 1 | -1;
    speed: number;
  }> = [
    // Eastbound lane (+X, z = 44.3)
    { kind: 'bus', bodyMat: mats.trimYellow, x: -58, z: 44.3, dir: 1, speed: 7.4 },
    { kind: 'sedan', bodyMat: mats.trimBlue, x: -12, z: 44.3, dir: 1, speed: 9.2 },
    { kind: 'sedan', bodyMat: mats.trimGreen, x: 38, z: 44.3, dir: 1, speed: 8.4 },
    // Westbound lane (-X, z = 40.7)
    { kind: 'sedan', bodyMat: mats.trimRed, x: 56, z: 40.7, dir: -1, speed: 8.8 },
    { kind: 'van', bodyMat: mats.roofBrown, x: 10, z: 40.7, dir: -1, speed: 7.9 },
    { kind: 'sedan', bodyMat: mats.roofNavy, x: -42, z: 40.7, dir: -1, speed: 9.5 },
  ];

  for (const vs of vehicleSpecs) {
    const vg = new THREE.Group();
    const wheels: THREE.Mesh[] = [];

    const isBus = vs.kind === 'bus';
    const isVan = vs.kind === 'van';
    const bodyLen = isBus ? 4.4 : isVan ? 3.5 : 2.9;
    const bodyW = isBus ? 1.65 : 1.5;

    // Lower chassis body (facing +Z in local space, rotated by dir * PI/2)
    const chassis = new THREE.Mesh(
      track(new THREE.BoxGeometry(bodyW, isBus ? 1.15 : 0.65, bodyLen)),
      vs.bodyMat,
    );
    chassis.position.y = isBus ? 0.88 : 0.62;
    vg.add(chassis);

    // Upper cabin / roof
    const cabin = new THREE.Mesh(
      track(
        new THREE.BoxGeometry(
          bodyW - 0.14,
          isBus ? 0.65 : isVan ? 0.85 : 0.56,
          isBus ? bodyLen - 0.35 : isVan ? bodyLen - 0.55 : 1.55,
        ),
      ),
      isBus ? mats.trimYellow : isVan ? mats.stuccoWhite : vs.bodyMat,
    );
    cabin.position.set(0, isBus ? 1.62 : isVan ? 1.28 : 1.16, isBus ? -0.05 : -0.18);
    vg.add(cabin);

    // Cabin windows (glowing softly at night!)
    const glass = new THREE.Mesh(
      track(
        new THREE.BoxGeometry(
          bodyW - 0.08,
          isBus ? 0.45 : 0.4,
          isBus ? bodyLen - 0.55 : isVan ? bodyLen - 0.72 : 1.32,
        ),
      ),
      mats.windowGlow,
    );
    glass.position.set(0, isBus ? 1.58 : isVan ? 1.28 : 1.16, isBus ? -0.05 : -0.18);
    vg.add(glass);

    // Headlights (+Z front) & Taillights (-Z rear)
    for (const sx of [-bodyW * 0.32, bodyW * 0.32]) {
      const hl = new THREE.Mesh(headlightGeo, mats.lampBulb);
      hl.position.set(sx, 0.65, bodyLen / 2 + 0.03);
      const tl = new THREE.Mesh(taillightGeo, mats.trimRed);
      tl.position.set(sx, 0.65, -bodyLen / 2 - 0.03);
      vg.add(hl, tl);
    }

    // 4 Spinning Wheels
    const wheelZ = bodyLen * 0.31;
    for (const wx of [-bodyW * 0.48, bodyW * 0.48]) {
      for (const wz of [-wheelZ, wheelZ]) {
        const w = new THREE.Mesh(wheelGeo, mats.ironBlack);
        w.position.set(wx, 0.32, wz);
        vg.add(w);
        wheels.push(w);
      }
    }

    vg.position.set(vs.x, 0.04, vs.z);
    vg.rotation.y = vs.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    vg.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    vehiclesGroup.add(vg);
    roadVehicles.push({
      group: vg,
      wheels,
      x: vs.x,
      z: vs.z,
      dir: vs.dir,
      speed: vs.speed,
    });
  }

  // =========================================================
  // 3. PERIMETER WALLS & FENCES (Yellow Front/Sides, Black Back)
  // =========================================================
  const wallGroup = new THREE.Group();
  const addYellowWallSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 1.85, len)), mats.wallYellow);
    wall.position.set((x1 + x2) / 2, 0.925, (z1 + z2) / 2);
    wall.rotation.y = angle;
    wall.castShadow = true;
    wall.receiveShadow = true;

    const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.22, len)), mats.wallCapOrange);
    cap.position.set((x1 + x2) / 2, 1.92, (z1 + z2) / 2);
    cap.rotation.y = angle;
    wallGroup.add(wall, cap);

    const count = Math.max(2, Math.floor(len / 6));
    const pilGeo = track(new THREE.BoxGeometry(0.7, 2.25, 0.7));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const p = new THREE.Mesh(pilGeo, mats.wallCapOrange);
      p.position.set(x1 + dx * t, 1.125, z1 + dz * t);
      p.castShadow = true;
      wallGroup.add(p);
    }
  };

  // South wall split for Entrance Gate at x = -36 to -28
  addYellowWallSegment(-57, 36, -36, 36);
  addYellowWallSegment(-28, 36, 57, 36);
  // West wall
  addYellowWallSegment(-57, 36, -57, -36);
  // East wall
  addYellowWallSegment(57, 36, 57, -36);

  // North back black iron fence
  const backRailTop = new THREE.Mesh(track(new THREE.BoxGeometry(114, 0.14, 0.14)), mats.ironBlack);
  backRailTop.position.set(0, 1.9, -36);
  const backRailBot = new THREE.Mesh(track(new THREE.BoxGeometry(114, 0.35, 0.35)), mats.concrete);
  backRailBot.position.set(0, 0.175, -36);
  wallGroup.add(backRailTop, backRailBot);

  const postCount = 57;
  const postGeo = track(new THREE.BoxGeometry(0.1, 2.0, 0.1));
  const fencePosts = new THREE.InstancedMesh(postGeo, mats.ironBlack, postCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < postCount; i++) {
    dummy.position.set(-56 + i * 2, 1.0, -36);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    fencePosts.setMatrixAt(i, dummy.matrix);
  }
  fencePosts.instanceMatrix.needsUpdate = true;
  fencePosts.computeBoundingSphere();
  wallGroup.add(fencePosts);
  scene.add(wallGroup);

  // =========================================================
  // 4. CENTRAL FOUNTAIN (น้ำพุ) near East end of Central Road
  // =========================================================
  {
    const fGroup = new THREE.Group();
    fGroup.position.set(13, 0, -2.5);
    const rim = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.0, 0.28, 8, 18)),
      mats.stuccoWhite,
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.28;
    const pool = new THREE.Mesh(track(new THREE.CylinderGeometry(1.9, 1.9, 0.32, 18)), mats.water);
    pool.position.y = 0.24;
    const stem = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.32, 0.45, 1.4, 10)),
      mats.stuccoWhite,
    );
    stem.position.y = 0.8;
    const bowl = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.95, 0.45, 0.28, 12)),
      mats.stuccoWhite,
    );
    bowl.position.y = 1.45;
    fGroup.add(rim, pool, stem, bowl);

    const dropGeo = track(new THREE.SphereGeometry(0.14, 6, 6));
    for (let i = 0; i < 6; i++) {
      const drop = new THREE.Mesh(dropGeo, mats.water);
      const a = (i / 6) * Math.PI * 2;
      drop.position.set(Math.cos(a) * 0.45, 1.8, Math.sin(a) * 0.45);
      drop.userData.phase = i * 1.05;
      drop.userData.angle = a;
      fGroup.add(drop);
      fountainDrops.push(drop);
    }
    scene.add(fGroup);
  }

  // =========================================================
  // 5. STREET LAMPS (ไฟถนนสว่างตอนกลางคืน)
  // =========================================================
  const lampCoords: Array<[number, number, number]> = [
    [-46, 37.5, 0],
    [12, 37.5, 0],
    [-28.5, 28, -Math.PI / 2],
    [-28.5, 14, -Math.PI / 2],
    [-28, 5.5, 0],
    [-10, 5.5, 0],
    [8, 5.5, 0],
    [26, 5.5, 0],
    [22, 16, -Math.PI / 2],
    [34, -5, 0],
  ];

  const lampPoleGeo = track(new THREE.CylinderGeometry(0.08, 0.12, 4.2, 8));
  const lampArmGeo = track(new THREE.BoxGeometry(0.9, 0.1, 0.1));
  const lampBulbGeo = track(new THREE.SphereGeometry(0.26, 8, 8));

  lampCoords.forEach(([lx, lz, rot]) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    lg.rotation.y = rot;

    const pole = new THREE.Mesh(lampPoleGeo, mats.ironBlack);
    pole.position.y = 2.1;
    pole.castShadow = true;

    const arm = new THREE.Mesh(lampArmGeo, mats.ironBlack);
    arm.position.set(0.4, 4.15, 0);

    const bulb = new THREE.Mesh(lampBulbGeo, mats.lampBulb);
    bulb.position.set(0.75, 3.95, 0);

    lg.add(pole, arm, bulb);

    if (streetLights.length < 9) {
      const pt = new THREE.PointLight(0xffcf6e, 0, 20, 1.55);
      pt.position.set(0.75, 3.8, 0);
      lg.add(pt);
      streetLights.push(pt);
    }

    scene.add(lg);
  });

  // =========================================================
  // 6. INSTANCED LOW-POLY TREES, PINES & PALM TREES
  // =========================================================
  const treePositions: Array<[number, number, number]> = [
    // Behind North black fence
    [-52, -39, 1.2], [-42, -40, 1.1], [-32, -39, 1.25], [-20, -40, 1.15],
    [-8, -39, 1.2], [4, -40, 1.15], [16, -39, 1.3], [28, -40, 1.2],
    [38, -39, 1.15], [52, -39, 1.2],
    // Inside North-West & North-Central clear gaps
    [-53, -24, 1.15], [-43, -29, 1.05], [-33, -29, 1.0],
    [-11, -28, 0.95], [8, -28, 1.0],
    // West border clear areas
    [-53, -2, 1.0], [-53, 14, 1.05], [-53, 24, 1.0],
    // East border around Pond & Playground
    [53, -14, 1.15], [53, 6, 1.1], [53, 20, 1.2], [52, 31, 1.1],
    [25, 32, 1.0], [25, 9, 0.95],
    // Courtyard accent trees
    [-9, -11, 0.9], [13, -11, 0.9],
    // Football field North-West corner opposite Infirmary (ห้องพยาบาล)
    [-24.8, 9.8, 1.15], [-25.8, 13.0, 0.98], [-22.2, 8.2, 1.02],
    // Surrounding outer countryside trees
    [-74, 20, 1.4], [-76, -12, 1.5], [74, 18, 1.45], [76, -14, 1.35],
    [-40, 58, 1.3], [28, 56, 1.4], [66, 46, 1.3], [-68, -46, 1.5],
  ];

  const trunkGeo = track(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6));
  const crownGeo = track(new THREE.IcosahedronGeometry(1.75, 0));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, mats.treeTrunk, treePositions.length);
  const crownMat = mats.foliageGreen.clone();
  crownMat.color.setHex(0xffffff);
  disposableMaterials.push(crownMat);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length);
  crownInst.castShadow = true;
  crownInst.receiveShadow = true;

  const tintColor = new THREE.Color();
  const greenPalette = [0x15803d, 0x16a34a, 0x22a34a, 0x116530];

  treePositions.forEach(([tx, tz, sc], i) => {
    const jitterScale = sc * (0.9 + ((i * 37) % 20) * 0.01);
    dummy.position.set(tx, 1.1 * jitterScale, tz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(jitterScale, jitterScale, jitterScale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 3.1 * jitterScale, tz);
    dummy.scale.set(jitterScale * 1.08, jitterScale * 0.95, jitterScale * 1.08);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);

    tintColor.setHex(greenPalette[i % greenPalette.length]);
    crownInst.setColorAt(i, tintColor);
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  scene.add(trunkInst, crownInst);

  // Large multi-canopy shade trees surrounding the Pond (สระน้ำ)
  const bigPondTreePositions: Array<[number, number, number]> = [
    [28.2, 11.2, 1.25], // North-West of pond
    [27.6, 29.8, 1.32], // South-West of pond
    [31.2, 33.8, 1.22], // South edge west
    [47.2, 33.4, 1.35], // South-East of pond
    [51.5, 26.5, 1.38], // East-South-East of pond
    [51.8, 16.5, 1.28], // East of pond
    [49.8, 8.8, 1.24],  // North-East of pond
    [32.8, 7.6, 1.2],   // North-West near pond bank
  ];

  const bigTrunkGeo = track(new THREE.CylinderGeometry(0.42, 0.72, 3.2, 7));
  const bigCrownGeo = track(new THREE.IcosahedronGeometry(2.3, 0));
  const bigTrunkInst = new THREE.InstancedMesh(
    bigTrunkGeo,
    mats.treeTrunk,
    bigPondTreePositions.length,
  );
  bigTrunkInst.castShadow = true;
  bigTrunkInst.receiveShadow = true;

  // 3 canopy puffs per large tree for full lush shade
  const bigCrownInst = new THREE.InstancedMesh(
    bigCrownGeo,
    crownMat,
    bigPondTreePositions.length * 3,
  );
  bigCrownInst.castShadow = true;
  bigCrownInst.receiveShadow = true;

  bigPondTreePositions.forEach(([tx, tz, sc], i) => {
    const yaw = i * 1.15;
    dummy.position.set(tx, 1.6 * sc, tz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    bigTrunkInst.setMatrixAt(i, dummy.matrix);

    // Main central wide crown
    dummy.position.set(tx, 4.4 * sc, tz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(sc * 1.18, sc * 0.92, sc * 1.18);
    dummy.updateMatrix();
    bigCrownInst.setMatrixAt(i * 3, dummy.matrix);
    tintColor.setHex(greenPalette[i % greenPalette.length]);
    bigCrownInst.setColorAt(i * 3, tintColor);

    // Secondary side puff 1
    dummy.position.set(tx + Math.cos(yaw) * 1.35 * sc, 3.7 * sc, tz + Math.sin(yaw) * 1.35 * sc);
    dummy.rotation.set(0, yaw + 0.8, 0);
    dummy.scale.set(sc * 0.82, sc * 0.75, sc * 0.82);
    dummy.updateMatrix();
    bigCrownInst.setMatrixAt(i * 3 + 1, dummy.matrix);
    tintColor.setHex(greenPalette[(i + 1) % greenPalette.length]);
    bigCrownInst.setColorAt(i * 3 + 1, tintColor);

    // Secondary side puff 2
    dummy.position.set(
      tx + Math.cos(yaw + 2.3) * 1.25 * sc,
      3.9 * sc,
      tz + Math.sin(yaw + 2.3) * 1.25 * sc,
    );
    dummy.rotation.set(0, yaw + 1.9, 0);
    dummy.scale.set(sc * 0.78, sc * 0.72, sc * 0.78);
    dummy.updateMatrix();
    bigCrownInst.setMatrixAt(i * 3 + 2, dummy.matrix);
    tintColor.setHex(greenPalette[(i + 2) % greenPalette.length]);
    bigCrownInst.setColorAt(i * 3 + 2, tintColor);
  });

  bigTrunkInst.instanceMatrix.needsUpdate = true;
  bigCrownInst.instanceMatrix.needsUpdate = true;
  if (bigCrownInst.instanceColor) bigCrownInst.instanceColor.needsUpdate = true;
  bigTrunkInst.computeBoundingSphere();
  bigCrownInst.computeBoundingSphere();
  scene.add(bigTrunkInst, bigCrownInst);

  // 3 Assorted-Color Trash Bins right at the football field NW corner opposite Infirmary
  {
    const binGroup = new THREE.Group();
    binGroup.position.set(-27.5, 0, 7.6);

    const binPad = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.35, 0.14, 3.65)),
      mats.concrete,
    );
    binPad.position.y = 0.07;
    binPad.receiveShadow = true;
    binPad.castShadow = true;
    binGroup.add(binPad);

    const binBodyGeo = track(new THREE.BoxGeometry(0.82, 1.26, 0.82));
    const binLidGeo = track(new THREE.CylinderGeometry(0.35, 0.5, 0.36, 4));
    binLidGeo.rotateY(Math.PI / 4);
    const binSlotGeo = track(new THREE.BoxGeometry(0.1, 0.22, 0.48));

    const binColors = [mats.trimGreen, mats.trimYellow, mats.trimBlue];
    const binZs = [-1.08, 0, 1.08];

    binColors.forEach((binMat, idx) => {
      const bz = binZs[idx];
      const body = new THREE.Mesh(binBodyGeo, binMat);
      body.position.set(0, 0.77, bz);
      body.castShadow = true;
      body.receiveShadow = true;

      const lid = new THREE.Mesh(binLidGeo, binMat);
      lid.position.set(0, 1.58, bz);
      lid.castShadow = true;

      const slot = new THREE.Mesh(binSlotGeo, mats.ironBlack);
      slot.position.set(-0.4, 1.2, bz);

      binGroup.add(body, lid, slot);
    });

    scene.add(binGroup);
  }

  // Pine trees near Teacher House (#15) & North-East park
  const pinePositions: Array<[number, number, number]> = [
    [37, -31, 1.05], [52, -31, 1.15], [53, -21, 1.1],
    [38, -17, 1.0], [49, -15, 1.15], [52, -6, 1.0],
  ];

  const pineTrunkInst = new THREE.InstancedMesh(trunkGeo, mats.treeTrunk, pinePositions.length);
  const pineConeGeo = track(new THREE.ConeGeometry(1.5, 4.2, 6));
  const pineConeInst = new THREE.InstancedMesh(pineConeGeo, mats.pineGreen, pinePositions.length);
  pineConeInst.castShadow = true;

  pinePositions.forEach(([px, pz, sc], i) => {
    dummy.position.set(px, 1.0 * sc, pz);
    dummy.rotation.set(0, i * 0.5, 0);
    dummy.scale.set(sc * 0.85, sc, sc * 0.85);
    dummy.updateMatrix();
    pineTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 3.6 * sc, pz);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    pineConeInst.setMatrixAt(i, dummy.matrix);
  });
  pineTrunkInst.instanceMatrix.needsUpdate = true;
  pineConeInst.instanceMatrix.needsUpdate = true;
  pineTrunkInst.computeBoundingSphere();
  pineConeInst.computeBoundingSphere();
  scene.add(pineTrunkInst, pineConeInst);

  // Palm trees near Pond, Kindergarten & Island Beach Coastline
  const palmPositions: Array<[number, number, number]> = [
    [25, 26, 0],
    [26, 15, 0],
    [51, 13, 0],
    [-68, 54, -0.35],
    [-10, 66, -0.35],
    [48, 60, -0.35],
    [84, 32, -0.35],
    [88, -14, -0.35],
    [-85, 24, -0.35],
    [-86, -16, -0.35],
    [-46, -54, -0.35],
    [16, -56, -0.35],
    [68, -46, -0.35],
  ];
  const palmTrunkGeo = track(new THREE.CylinderGeometry(0.16, 0.28, 4.4, 7));
  const palmFrondGeo = track(new THREE.ConeGeometry(1.6, 0.5, 5));
  for (const [px, pz, py] of palmPositions) {
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    const trunk = new THREE.Mesh(palmTrunkGeo, mats.woodLight);
    trunk.position.y = 2.2;
    trunk.rotation.z = 0.06;
    trunk.castShadow = true;
    pg.add(trunk);

    for (let f = 0; f < 5; f++) {
      const frond = new THREE.Mesh(palmFrondGeo, mats.foliageGreen);
      const a = (f / 5) * Math.PI * 2;
      frond.position.set(Math.cos(a) * 0.9, 4.3, Math.sin(a) * 0.9);
      frond.rotation.z = -Math.cos(a) * 0.55;
      frond.rotation.x = Math.sin(a) * 0.55;
      frond.scale.set(0.7, 0.7, 1.3);
      pg.add(frond);
    }
    scene.add(pg);
  }

  // Coastal Shoreline Boulders (InstancedMesh)
  const boulderCoords: Array<[number, number, number]> = [
    [-96, 16, 1.8], [-98, -8, 2.2], [-86, -42, 1.6], [-22, -67, 2.1],
    [40, -64, 1.9], [96, -24, 2.0], [98, 20, 1.7], [76, 56, 2.3],
    [12, 72, 1.8], [-58, 66, 2.0],
  ];
  const boulderGeo = track(new THREE.DodecahedronGeometry(1.3, 0));
  const boulderInst = new THREE.InstancedMesh(boulderGeo, mats.rock, boulderCoords.length);
  boulderInst.castShadow = true;
  boulderInst.receiveShadow = true;
  boulderCoords.forEach(([bx, bz, sc], i) => {
    dummy.position.set(bx, -0.75, bz);
    dummy.rotation.set(i * 0.4, i * 1.1, 0);
    dummy.scale.set(sc * 1.2, sc * 0.65, sc);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(i, dummy.matrix);
  });
  boulderInst.instanceMatrix.needsUpdate = true;
  boulderInst.computeBoundingSphere();
  scene.add(boulderInst);

  // Surrounding Small Tropical Islets in the Sea
  const islets: Array<{ x: number; z: number; r: number }> = [
    { x: -138, z: -72, r: 13 },
    { x: 142, z: -66, r: 15 },
    { x: 136, z: 82, r: 12 },
    { x: -130, z: 92, r: 14 },
  ];
  for (const isl of islets) {
    const ig = new THREE.Group();
    ig.position.set(isl.x, 0, isl.z);

    const reef = new THREE.Mesh(
      track(new THREE.CylinderGeometry(isl.r + 5, isl.r + 6, 0.25, 10)),
      mats.seaShallow,
    );
    reef.position.y = -1.26;
    const sand = new THREE.Mesh(
      track(new THREE.CylinderGeometry(isl.r, isl.r + 2.2, 0.9, 10)),
      mats.beachSand,
    );
    sand.position.y = -0.95;
    const grass = new THREE.Mesh(
      track(new THREE.CylinderGeometry(isl.r * 0.62, isl.r * 0.78, 0.9, 9)),
      mats.grassMain,
    );
    grass.position.y = -0.35;
    ig.add(reef, sand, grass);

    // 2 cute palms on each mini islet
    for (const [ox, oz] of [[-isl.r * 0.22, -isl.r * 0.15], [isl.r * 0.2, isl.r * 0.18]]) {
      const pg = new THREE.Group();
      pg.position.set(ox, 0.05, oz);
      const t = new THREE.Mesh(palmTrunkGeo, mats.woodLight);
      t.position.y = 2.0;
      t.rotation.z = ox > 0 ? -0.1 : 0.1;
      pg.add(t);
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(palmFrondGeo, mats.foliageGreen);
        const a = (f / 5) * Math.PI * 2;
        frond.position.set(Math.cos(a) * 0.85, 4.0, Math.sin(a) * 0.85);
        frond.rotation.z = -Math.cos(a) * 0.55;
        frond.rotation.x = Math.sin(a) * 0.55;
        frond.scale.set(0.65, 0.65, 1.2);
        pg.add(frond);
      }
      ig.add(pg);
    }
    scene.add(ig);
  }

  // =========================================================
  // 7. SKY CELESTIALS (Clouds, Sun, Moon, Stars)
  // =========================================================
  const cloudPuffGeo = track(new THREE.IcosahedronGeometry(2.2, 0));
  const cloudCoords: Array<[number, number, number, number]> = [
    [-38, 34, -22, 1.2],
    [12, 38, -28, 1.4],
    [45, 33, 8, 1.0],
    [-25, 36, 22, 1.1],
  ];
  for (const [cx, cy, cz, sc] of cloudCoords) {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(sc);
    const p1 = new THREE.Mesh(cloudPuffGeo, mats.cloudWhite);
    const p2 = new THREE.Mesh(cloudPuffGeo, mats.cloudWhite);
    p2.position.set(1.8, -0.3, 0.3);
    p2.scale.setScalar(0.78);
    const p3 = new THREE.Mesh(cloudPuffGeo, mats.cloudWhite);
    p3.position.set(-1.7, -0.4, -0.2);
    p3.scale.setScalar(0.72);
    cg.add(p1, p2, p3);
    scene.add(cg);
    clouds.push(cg);
  }

  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  disposableMaterials.push(sunMat);
  const sunMesh = new THREE.Mesh(track(new THREE.IcosahedronGeometry(3.8, 1)), sunMat);
  sunMesh.position.set(55, 62, -45);
  scene.add(sunMesh);

  const moonGroup = new THREE.Group();
  const moonMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  disposableMaterials.push(moonMat);
  const moonBall = new THREE.Mesh(track(new THREE.IcosahedronGeometry(2.9, 1)), moonMat);
  moonGroup.add(moonBall);
  moonGroup.position.set(-55, 58, -45);
  moonGroup.visible = false;
  scene.add(moonGroup);

  const starCount = 180;
  const starGeo = track(new THREE.OctahedronGeometry(0.32, 0));
  const starsMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
  });
  disposableMaterials.push(starsMaterial);

  const starsMesh = new THREE.InstancedMesh(starGeo, starsMaterial, starCount);
  for (let i = 0; i < starCount; i++) {
    const theta = ((i * 137.5) % 360) * (Math.PI / 180);
    const phi = 0.18 + ((i * 29) % 100) * 0.006;
    const rad = 135;
    dummy.position.set(
      Math.cos(theta) * Math.cos(phi) * rad,
      Math.sin(phi) * rad + 10,
      Math.sin(theta) * Math.cos(phi) * rad,
    );
    const s = 0.6 + (i % 5) * 0.25;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    starsMesh.setMatrixAt(i, dummy.matrix);
  }
  starsMesh.instanceMatrix.needsUpdate = true;
  starsMesh.computeBoundingSphere();
  starsMesh.frustumCulled = false;
  scene.add(starsMesh);

  // =========================================================
  // 8. RAINY SEASON FX (Raindrops, Puddles, Ripples, Storm Clouds)
  // =========================================================
  const stormClouds: THREE.Group[] = [];
  const stormCloudCoords: Array<[number, number, number, number]> = [
    [-12, 33, -8, 1.45],
    [28, 35, -18, 1.35],
    [-44, 31, 12, 1.3],
    [16, 32, 24, 1.4],
  ];
  for (const [cx, cy, cz, sc] of stormCloudCoords) {
    const scg = new THREE.Group();
    scg.position.set(cx, cy, cz);
    scg.scale.setScalar(0.01);
    scg.userData.baseScale = sc;
    scg.visible = false;

    const p1 = new THREE.Mesh(cloudPuffGeo, mats.cloudWhite);
    const p2 = new THREE.Mesh(cloudPuffGeo, mats.cloudWhite);
    p2.position.set(2.0, -0.35, 0.4);
    p2.scale.setScalar(0.84);
    const p3 = new THREE.Mesh(cloudPuffGeo, mats.cloudWhite);
    p3.position.set(-1.9, -0.35, -0.3);
    p3.scale.setScalar(0.78);
    const p4 = new THREE.Mesh(cloudPuffGeo, mats.cloudWhite);
    p4.position.set(0.3, -0.5, 1.6);
    p4.scale.setScalar(0.68);
    scg.add(p1, p2, p3, p4);
    scene.add(scg);
    clouds.push(scg);
    stormClouds.push(scg);
  }

  // Slanted low-poly raindrop streaks (InstancedMesh)
  const rainCount = 900;
  const rainGeo = track(new THREE.BoxGeometry(0.042, 1.55, 0.042));
  rainGeo.rotateZ(-0.11); // Gentle diagonal tropical rain slant
  const rainMesh = new THREE.InstancedMesh(rainGeo, mats.rainDrop, rainCount);
  rainMesh.frustumCulled = false;
  rainMesh.visible = false;

  const rainX = new Float32Array(rainCount);
  const rainY = new Float32Array(rainCount);
  const rainZ = new Float32Array(rainCount);
  const rainSpeed = new Float32Array(rainCount);

  for (let i = 0; i < rainCount; i++) {
    // Deterministic well-distributed pseudo-random placement over island
    const rx = (((i * 73.13) % 190) - 95) + ((i % 7) - 3) * 0.45;
    const ry = ((i * 31.7) % 56);
    const rz = (((i * 119.3) % 164) - 72) + ((i % 5) - 2) * 0.45;
    rainX[i] = rx;
    rainY[i] = ry;
    rainZ[i] = rz;
    rainSpeed[i] = 40 + (i % 9) * 2.4;

    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 0.8 + (i % 4) * 0.16, 1);
    dummy.updateMatrix();
    rainMesh.setMatrixAt(i, dummy.matrix);
  }
  rainMesh.instanceMatrix.needsUpdate = true;
  scene.add(rainMesh);

  // Glossy rain puddles on roads, walkways, courtyard & basketball side
  const rainPuddleGroup = new THREE.Group();
  rainPuddleGroup.visible = false;
  const puddleGeo = track(new THREE.CircleGeometry(1, 9));
  puddleGeo.rotateX(-Math.PI / 2);

  const puddleSpecs: Array<[number, number, number, number, number]> = [
    // [x, z, radiusX, radiusZ, rotY]
    [-48, 42.5, 2.4, 1.4, 0.2],
    [-16, 42.0, 2.8, 1.6, -0.15],
    [18, 43.0, 2.5, 1.5, 0.3],
    [46, 42.2, 2.2, 1.3, -0.25],
    [-32.2, 31, 1.5, 2.3, 0.1],
    [-31.8, 16, 1.6, 2.5, -0.1],
    [-25, 2.2, 2.6, 1.4, 0.15],
    [-10, 1.8, 2.9, 1.5, -0.12],
    [6, 2.2, 2.5, 1.4, 0.22],
    [24, 1.9, 2.7, 1.5, -0.18],
    [-26, -3.8, 2.4, 1.7, 0.35],
    [-14, -4.0, 2.6, 1.8, -0.2],
    [1, -3.6, 2.8, 1.6, 0.1],
    [17, -4.1, 2.3, 1.5, -0.3],
    [22.5, 14, 1.5, 2.2, 0.12],
    [22.6, 26, 1.6, 2.4, -0.15],
    [-32, 54, 1.4, 2.0, 0.08],
    [35, -3, 2.2, 1.5, 0.4],
  ];

  for (const [px, pz, sx, sz, ry] of puddleSpecs) {
    const puddle = new THREE.Mesh(puddleGeo, mats.rainPuddle);
    puddle.position.set(px, 0.068, pz);
    puddle.scale.set(sx, 1, sz);
    puddle.rotation.y = ry;
    rainPuddleGroup.add(puddle);
  }
  scene.add(rainPuddleGroup);

  // Animated expanding splash ripple rings across roads, pitch & pond
  const rippleGeo = track(new THREE.RingGeometry(0.24, 0.34, 10));
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleCoords: Array<[number, number, number]> = [
    // On roads & puddles
    [-48, 0.075, 42.5], [-16, 0.075, 42.0], [18, 0.075, 43.0], [46, 0.075, 42.2],
    [-32.2, 0.075, 31], [-31.8, 0.075, 16], [-25, 0.075, 2.2], [-10, 0.075, 1.8],
    [6, 0.075, 2.2], [24, 0.075, 1.9], [-26, 0.075, -3.8], [-14, 0.075, -4.0],
    [1, 0.075, -3.6], [17, 0.075, -4.1], [22.5, 0.075, 14], [22.6, 0.075, 26],
    // On football field turf
    [-16, 0.09, 20], [-9, 0.09, 22], [-2, 0.09, 24], [-13, 0.09, 26], [-5, 0.09, 18],
    // On basketball court & courtyard
    [21, 0.14, -10], [27, 0.14, -10], [13, 0.42, -2.5],
    // On pond surface
    [36, 0.25, 18], [41, 0.25, 20], [38, 0.25, 23], [42, 0.25, 24], [35, 0.25, 22],
    // On sea lagoon
    [-55, -1.08, 72], [-15, -1.08, 76], [28, -1.08, 70], [65, -1.08, 60],
    [-75, -1.08, 30], [82, -1.08, 12], [-72, -1.08, -28], [68, -1.08, -42],
  ];
  const rippleCount = rippleCoords.length;
  const rainRippleMesh = new THREE.InstancedMesh(rippleGeo, mats.rainRipple, rippleCount);
  rainRippleMesh.frustumCulled = false;
  rainRippleMesh.visible = false;

  const rainRippleX = new Float32Array(rippleCount);
  const rainRippleY = new Float32Array(rippleCount);
  const rainRippleZ = new Float32Array(rippleCount);
  const rainRipplePhase = new Float32Array(rippleCount);

  rippleCoords.forEach(([rx, ry, rz], i) => {
    rainRippleX[i] = rx;
    rainRippleY[i] = ry;
    rainRippleZ[i] = rz;
    rainRipplePhase[i] = (i * 0.37) % 1.0;

    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.01);
    dummy.updateMatrix();
    rainRippleMesh.setMatrixAt(i, dummy.matrix);
  });
  rainRippleMesh.instanceMatrix.needsUpdate = true;
  scene.add(rainRippleMesh);

  return {
    streetLights,
    fountainDrops,
    clouds,
    stormClouds,
    rainMesh,
    rainX,
    rainY,
    rainZ,
    rainSpeed,
    rainPuddleGroup,
    rainRippleMesh,
    rainRippleX,
    rainRippleY,
    rainRippleZ,
    rainRipplePhase,
    seaFoamMesh,
    ferryBoats,
    vehiclesGroup,
    roadVehicles,
    clickableRoots,
    sunMesh,
    moonMesh: moonGroup,
    starsMesh,
    starsMaterial,
    disposableGeometries,
    disposableTextures,
    disposableMaterials,
  };
}
