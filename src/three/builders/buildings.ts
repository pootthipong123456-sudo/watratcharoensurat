import * as THREE from 'three';
import type { CampusMaterials } from '../materials';
import {
  createBasketballCourtTexture,
  createFootballFieldTexture,
  createThaiFlagTexture,
} from '../textures';

export interface PondSwimmer {
  group: THREE.Group;
  tail: THREE.Object3D;
  cx: number;
  cz: number;
  rx: number;
  rz: number;
  baseY: number;
  speed: number;
  phase: number;
  dir: 1 | -1;
  wiggleSpeed: number;
  bobAmp: number;
}

export interface AnimatedCampusParts {
  flagGeometry: THREE.PlaneGeometry;
  flagBasePositions: Float32Array;
  carouselGroup: THREE.Group;
  pondSwimmers: PondSwimmer[];
  buildingLights: THREE.PointLight[];
  clickableRoots: THREE.Object3D[];
  disposableGeometries: THREE.BufferGeometry[];
  disposableTextures: THREE.Texture[];
  disposableMaterials: THREE.Material[];
}

function tagClickable(root: THREE.Object3D, locationId: string) {
  root.userData.locationId = locationId;
  root.traverse((child) => {
    child.userData.locationId = locationId;
    if ((child as THREE.Mesh).isMesh && !child.userData.noShadow) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createGableRoof(
  width: number,
  height: number,
  depth: number,
  material: THREE.Material,
  disposables: THREE.BufferGeometry[],
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    steps: 1,
  });
  geo.translate(0, 0, -depth / 2);
  disposables.push(geo);

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createWindowUnit(
  w: number,
  h: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  disposables: THREE.BufferGeometry[],
  beamMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const frameGeo = new THREE.BoxGeometry(w, h, 0.16);
  const glassGeo = new THREE.BoxGeometry(w - 0.18, h - 0.18, 0.2);
  disposables.push(frameGeo, glassGeo);

  const frame = new THREE.Mesh(frameGeo, frameMat);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  g.add(frame, glass);

  if (beamMat) {
    const beamLen = 2.6;
    const beamGeo = new THREE.CylinderGeometry(w * 0.42, w * 1.05, beamLen, 4, 1, true);
    beamGeo.rotateY(Math.PI / 4);
    beamGeo.scale(1.0, 1.0, 0.55);
    beamGeo.translate(0, -beamLen / 2, 0);
    beamGeo.rotateX(-(Math.PI / 2 - 0.36));
    disposables.push(beamGeo);

    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(0, -0.05, 0.12);
    beam.userData.noShadow = true;
    beam.castShadow = false;
    beam.receiveShadow = false;
    g.add(beam);
  }

  return g;
}

export function buildAllCampusBuildings(
  scene: THREE.Scene,
  mats: CampusMaterials,
  maxAnisotropy: number,
): AnimatedCampusParts {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableTextures: THREE.Texture[] = [];
  const disposableMaterials: THREE.Material[] = [];
  const buildingLights: THREE.PointLight[] = [];
  const pondSwimmers: PondSwimmer[] = [];
  const clickableRoots: THREE.Object3D[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };

  // =========================================================
  // 0. ENTRANCE GATE & SCHOOL SIGN (South Front at x=-32 road)
  // =========================================================
  {
    const gateGroup = new THREE.Group();
    gateGroup.position.set(-26, 0, 36);

    // Archway pillars centered over Entrance Road (world x = -32 -> local x = -6)
    const archX = -6;
    const pillarGeo = track(new THREE.BoxGeometry(0.9, 5.2, 0.9));
    const capGeo = track(new THREE.BoxGeometry(1.25, 0.45, 1.25));

    for (const side of [-3.6, 3.6]) {
      const p = new THREE.Mesh(pillarGeo, mats.woodDark);
      p.position.set(archX + side, 2.6, 0);
      const c = new THREE.Mesh(capGeo, mats.roofBrown);
      c.position.set(archX + side, 5.3, 0);
      gateGroup.add(p, c);
    }

    const beamGeo = track(new THREE.BoxGeometry(8.6, 1.3, 0.75));
    const beam = new THREE.Mesh(beamGeo, mats.woodDark);
    beam.position.set(archX, 5.2, 0);
    gateGroup.add(beam);

    const archRoof = createGableRoof(9.2, 1.1, 1.4, mats.roofBrown, disposableGeometries);
    archRoof.position.set(archX, 5.85, 0);
    gateGroup.add(archRoof);

    const bannerGeo = track(new THREE.PlaneGeometry(7.2, 1.05));
    const bannerFront = new THREE.Mesh(bannerGeo, mats.gateBannerFace);
    bannerFront.position.set(archX, 5.2, 0.4);
    const bannerBack = new THREE.Mesh(bannerGeo, mats.gateBannerFace);
    bannerBack.rotation.y = Math.PI;
    bannerBack.position.set(archX, 5.2, -0.4);
    gateGroup.add(bannerFront, bannerBack);

    // Gate archway pillar lanterns & banner spotlight
    const gateLanternBaseGeo = track(new THREE.BoxGeometry(0.45, 0.14, 0.45));
    const gateLanternBulbGeo = track(new THREE.SphereGeometry(0.24, 8, 8));
    const gateLanternCapGeo = track(new THREE.ConeGeometry(0.36, 0.28, 4));
    for (const side of [-3.6, 3.6]) {
      const lb = new THREE.Mesh(gateLanternBaseGeo, mats.ironBlack);
      lb.position.set(archX + side, 5.58, 0);
      const lBulb = new THREE.Mesh(gateLanternBulbGeo, mats.lampBulb);
      lBulb.position.set(archX + side, 5.82, 0);
      const lCap = new THREE.Mesh(gateLanternCapGeo, mats.ironBlack);
      lCap.rotation.y = Math.PI / 4;
      lCap.position.set(archX + side, 6.08, 0);
      gateGroup.add(lb, lBulb, lCap);
    }
    const gateLight = new THREE.PointLight(0xffe082, 0, 18, 1.35);
    gateLight.position.set(archX, 5.0, 1.6);
    gateGroup.add(gateLight);
    buildingLights.push(gateLight);

    // Open iron gate wings
    const wingGeo = track(new THREE.BoxGeometry(2.6, 2.0, 0.14));
    const leftWing = new THREE.Mesh(wingGeo, mats.ironBlack);
    leftWing.position.set(archX - 2.6, 1.05, -1.2);
    leftWing.rotation.y = Math.PI / 3;
    const rightWing = new THREE.Mesh(wingGeo, mats.ironBlack);
    rightWing.position.set(archX + 2.6, 1.05, -1.2);
    rightWing.rotation.y = -Math.PI / 3;
    gateGroup.add(leftWing, rightWing);

    // School Name Signboard along front wall to the right of gate (world x ~ -20)
    const signBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(11.0, 0.8, 0.9)),
      mats.wallYellow,
    );
    signBase.position.set(5.5, 0.4, 0.2);
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(10.4, 3.1, 0.45)),
      mats.stuccoWhite,
    );
    signBoard.position.set(5.5, 2.35, 0.2);
    const signFaceGeo = track(new THREE.PlaneGeometry(10.0, 2.9));
    const signFace = new THREE.Mesh(signFaceGeo, mats.schoolSignFace);
    signFace.position.set(5.5, 2.35, 0.46);
    const signFaceBack = new THREE.Mesh(signFaceGeo, mats.schoolSignFace);
    signFaceBack.rotation.y = Math.PI;
    signFaceBack.position.set(5.5, 2.35, -0.06);
    gateGroup.add(signBase, signBoard, signFace, signFaceBack);

    // Top mounted spotlights, warm LED bar & downward wash beams on School Signboard
    const signTopBar = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.6, 0.1, 0.18)),
      mats.classroomStrip,
    );
    signTopBar.position.set(5.5, 3.94, 0.48);
    gateGroup.add(signTopBar);

    const spotArmGeo = track(new THREE.BoxGeometry(0.1, 0.1, 0.55));
    const spotHoodGeo = track(new THREE.CylinderGeometry(0.16, 0.22, 0.24, 8));
    const spotBulbGeo = track(new THREE.SphereGeometry(0.14, 8, 8));
    const spotBeamGeo = track(new THREE.CylinderGeometry(0.24, 1.35, 2.5, 4, 1, true));
    spotBeamGeo.rotateY(Math.PI / 4);

    for (const sx of [2.1, 5.5, 8.9]) {
      // Front spotlight arm & hood
      const arm = new THREE.Mesh(spotArmGeo, mats.ironBlack);
      arm.position.set(sx, 4.02, 0.65);
      const hood = new THREE.Mesh(spotHoodGeo, mats.ironBlack);
      hood.rotation.x = 0.28;
      hood.position.set(sx, 3.95, 0.9);
      const sBulb = new THREE.Mesh(spotBulbGeo, mats.lampBulb);
      sBulb.position.set(sx, 3.83, 0.87);

      const sBeam = new THREE.Mesh(spotBeamGeo, mats.windowBeam);
      sBeam.position.set(sx, 2.58, 0.72);
      sBeam.rotation.x = -0.14;
      sBeam.userData.noShadow = true;
      sBeam.castShadow = false;
      sBeam.receiveShadow = false;
      gateGroup.add(arm, hood, sBulb, sBeam);
    }

    // Low-profile side corner uplight lamps beside sign base (never obstructs text)
    const uplightBaseGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 0.3, 8));
    const uplightBulbGeo = track(new THREE.SphereGeometry(0.16, 8, 8));
    for (const ux of [0.35, 10.65]) {
      const uBase = new THREE.Mesh(uplightBaseGeo, mats.ironBlack);
      uBase.position.set(ux, 0.95, 0.52);
      const uBulb = new THREE.Mesh(uplightBulbGeo, mats.lampBulb);
      uBulb.position.set(ux, 1.15, 0.52);
      gateGroup.add(uBase, uBulb);
    }

    const signLightLeft = new THREE.PointLight(0xffe69c, 0, 18, 1.35);
    signLightLeft.position.set(3.0, 3.9, 1.9);
    const signLightRight = new THREE.PointLight(0xffe69c, 0, 18, 1.35);
    signLightRight.position.set(8.0, 3.9, 1.9);
    const signLightBack = new THREE.PointLight(0xffe69c, 0, 14, 1.45);
    signLightBack.position.set(5.5, 3.6, -1.4);
    gateGroup.add(signLightLeft, signLightRight, signLightBack);
    buildingLights.push(signLightLeft, signLightRight, signLightBack);

    tagClickable(gateGroup, 'gate');
    scene.add(gateGroup);
    clickableRoots.push(gateGroup);
  }

  // =========================================================
  // 1. ศาลารอรถ (Waiting Pavilion - Bottom-left of Entrance)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(-42, 0, 30);

    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.25, 4.4)), mats.concrete);
    deck.position.y = 0.125;
    g.add(deck);

    const postGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 2.8, 8));
    for (const px of [-2.1, 2.1]) {
      for (const pz of [-1.7, 1.7]) {
        const post = new THREE.Mesh(postGeo, mats.stuccoWhite);
        post.position.set(px, 1.65, pz);
        g.add(post);
      }
    }

    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(4.2, 1.8, 4)), mats.roofRoyalBlue);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.9;
    g.add(roof);

    const benchGeo = track(new THREE.BoxGeometry(3.2, 0.25, 0.65));
    const b1 = new THREE.Mesh(benchGeo, mats.woodLight);
    b1.position.set(0, 0.65, -0.9);
    const b2 = new THREE.Mesh(benchGeo, mats.woodLight);
    b2.position.set(0, 0.65, 0.9);
    g.add(b1, b2);

    // Ceiling lamp strip + warm glowing pillar lanterns on front posts
    const ceilingLamp = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.6, 0.14, 1.2)),
      mats.classroomStrip,
    );
    ceilingLamp.position.set(0, 2.98, 0);
    g.add(ceilingLamp);

    const lanternArmGeo = track(new THREE.BoxGeometry(0.14, 0.1, 0.32));
    const lanternGlobeGeo = track(new THREE.SphereGeometry(0.22, 8, 8));
    for (const px of [-2.1, 2.1]) {
      const arm = new THREE.Mesh(lanternArmGeo, mats.ironBlack);
      arm.position.set(px, 2.45, 1.88);
      const globe = new THREE.Mesh(lanternGlobeGeo, mats.lampBulb);
      globe.position.set(px, 2.28, 2.0);
      g.add(arm, globe);
    }

    // Soft warm glow cone shining downward inside & out of the pavilion
    const pavilionBeamGeo = track(new THREE.CylinderGeometry(1.1, 2.6, 2.7, 4, 1, true));
    pavilionBeamGeo.rotateY(Math.PI / 4);
    const pavilionBeam = new THREE.Mesh(pavilionBeamGeo, mats.windowBeam);
    pavilionBeam.position.set(0, 1.62, 0.15);
    pavilionBeam.userData.noShadow = true;
    pavilionBeam.castShadow = false;
    pavilionBeam.receiveShadow = false;
    g.add(pavilionBeam);

    const light = new THREE.PointLight(0xffd875, 0, 20, 1.35);
    light.position.set(0, 2.5, 0.4);
    const frontLight = new THREE.PointLight(0xffe082, 0, 16, 1.4);
    frontLight.position.set(0, 2.3, 2.4);
    g.add(light, frontLight);
    buildingLights.push(light, frontLight);

    tagClickable(g, 'b1');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 2. โรงเรือนปลูกผัก (Vertical North-South in Bottom-Left)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(-51.5, 0, 29.5);
    g.rotation.y = Math.PI / 2;

    const base = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.3, 4.0)), mats.concrete);
    base.position.y = 0.15;
    g.add(base);

    const glassBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 2.1, 3.8)),
      mats.glassGreenhouse,
    );
    glassBody.position.y = 1.35;
    g.add(glassBody);

    const ribGeo = track(new THREE.BoxGeometry(0.14, 2.2, 3.9));
    for (let x = -3.2; x <= 3.21; x += 1.6) {
      const rib = new THREE.Mesh(ribGeo, mats.stuccoWhite);
      rib.position.set(x, 1.35, 0);
      g.add(rib);
    }

    const roof = createGableRoof(4.1, 1.3, 7.0, mats.glassGreenhouse, disposableGeometries);
    roof.rotation.y = Math.PI / 2;
    roof.position.y = 2.4;
    g.add(roof);

    const bedGeo = track(new THREE.BoxGeometry(5.6, 0.45, 0.95));
    const vegGeo = track(new THREE.DodecahedronGeometry(0.32, 0));
    for (const pz of [-0.95, 0.95]) {
      const bed = new THREE.Mesh(bedGeo, mats.woodDark);
      bed.position.set(0, 0.52, pz);
      g.add(bed);
      for (let vx = -2.2; vx <= 2.21; vx += 0.9) {
        const veg = new THREE.Mesh(vegGeo, mats.foliageGreen);
        veg.position.set(vx, 0.9, pz);
        g.add(veg);
      }
    }

    const growLamp = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.2, 0.12, 0.35)),
      mats.classroomStrip,
    );
    growLamp.position.set(0, 2.35, 0);
    const ghLight = new THREE.PointLight(0xffe58f, 0, 14, 1.45);
    ghLight.position.set(0, 2.1, 0);
    g.add(growLamp, ghLight);
    buildingLights.push(ghLight);

    tagClickable(g, 'b2');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 3. อาคารเอนกประสงค์ (Multipurpose - West of Entrance Road)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(-43, 0, 19);

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(7.4, 0.3, 11.4)), mats.concrete);
    plinth.position.y = 0.15;
    g.add(plinth);

    const body = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 3.2, 10.4)), mats.stuccoCream);
    body.position.set(-0.3, 1.9, 0);
    g.add(body);

    const roof = createGableRoof(7.0, 1.9, 11.2, mats.roofBrown, disposableGeometries);
    roof.position.set(-0.3, 3.5, 0);
    g.add(roof);

    // Front porch pillars facing East (+X toward entrance road)
    const porchPostGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 2.8, 8));
    for (const pz of [-4.4, -1.5, 1.5, 4.4]) {
      const p = new THREE.Mesh(porchPostGeo, mats.stuccoWhite);
      p.position.set(3.05, 1.7, pz);
      g.add(p);
    }

    const doorGeo = track(new THREE.BoxGeometry(0.2, 2.1, 1.2));
    for (const dz of [-2.6, 2.6]) {
      const door = new THREE.Mesh(doorGeo, mats.trimYellow);
      door.position.set(2.72, 1.35, dz);
      g.add(door);
    }
    for (const wz of [-4.2, 0, 4.2]) {
      const win = createWindowUnit(1.1, 1.0, mats.trimYellow, mats.windowGlow, disposableGeometries, mats.windowBeam);
      win.rotation.y = Math.PI / 2;
      win.position.set(2.72, 2.0, wz);
      g.add(win);

      const backWin = createWindowUnit(1.1, 1.0, mats.trimYellow, mats.windowGlow, disposableGeometries, mats.windowBeam);
      backWin.rotation.y = -Math.PI / 2;
      backWin.position.set(-3.32, 2.0, wz);
      g.add(backWin);
    }

    // Porch ceiling classroom light strips
    const porchLightStripGeo = track(new THREE.BoxGeometry(0.38, 0.1, 1.4));
    for (const lz of [-3.0, 0, 3.0]) {
      const strip = new THREE.Mesh(porchLightStripGeo, mats.classroomStrip);
      strip.position.set(2.92, 3.25, lz);
      g.add(strip);
    }

    const light = new THREE.PointLight(0xffd97d, 0, 18, 1.45);
    light.position.set(3.8, 2.7, 0);
    g.add(light);
    buildingLights.push(light);

    tagClickable(g, 'b3');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 4. ห้องพยาบาล (Infirmary - North end of #3)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(-43, 0, 9.5);

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.3, 5.4)), mats.concrete);
    plinth.position.y = 0.15;
    g.add(plinth);

    const body = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 3.0, 4.6)), mats.stuccoWhite);
    body.position.set(-0.2, 1.8, 0);
    g.add(body);

    const roof = createGableRoof(6.8, 1.6, 5.2, mats.trimBlue, disposableGeometries);
    roof.position.set(-0.2, 3.3, 0);
    g.add(roof);

    // Red Cross emblem on East face
    const crossH = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.35, 1.0)), mats.trimRed);
    const crossV = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 1.0, 0.35)), mats.trimRed);
    crossH.position.set(2.84, 2.55, 0);
    crossV.position.set(2.84, 2.55, 0);
    g.add(crossH, crossV);

    const win = createWindowUnit(1.2, 1.0, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
    win.rotation.y = Math.PI / 2;
    win.position.set(2.82, 1.6, 1.3);
    const backWin = createWindowUnit(1.2, 1.0, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
    backWin.rotation.y = -Math.PI / 2;
    backWin.position.set(-3.22, 1.6, 0);
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 2.0, 1.0)), mats.trimBlue);
    door.position.set(2.82, 1.3, -1.2);
    g.add(win, backWin, door);

    const infLight = new THREE.PointLight(0xffd97d, 0, 14, 1.5);
    infLight.position.set(3.4, 2.4, 0);
    g.add(infLight);
    buildingLights.push(infLight);

    tagClickable(g, 'b4');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 5 & CO-OP. โรงอาหาร (Extended near Building 6) + ร้านค้าสหกรณ์ (Unified Roof!)
  // =========================================================
  {
    const complexGroup = new THREE.Group();

    // --- North Hall: โรงอาหาร (b5) ---
    // Spans X: [-50.3, -30.7], nearly touching Building 6 (X: [-29.5, -10.5])
    const cafeGroup = new THREE.Group();
    cafeGroup.position.set(-40.5, 0, -10.5);

    const cafeDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(19.6, 0.35, 11.4)),
      mats.concrete,
    );
    cafeDeck.position.y = 0.175;
    const hall = new THREE.Mesh(
      track(new THREE.BoxGeometry(18.6, 4.1, 10.4)),
      mats.stuccoWhite,
    );
    hall.position.set(0, 2.4, 0);
    const accentBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(18.8, 1.25, 10.6)),
      mats.roofRed,
    );
    accentBand.position.set(0, 0.98, 0);

    // South-facing cafeteria windows
    for (const wx of [-7.2, -4.4, -1.6, 1.2, 4.0, 6.8]) {
      const w = createWindowUnit(1.8, 1.2, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      w.position.set(wx, 2.9, 5.24);
      cafeGroup.add(w);
    }
    // North-facing back windows
    for (const wx of [-6.4, -2.2, 2.2, 6.4]) {
      const bw = createWindowUnit(1.8, 1.2, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      bw.rotation.y = Math.PI;
      bw.position.set(wx, 2.9, -5.24);
      cafeGroup.add(bw);
    }
    // East-facing end windows (facing Building 6 walkway)
    for (const wz of [-2.2, 2.2]) {
      const ew = createWindowUnit(1.8, 1.2, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      ew.rotation.y = Math.PI / 2;
      ew.position.set(9.34, 2.9, wz);
      cafeGroup.add(ew);
    }

    // Outdoor dining tables along South courtyard
    const tableGeo = track(new THREE.BoxGeometry(2.0, 0.15, 1.1));
    const legGeo = track(new THREE.BoxGeometry(1.6, 0.6, 0.8));
    for (const tx of [-1.5, 2.2, 5.9]) {
      const leg = new THREE.Mesh(legGeo, mats.trimBlue);
      leg.position.set(tx, 0.65, 6.2);
      const top = new THREE.Mesh(tableGeo, mats.stuccoWhite);
      top.position.set(tx, 0.98, 6.2);
      cafeGroup.add(leg, top);
    }

    const cafeLight = new THREE.PointLight(0xffd984, 0, 26, 1.35);
    cafeLight.position.set(2.0, 3.0, 6.2);
    cafeGroup.add(cafeDeck, hall, accentBand, cafeLight);
    buildingLights.push(cafeLight);
    tagClickable(cafeGroup, 'b5');
    complexGroup.add(cafeGroup);

    // --- South-West Connected Wing: ร้านค้าสหกรณ์ (coop) ---
    const coopGroup = new THREE.Group();
    coopGroup.position.set(-45.5, 0, 0.5);

    const coopDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.5, 0.35, 10.6)),
      mats.concrete,
    );
    coopDeck.position.y = 0.175;
    const coopBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(8.4, 4.1, 10.0)),
      mats.stuccoWhite,
    );
    coopBody.position.set(0, 2.4, 0);
    const blueBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(8.55, 1.25, 10.15)),
      mats.roofRoyalBlue,
    );
    blueBand.position.set(0, 0.98, 0);

    // East-facing shop counter & window toward T-junction road
    const awning = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 0.22, 7.2)), mats.trimBlue);
    awning.position.set(4.8, 2.65, 0);
    awning.rotation.z = -0.22;

    for (const wz of [-2.4, 2.0]) {
      const win = createWindowUnit(2.6, 1.3, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      win.rotation.y = Math.PI / 2;
      win.position.set(4.24, 2.4, wz);
      coopGroup.add(win);
    }

    const coopLight = new THREE.PointLight(0xffe082, 0, 16, 1.45);
    coopLight.position.set(5.0, 2.4, 0);
    coopGroup.add(coopDeck, coopBody, blueBand, awning, coopLight);
    buildingLights.push(coopLight);
    tagClickable(coopGroup, 'coop');
    complexGroup.add(coopGroup);

    // --- ONE Continuous L-Shaped Shared Roof over BOTH โรงอาหาร & ร้านค้าสหกรณ์ ---
    // Footprint in world coords:
    //   North hall X: [-50.5, -30.5], Z: [-16.5, -4.5]
    //   South-West wing X: [-50.5, -40.5], Z: [-4.5, 5.9]
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-50.5, -16.5);
    roofShape.lineTo(-30.5, -16.5);
    roofShape.lineTo(-30.5, -4.5);
    roofShape.lineTo(-40.5, -4.5);
    roofShape.lineTo(-40.5, 5.9);
    roofShape.lineTo(-50.5, 5.9);
    roofShape.closePath();

    const sharedRoofGeo = track(
      new THREE.ExtrudeGeometry(roofShape, {
        depth: 0.55,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.12,
        bevelSegments: 1,
      }),
    );
    sharedRoofGeo.rotateX(Math.PI / 2);
    const sharedRoof = new THREE.Mesh(sharedRoofGeo, mats.roofRoyalBlue);
    sharedRoof.position.y = 5.0;
    sharedRoof.castShadow = true;
    sharedRoof.receiveShadow = true;
    sharedRoof.userData.locationId = 'b5';
    complexGroup.add(sharedRoof);

    // Shared raised L-shaped skylight clerestory along the unified roof
    const skyBoxV = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.8, 0.45, 14.5)),
      mats.roofLightGray,
    );
    skyBoxV.position.set(-45.5, 5.2, -5.0);
    const skyGlassV = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.8, 0.2, 13.2)),
      mats.windowGlow,
    );
    skyGlassV.position.set(-45.5, 5.45, -5.0);

    const skyBoxH = new THREE.Mesh(
      track(new THREE.BoxGeometry(14.5, 0.45, 3.6)),
      mats.roofLightGray,
    );
    skyBoxH.position.set(-40.0, 5.2, -10.5);
    const skyGlassH = new THREE.Mesh(
      track(new THREE.BoxGeometry(13.2, 0.2, 2.6)),
      mats.windowGlow,
    );
    skyGlassH.position.set(-40.0, 5.45, -10.5);

    for (const m of [skyBoxV, skyGlassV, skyBoxH, skyGlassH]) {
      m.userData.locationId = 'b5';
      complexGroup.add(m);
    }

    scene.add(complexGroup);
    clickableRoots.push(complexGroup);
  }

  // =========================================================
  // 6. อาคารต้นชะมวง (New 2-Story Building, Open Ground Floor!)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(-20, 0, -11.5);

    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(19.0, 0.35, 8.2)), mats.concreteLight);
    deck.position.y = 0.175;
    g.add(deck);

    // Open ground-floor columns (ด้านล่างปล่อยโล่ง)
    const colGeo = track(new THREE.BoxGeometry(0.55, 3.3, 0.55));
    const colXs = [-8.4, -4.2, 0, 4.2, 8.4];
    const colZs = [-3.3, 3.3];
    for (const cx of colXs) {
      for (const cz of colZs) {
        const col = new THREE.Mesh(colGeo, mats.stuccoWhite);
        col.position.set(cx, 2.0, cz);
        g.add(col);
      }
    }

    const benchGeo = track(new THREE.BoxGeometry(2.4, 0.45, 0.7));
    for (const bx of [-6.3, -2.1, 2.1, 6.3]) {
      const bench = new THREE.Mesh(benchGeo, mats.woodLight);
      bench.position.set(bx, 0.55, 0);
      g.add(bench);
    }

    const ceilLightGeo = track(new THREE.BoxGeometry(1.6, 0.12, 0.45));
    for (const lx of [-6.0, 0, 6.0]) {
      const cl = new THREE.Mesh(ceilLightGeo, mats.underFloorLight);
      cl.position.set(lx, 3.58, 0.5);
      g.add(cl);
    }

    const floor2Slab = new THREE.Mesh(
      track(new THREE.BoxGeometry(19.2, 0.35, 8.6)),
      mats.wallSkyBlue,
    );
    floor2Slab.position.y = 3.78;
    g.add(floor2Slab);

    const upperBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(18.0, 3.1, 6.4)),
      mats.stuccoWhite,
    );
    upperBody.position.set(0, 5.5, -0.8);
    g.add(upperBody);

    const blueBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(18.1, 0.55, 6.5)),
      mats.trimBlue,
    );
    blueBand.position.set(0, 4.2, -0.8);
    g.add(blueBand);

    const railBar = new THREE.Mesh(
      track(new THREE.BoxGeometry(18.8, 0.14, 0.14)),
      mats.trimBlue,
    );
    railBar.position.set(0, 4.75, 4.15);
    g.add(railBar);
    const balusterGeo = track(new THREE.BoxGeometry(0.1, 0.85, 0.1));
    for (let rx = -8.8; rx <= 8.81; rx += 1.1) {
      const bal = new THREE.Mesh(balusterGeo, mats.stuccoWhite);
      bal.position.set(rx, 4.35, 4.15);
      g.add(bal);
    }

    const stepGeo = track(new THREE.BoxGeometry(2.0, 0.45, 1.4));
    for (let s = 0; s < 7; s++) {
      const step = new THREE.Mesh(stepGeo, mats.concrete);
      step.position.set(9.1 + s * 0.22, 0.4 + s * 0.5, 2.2 - s * 0.35);
      g.add(step);
    }

    const roof = createGableRoof(9.4, 2.4, 19.8, mats.roofNavy, disposableGeometries);
    roof.rotation.y = Math.PI / 2;
    roof.position.set(0, 7.05, -0.2);
    g.add(roof);

    for (let wx = -7.0; wx <= 7.01; wx += 2.33) {
      const win = createWindowUnit(1.65, 1.25, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      win.position.set(wx, 5.6, 2.45);
      g.add(win);

      const backWin = createWindowUnit(1.65, 1.25, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      backWin.rotation.y = Math.PI;
      backWin.position.set(wx, 5.6, -4.04);
      g.add(backWin);
    }

    // 2nd-floor classroom balcony ceiling lights
    const upperStripGeo = track(new THREE.BoxGeometry(1.5, 0.1, 0.4));
    for (const lx of [-6.0, -2.0, 2.0, 6.0]) {
      const strip = new THREE.Mesh(upperStripGeo, mats.classroomStrip);
      strip.position.set(lx, 6.95, 3.35);
      g.add(strip);
    }

    for (const lx of [-5.5, 5.5]) {
      const pt = new THREE.PointLight(0xffe082, 0, 18, 1.5);
      pt.position.set(lx, 3.1, 0.5);
      g.add(pt);
      buildingLights.push(pt);
    }
    const b6UpperLight = new THREE.PointLight(0xffe58f, 0, 24, 1.35);
    b6UpperLight.position.set(0, 6.2, 3.6);
    g.add(b6UpperLight);
    buildingLights.push(b6UpperLight);

    tagClickable(g, 'b6');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // FLAGPOLE (เสาธงชาติฝั่งสนามฟุตบอล - ด้านซ้าย)
  // =========================================================
  let flagGeometry!: THREE.PlaneGeometry;
  let flagBasePositions!: Float32Array;
  {
    const g = new THREE.Group();
    g.position.set(-15.8, 0, 7.2);

    const plaza = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.3, 2.5, 0.14, 16)),
      mats.concreteLight,
    );
    plaza.position.y = 0.07;
    const step1 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.4, 1.6, 0.35, 8)),
      mats.roofNavy,
    );
    step1.position.y = 0.31;
    const step2 = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.85, 1.05, 0.4, 8)),
      mats.roofNavy,
    );
    step2.position.y = 0.68;
    g.add(plaza, step1, step2);

    const pole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.1, 0.15, 10.2, 10)),
      mats.metalPole,
    );
    pole.position.y = 5.9;
    const finial = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.24, 10, 10)),
      mats.goldMetal,
    );
    finial.position.y = 11.1;
    g.add(pole, finial);

    const flagTex = createThaiFlagTexture(maxAnisotropy);
    disposableTextures.push(flagTex);
    const flagMat = new THREE.MeshStandardMaterial({
      map: flagTex,
      side: THREE.DoubleSide,
      roughness: 0.72,
      metalness: 0.0,
    });
    disposableMaterials.push(flagMat);

    flagGeometry = track(new THREE.PlaneGeometry(3.0, 1.9, 14, 6));
    flagGeometry.translate(1.5, 0, 0);
    flagBasePositions = new Float32Array(flagGeometry.attributes.position.array);

    const flagMesh = new THREE.Mesh(flagGeometry, flagMat);
    flagMesh.position.set(0.12, 9.7, 0);
    g.add(flagMesh);

    const flagSpot = new THREE.PointLight(0xfff1c9, 0, 18, 1.5);
    flagSpot.position.set(0, 6.5, 3.0);
    g.add(flagSpot);
    buildingLights.push(flagSpot);

    tagClickable(g, 'flagpole');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // BUDDHA PAVILION (ศาลาพระพุทธรูป ฝั่งขวาใกล้เสาธงชาติ)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(-9, 0, 6.8);

    // 2-tier clean white base & steps
    const step1 = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.0, 0.24, 4.0)),
      mats.concreteLight,
    );
    step1.position.y = 0.12;
    const step2 = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.4, 0.24, 3.4)),
      mats.stuccoWhite,
    );
    step2.position.y = 0.36;
    g.add(step1, step2);

    // 4 Thai-style pillars with gold base collars & capitals
    const pilGeo = track(new THREE.CylinderGeometry(0.13, 0.15, 2.75, 8));
    const capGeo = track(new THREE.CylinderGeometry(0.22, 0.15, 0.22, 8));
    for (const px of [-1.35, 1.35]) {
      for (const pz of [-1.35, 1.35]) {
        const pil = new THREE.Mesh(pilGeo, mats.stuccoWhite);
        pil.position.set(px, 1.85, pz);
        const cap = new THREE.Mesh(capGeo, mats.goldMetal);
        cap.position.set(px, 3.22, pz);
        const baseRing = new THREE.Mesh(capGeo, mats.goldMetal);
        baseRing.position.set(px, 0.56, pz);
        g.add(pil, cap, baseRing);
      }
    }

    // Golden Thai roof beams & double-tiered vivid roof with spire
    const eaveTrim = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.6, 0.2, 3.6)),
      mats.goldMetal,
    );
    eaveTrim.position.y = 3.38;

    const roofLower = new THREE.Mesh(
      track(new THREE.ConeGeometry(3.15, 1.25, 4)),
      mats.roofRed,
    );
    roofLower.rotation.y = Math.PI / 4;
    roofLower.position.y = 4.05;

    const roofUpper = new THREE.Mesh(
      track(new THREE.ConeGeometry(2.15, 1.15, 4)),
      mats.roofRed,
    );
    roofUpper.rotation.y = Math.PI / 4;
    roofUpper.position.y = 4.78;

    const spireBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.28, 0.28, 8)),
      mats.goldMetal,
    );
    spireBase.position.y = 5.4;
    const spire = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.14, 0.9, 6)),
      mats.goldMetal,
    );
    spire.position.y = 5.95;
    g.add(eaveTrim, roofLower, roofUpper, spireBase, spire);

    // Ornate Altar Pedestal (แท่นบูชา)
    const altarBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.35, 0.68, 1.1)),
      mats.stuccoWhite,
    );
    altarBase.position.set(0, 0.82, -0.3);
    const altarTrim = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.42, 0.14, 1.18)),
      mats.goldMetal,
    );
    altarTrim.position.set(0, 1.18, -0.3);
    g.add(altarBase, altarTrim);

    // Golden Buddha Statue (พระพุทธรูปปางสมาธิ หันหน้าทางทิศใต้ +Z)
    const lotusSeat = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.46, 0.38, 0.2, 8)),
      mats.goldMetal,
    );
    lotusSeat.position.set(0, 1.35, -0.25);

    const legs = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.42, 0.48, 0.26, 8)),
      mats.goldMetal,
    );
    legs.scale.set(1.15, 1, 0.78);
    legs.position.set(0, 1.56, -0.22);

    const torso = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.3, 0.62, 8)),
      mats.goldMetal,
    );
    torso.position.set(0, 1.98, -0.26);

    const shoulders = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.27, 8, 8)),
      mats.goldMetal,
    );
    shoulders.scale.set(1.2, 0.65, 0.78);
    shoulders.position.set(0, 2.22, -0.26);

    const head = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.21, 10, 10)),
      mats.goldMetal,
    );
    head.position.set(0, 2.55, -0.24);

    const flame = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.08, 0.26, 6)),
      mats.goldMetal,
    );
    flame.position.set(0, 2.83, -0.24);

    g.add(lotusSeat, legs, torso, shoulders, head, flame);

    // Flower offering pots in front of altar
    const potGeo = track(new THREE.CylinderGeometry(0.13, 0.09, 0.22, 8));
    const flowerGeo = track(new THREE.DodecahedronGeometry(0.14, 0));
    for (const fx of [-0.52, 0.52]) {
      const pot = new THREE.Mesh(potGeo, mats.goldMetal);
      pot.position.set(fx, 0.59, 0.45);
      const fl = new THREE.Mesh(flowerGeo, mats.trimPink);
      fl.position.set(fx, 0.78, 0.45);
      g.add(pot, fl);
    }

    // Warm pavilion ceiling lamp, eave accent light, front twin Thai pillar lanterns & glow beam
    const ceilLamp = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.4, 0.12, 1.4)),
      mats.classroomStrip,
    );
    ceilLamp.position.set(0, 3.24, 0);
    g.add(ceilLamp);

    // Subtle warm eave strip along the 4 inner roof beams
    const eaveLampH = track(new THREE.BoxGeometry(2.4, 0.1, 0.12));
    const eaveLampV = track(new THREE.BoxGeometry(0.12, 0.1, 2.4));
    for (const sz of [-1.42, 1.42]) {
      const bar = new THREE.Mesh(eaveLampH, mats.classroomStrip);
      bar.position.set(0, 3.25, sz);
      g.add(bar);
    }
    for (const sx of [-1.42, 1.42]) {
      const bar = new THREE.Mesh(eaveLampV, mats.classroomStrip);
      bar.position.set(sx, 3.25, 0);
      g.add(bar);
    }

    // Twin golden Thai lantern posts at the front corners of the pavilion
    const lanternPostGeo = track(new THREE.CylinderGeometry(0.07, 0.1, 1.35, 8));
    const lanternBaseGeo = track(new THREE.BoxGeometry(0.3, 0.14, 0.3));
    const lanternBulbGeo = track(new THREE.SphereGeometry(0.2, 8, 8));
    const lanternCapGeo = track(new THREE.ConeGeometry(0.28, 0.24, 4));
    for (const lx of [-1.72, 1.72]) {
      const lBase = new THREE.Mesh(lanternBaseGeo, mats.goldMetal);
      lBase.position.set(lx, 0.07, 1.85);
      const lPost = new THREE.Mesh(lanternPostGeo, mats.goldMetal);
      lPost.position.set(lx, 0.8, 1.85);
      const lBulb = new THREE.Mesh(lanternBulbGeo, mats.lampBulb);
      lBulb.position.set(lx, 1.62, 1.85);
      const lCap = new THREE.Mesh(lanternCapGeo, mats.goldMetal);
      lCap.rotation.y = Math.PI / 4;
      lCap.position.set(lx, 1.88, 1.85);
      g.add(lBase, lPost, lBulb, lCap);
    }

    // Warm downward glow cone illuminating the golden Buddha statue & altar
    const shrineBeamGeo = track(new THREE.CylinderGeometry(0.75, 2.15, 2.65, 4, 1, true));
    shrineBeamGeo.rotateY(Math.PI / 4);
    const shrineBeam = new THREE.Mesh(shrineBeamGeo, mats.windowBeam);
    shrineBeam.position.set(0, 1.88, 0.05);
    shrineBeam.userData.noShadow = true;
    shrineBeam.castShadow = false;
    shrineBeam.receiveShadow = false;
    g.add(shrineBeam);

    const buddhaLight = new THREE.PointLight(0xffe082, 0, 20, 1.3);
    buddhaLight.position.set(0, 2.85, 0.55);
    const buddhaFrontLight = new THREE.PointLight(0xffd875, 0, 16, 1.35);
    buddhaFrontLight.position.set(0, 2.1, 2.15);
    g.add(buddhaLight, buddhaFrontLight);
    buildingLights.push(buddhaLight, buddhaFrontLight);

    tagClickable(g, 'buddha');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 7. อาคารต้นโหนด (2-Story Wooden School Building - Right of #6)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(2, 0, -11.5);

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(17.4, 0.4, 8.2)), mats.concrete);
    plinth.position.y = 0.2;
    g.add(plinth);

    const body1 = new THREE.Mesh(track(new THREE.BoxGeometry(16.2, 3.2, 6.6)), mats.woodTeak);
    body1.position.set(0, 2.0, -0.5);
    g.add(body1);

    const body2 = new THREE.Mesh(track(new THREE.BoxGeometry(16.2, 3.1, 6.6)), mats.woodTeak);
    body2.position.set(0, 5.15, -0.5);
    g.add(body2);

    const deck2 = new THREE.Mesh(track(new THREE.BoxGeometry(16.8, 0.25, 1.8)), mats.woodDark);
    deck2.position.set(0, 3.6, 3.5);
    g.add(deck2);

    const postGeo = track(new THREE.BoxGeometry(0.24, 6.4, 0.24));
    for (const px of [-7.8, -3.9, 0, 3.9, 7.8]) {
      const post = new THREE.Mesh(postGeo, mats.woodDark);
      post.position.set(px, 3.5, 4.15);
      g.add(post);
    }

    const rail2 = new THREE.Mesh(track(new THREE.BoxGeometry(16.0, 0.7, 0.16)), mats.woodLight);
    rail2.position.set(0, 4.1, 4.15);
    g.add(rail2);

    const roof = createGableRoof(9.6, 2.5, 17.8, mats.roofNavy, disposableGeometries);
    roof.rotation.y = Math.PI / 2;
    roof.position.set(0, 6.7, -0.1);
    g.add(roof);

    for (let wx = -6.2; wx <= 6.21; wx += 2.06) {
      const w1 = createWindowUnit(1.35, 1.35, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      w1.position.set(wx, 2.1, 2.86);
      const w2 = createWindowUnit(1.35, 1.35, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      w2.position.set(wx, 5.25, 2.86);
      const bw1 = createWindowUnit(1.35, 1.35, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      bw1.rotation.y = Math.PI;
      bw1.position.set(wx, 2.1, -3.84);
      const bw2 = createWindowUnit(1.35, 1.35, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      bw2.rotation.y = Math.PI;
      bw2.position.set(wx, 5.25, -3.84);
      g.add(w1, w2, bw1, bw2);
    }

    // 1st & 2nd floor classroom veranda ceiling light strips
    const woodStripGeo = track(new THREE.BoxGeometry(1.4, 0.1, 0.38));
    for (const lx of [-5.2, 0, 5.2]) {
      const s1 = new THREE.Mesh(woodStripGeo, mats.classroomStrip);
      s1.position.set(lx, 3.42, 3.55);
      const s2 = new THREE.Mesh(woodStripGeo, mats.classroomStrip);
      s2.position.set(lx, 6.55, 3.55);
      g.add(s1, s2);
    }

    const woodLight = new THREE.PointLight(0xffd97d, 0, 20, 1.4);
    woodLight.position.set(0, 2.8, 4.4);
    const woodUpperLight = new THREE.PointLight(0xffe58f, 0, 22, 1.35);
    woodUpperLight.position.set(0, 6.1, 4.0);
    g.add(woodLight, woodUpperLight);
    buildingLights.push(woodLight, woodUpperLight);

    tagClickable(g, 'b7');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 8 & 9. ห้องน้ำ (Restrooms Behind #6 and #7)
  // =========================================================
  const buildRestroom = (id: string, x: number, z: number, scale = 1) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const base = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 0.25, 4.4)), mats.concrete);
    base.position.y = 0.125;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 2.6, 3.8)), mats.stuccoCream);
    body.position.y = 1.55;
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(5.9, 0.45, 3.9)), mats.roofBrown);
    band.position.y = 2.65;

    const roof = createGableRoof(4.6, 1.3, 6.4, mats.roofBrown, disposableGeometries);
    roof.rotation.y = Math.PI / 2;
    roof.position.y = 2.85;

    const doorGeo = track(new THREE.BoxGeometry(0.95, 1.9, 0.15));
    for (const dx of [-1.6, 0, 1.6]) {
      const d = new THREE.Mesh(doorGeo, mats.trimBlue);
      d.position.set(dx, 1.2, 1.94);
      g.add(d);
    }
    for (const wx of [-1.4, 1.4]) {
      const fw = createWindowUnit(1.1, 0.45, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      fw.position.set(wx, 2.42, 1.94);
      const bw = createWindowUnit(1.2, 0.72, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      bw.rotation.y = Math.PI;
      bw.position.set(wx, 1.95, -1.94);
      g.add(fw, bw);
    }

    const rLight = new THREE.PointLight(0xffe082, 0, 12, 1.5);
    rLight.position.set(0, 2.3, 2.8);
    g.add(rLight);
    buildingLights.push(rLight);

    g.add(base, body, band, roof);
    tagClickable(g, id);
    scene.add(g);
    clickableRoots.push(g);
  };
  buildRestroom('b8', -20, -24.5, 0.92);
  buildRestroom('b9', -3, -24.5, 1.08);

  // =========================================================
  // 10. อาคารต้นชะเมา (2-Story, Open Ground Floor + Stage on 1 Side!)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(24, 0, -24);

    // Ground tiled floor deck
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(17.6, 0.35, 8.2)), mats.concreteLight);
    deck.position.y = 0.175;
    g.add(deck);

    // Open ground-floor columns (ชั้นล่างปล่อยโล่ง)
    const colGeo = track(new THREE.BoxGeometry(0.55, 3.35, 0.55));
    const colXs = [-8.0, -4.0, 0, 4.0, 8.0];
    const colZs = [-3.3, 3.3];
    for (const cx of colXs) {
      for (const cz of colZs) {
        const col = new THREE.Mesh(colGeo, mats.stuccoWhite);
        col.position.set(cx, 2.02, cz);
        g.add(col);
      }
    }

    // --- STAGE ON ONE SIDE (เวที 1 ฝั่ง - Right/East end of open ground floor) ---
    // Raised stage deck
    const stageDeck = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.6, 0.72, 6.0)),
      mats.woodLight,
    );
    stageDeck.position.set(5.7, 0.71, -0.2);
    // Stage front skirt (red fabric trim)
    const stageSkirt = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.65, 0.55, 6.05)),
      mats.trimRed,
    );
    stageSkirt.position.set(5.7, 0.58, -0.2);
    // Stage stairs facing center open hall (-X)
    const st1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.25, 2.0)), mats.woodDark);
    st1.position.set(3.15, 0.45, -0.2);
    const st2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.48, 2.0)), mats.woodDark);
    st2.position.set(3.5, 0.58, -0.2);
    // Stage backdrop wall & curtains at the far East end
    const backdrop = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.35, 2.55, 5.8)),
      mats.roofRoyalBlue,
    );
    backdrop.position.set(7.8, 2.35, -0.2);
    const curtainL = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.55, 2.55, 0.9)),
      mats.trimRed,
    );
    curtainL.position.set(7.55, 2.35, -2.65);
    const curtainR = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.55, 2.55, 0.9)),
      mats.trimRed,
    );
    curtainR.position.set(7.55, 2.35, 2.25);
    const stageHeader = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.6, 0.45, 5.8)),
      mats.trimYellow,
    );
    stageHeader.position.set(7.55, 3.45, -0.2);

    g.add(stageSkirt, stageDeck, st1, st2, backdrop, curtainL, curtainR, stageHeader);

    // Ceiling light panels under open ground floor
    const ceilLightGeo = track(new THREE.BoxGeometry(1.5, 0.12, 0.45));
    for (const lx of [-5.5, 0, 5.2]) {
      const cl = new THREE.Mesh(ceilLightGeo, mats.underFloorLight);
      cl.position.set(lx, 3.6, 0.2);
      g.add(cl);
    }

    // 2nd Floor Slab & Balcony Walkway
    const floor2Slab = new THREE.Mesh(
      track(new THREE.BoxGeometry(17.8, 0.35, 8.6)),
      mats.wallSkyBlue,
    );
    floor2Slab.position.y = 3.85;
    g.add(floor2Slab);

    // 2nd Floor Classroom Block
    const upperBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(16.6, 3.1, 6.4)),
      mats.stuccoWhite,
    );
    upperBody.position.set(0, 5.55, -0.7);
    const blueBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(16.75, 0.55, 6.55)),
      mats.roofRoyalBlue,
    );
    blueBand.position.set(0, 4.28, -0.7);
    g.add(upperBody, blueBand);

    // Front 2nd floor railing
    const railBar = new THREE.Mesh(
      track(new THREE.BoxGeometry(17.4, 0.14, 0.14)),
      mats.roofRoyalBlue,
    );
    railBar.position.set(0, 4.82, 4.15);
    g.add(railBar);
    const balusterGeo = track(new THREE.BoxGeometry(0.1, 0.85, 0.1));
    for (let rx = -8.0; rx <= 8.01; rx += 1.0) {
      const bal = new THREE.Mesh(balusterGeo, mats.stuccoWhite);
      bal.position.set(rx, 4.42, 4.15);
      g.add(bal);
    }

    // Signature Royal Blue Pitched Roof
    const roof = createGableRoof(9.2, 2.3, 18.4, mats.roofRoyalBlue, disposableGeometries);
    roof.rotation.y = Math.PI / 2;
    roof.position.set(0, 7.1, -0.2);
    g.add(roof);

    // 2nd Floor Classroom Windows (front & back)
    for (let wx = -6.0; wx <= 6.01; wx += 2.4) {
      const w2 = createWindowUnit(1.5, 1.25, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      w2.position.set(wx, 5.65, 2.55);
      const bw2 = createWindowUnit(1.5, 1.25, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      bw2.rotation.y = Math.PI;
      bw2.position.set(wx, 5.65, -3.94);
      g.add(w2, bw2);
    }

    // 2nd Floor Balcony Classroom Ceiling Light Strips
    const b10StripGeo = track(new THREE.BoxGeometry(1.5, 0.1, 0.4));
    for (const lx of [-5.5, 0, 5.5]) {
      const strip = new THREE.Mesh(b10StripGeo, mats.classroomStrip);
      strip.position.set(lx, 6.98, 3.35);
      g.add(strip);
    }

    // Warm lights under open ground floor, stage & 2nd-floor classrooms for night mode
    const stageLight = new THREE.PointLight(0xffe082, 0, 18, 1.5);
    stageLight.position.set(5.2, 3.2, 0.2);
    const hallLight = new THREE.PointLight(0xffda80, 0, 18, 1.5);
    hallLight.position.set(-4.5, 3.2, 0.5);
    const b10UpperLight = new THREE.PointLight(0xffe58f, 0, 22, 1.35);
    b10UpperLight.position.set(0, 6.2, 3.8);
    g.add(stageLight, hallLight, b10UpperLight);
    buildingLights.push(stageLight, hallLight, b10UpperLight);

    tagClickable(g, 'b10');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 11. สนามบาสเกตบอล (In front of #10, right of #7)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(24, 0, -10);

    const courtTex = createBasketballCourtTexture(maxAnisotropy);
    disposableTextures.push(courtTex);
    const courtMat = new THREE.MeshStandardMaterial({
      map: courtTex,
      roughness: 0.72,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    disposableMaterials.push(courtMat);

    const slab = new THREE.Mesh(track(new THREE.BoxGeometry(16.4, 0.14, 10.6)), mats.concrete);
    slab.position.y = 0.07;
    const courtTop = new THREE.Mesh(track(new THREE.PlaneGeometry(16.0, 10.2)), courtMat);
    courtTop.rotation.x = -Math.PI / 2;
    courtTop.position.y = 0.16;
    g.add(slab, courtTop);

    const poleGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 8));
    const boardGeo = track(new THREE.BoxGeometry(0.12, 1.1, 1.6));
    const hoopGeo = track(new THREE.TorusGeometry(0.32, 0.05, 6, 12));

    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, mats.metalPole);
      pole.position.set(side * 7.6, 1.7, 0);
      const board = new THREE.Mesh(boardGeo, mats.stuccoWhite);
      board.position.set(side * 7.1, 3.1, 0);
      const hoop = new THREE.Mesh(hoopGeo, mats.trimRed);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(side * 6.7, 2.75, 0);
      g.add(pole, board, hoop);
    }

    tagClickable(g, 'b11');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 12. อาคารเรียนอนุบาล (Vertical North-South Right of Football Field)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(15, 0, 20.5);
    // Oriented North-South facing West toward Football Field!
    g.rotation.y = -Math.PI / 2;

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(24.0, 0.32, 8.0)), mats.concrete);
    plinth.position.y = 0.16;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(23.0, 3.2, 6.2)), mats.stuccoWhite);
    body.position.set(0, 1.9, -0.4);
    const roof = createGableRoof(8.4, 2.2, 24.4, mats.roofBrown, disposableGeometries);
    roof.rotation.y = Math.PI / 2;
    roof.position.set(0, 3.5, 0);
    g.add(plinth, body, roof);

    const pillarGeo = track(new THREE.BoxGeometry(0.45, 3.2, 0.45));
    for (let px = -10.2; px <= 10.21; px += 3.4) {
      const p = new THREE.Mesh(pillarGeo, mats.stuccoWhite);
      p.position.set(px, 1.9, 3.35);
      g.add(p);
    }

    const doorGeo = track(new THREE.BoxGeometry(1.15, 2.2, 0.16));
    const transomGeo = track(new THREE.BoxGeometry(0.95, 0.55, 0.2));
    for (const dx of [-6.8, 0, 6.8]) {
      const door = new THREE.Mesh(doorGeo, mats.trimBlue);
      door.position.set(dx, 1.4, 2.75);
      const transom = new THREE.Mesh(transomGeo, mats.windowGlow);
      transom.position.set(dx, 2.05, 2.75);
      g.add(door, transom);
    }
    for (const wx of [-9.4, -3.4, 3.4, 9.4]) {
      const win = createWindowUnit(1.5, 1.2, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      win.position.set(wx, 1.9, 2.75);
      const backWin = createWindowUnit(1.5, 1.2, mats.trimBlue, mats.windowGlow, disposableGeometries, mats.windowBeam);
      backWin.rotation.y = Math.PI;
      backWin.position.set(wx, 1.9, -3.54);
      g.add(win, backWin);
    }

    // Kindergarten porch ceiling light strips
    const kStripGeo = track(new THREE.BoxGeometry(1.5, 0.1, 0.38));
    for (const lx of [-6.8, 0, 6.8]) {
      const strip = new THREE.Mesh(kStripGeo, mats.classroomStrip);
      strip.position.set(lx, 3.38, 3.0);
      g.add(strip);
    }

    const potGeo = track(new THREE.BoxGeometry(1.4, 0.45, 0.6));
    const flowerGeo = track(new THREE.DodecahedronGeometry(0.28, 0));
    for (const fx of [-8.2, -1.7, 5.1]) {
      const pot = new THREE.Mesh(potGeo, mats.trimYellow);
      pot.position.set(fx, 0.55, 3.6);
      const fl = new THREE.Mesh(flowerGeo, mats.trimPink);
      fl.position.set(fx, 0.95, 3.6);
      g.add(pot, fl);
    }

    const kLight = new THREE.PointLight(0xffe28a, 0, 26, 1.3);
    kLight.position.set(0, 2.9, 4.2);
    g.add(kLight);
    buildingLights.push(kLight);

    tagClickable(g, 'b12');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 13. สนามเด็กเล่น (Playground - East Side above Pond)
  // =========================================================
  let carouselGroup!: THREE.Group;
  {
    const g = new THREE.Group();
    g.position.set(43, 0, -1);

    const pad = new THREE.Mesh(track(new THREE.CylinderGeometry(6.8, 7.0, 0.14, 18)), mats.grassBright);
    pad.position.y = 0.07;
    g.add(pad);

    carouselGroup = new THREE.Group();
    carouselGroup.position.set(0, 0.14, -1.0);
    const deck = new THREE.Mesh(track(new THREE.CylinderGeometry(2.2, 2.2, 0.25, 12)), mats.trimYellow);
    deck.position.y = 0.125;
    const centerPole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.2, 3.1, 8)),
      mats.stuccoWhite,
    );
    centerPole.position.y = 1.7;
    const canopy = new THREE.Mesh(track(new THREE.ConeGeometry(2.5, 1.4, 8)), mats.roofRed);
    canopy.position.y = 3.5;
    carouselGroup.add(deck, centerPole, canopy);

    const seatGeo = track(new THREE.BoxGeometry(0.55, 0.55, 0.55));
    const seatMats = [mats.trimBlue, mats.trimYellow, mats.trimPink, mats.trimGreen];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const seat = new THREE.Mesh(seatGeo, seatMats[i]);
      seat.position.set(Math.cos(a) * 1.4, 0.65, Math.sin(a) * 1.4);
      carouselGroup.add(seat);
    }
    g.add(carouselGroup);

    const slideTower = new THREE.Group();
    slideTower.position.set(-3.2, 0.14, 2.4);
    const towerDeck = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 1.8, 1.5)), mats.trimYellow);
    towerDeck.position.y = 0.9;
    const towerRoof = new THREE.Mesh(track(new THREE.ConeGeometry(1.35, 1.1, 4)), mats.roofRed);
    towerRoof.rotation.y = Math.PI / 4;
    towerRoof.position.y = 2.45;
    const chute = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.18, 2.6)), mats.trimBlue);
    chute.position.set(0, 0.9, 1.7);
    chute.rotation.x = 0.58;
    slideTower.add(towerDeck, towerRoof, chute);
    g.add(slideTower);

    const swing = new THREE.Group();
    swing.position.set(3.2, 0.14, 2.2);
    const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 8)), mats.trimRed);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 2.4;
    const legGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 6));
    for (const sx of [-1.5, 1.5]) {
      for (const sz of [-0.6, 0.6]) {
        const leg = new THREE.Mesh(legGeo, mats.trimRed);
        leg.position.set(sx, 1.25, sz);
        leg.rotation.x = sz > 0 ? -0.25 : 0.25;
        swing.add(leg);
      }
    }
    const swingSeatGeo = track(new THREE.BoxGeometry(0.65, 0.1, 0.35));
    for (const x of [-0.6, 0.6]) {
      const s = new THREE.Mesh(swingSeatGeo, mats.trimYellow);
      s.position.set(x, 0.65, 0);
      swing.add(s);
    }
    swing.add(bar);
    g.add(swing);

    tagClickable(g, 'b13');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // 14. สนามฟุตบอลและลู่วิ่ง (Full-Size Horizontal Stadium)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(-9, 0, 22.4);

    const fieldTex = createFootballFieldTexture(maxAnisotropy);
    disposableTextures.push(fieldTex);
    const fieldMat = new THREE.MeshStandardMaterial({
      map: fieldTex,
      roughness: 0.85,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    disposableMaterials.push(fieldMat);

    const fieldPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(38, 25.6)), fieldMat);
    fieldPlane.rotation.x = -Math.PI / 2;
    fieldPlane.position.y = 0.05;
    fieldPlane.receiveShadow = true;
    g.add(fieldPlane);

    const postV = track(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 8));
    const postH = track(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8));
    const netGeo = track(new THREE.BoxGeometry(1.0, 1.8, 3.5));
    const netMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.9,
    });
    disposableMaterials.push(netMat);

    for (const side of [-1, 1]) {
      const gx = side * 12.2;
      const p1 = new THREE.Mesh(postV, mats.stuccoWhite);
      p1.position.set(gx, 1.0, -1.8);
      const p2 = new THREE.Mesh(postV, mats.stuccoWhite);
      p2.position.set(gx, 1.0, 1.8);
      const cross = new THREE.Mesh(postH, mats.stuccoWhite);
      cross.rotation.x = Math.PI / 2;
      cross.position.set(gx, 1.95, 0);
      const net = new THREE.Mesh(netGeo, netMat);
      net.position.set(gx + side * 0.55, 0.95, 0);
      g.add(p1, p2, cross, net);
    }

    tagClickable(g, 'b14');
    scene.add(g);
    clickableRoots.push(g);
  }

  // =========================================================
  // POND (สระน้ำรูปวงรีขนาดใหญ่ ด้านล่างขวา) - Clickable!
  // =========================================================
  {
    const pondGroup = new THREE.Group();
    pondGroup.position.set(39, 0, 21);

    const pondWater = new THREE.Mesh(
      track(new THREE.CylinderGeometry(10.2, 9.8, 0.16, 18)),
      mats.water,
    );
    pondWater.scale.set(0.95, 1, 1.25);
    pondWater.position.y = 0.05;
    pondGroup.add(pondWater);

    const rockGeo = track(new THREE.DodecahedronGeometry(0.7, 0));
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const r = new THREE.Mesh(rockGeo, mats.rock);
      r.position.set(Math.cos(a) * 9.9, 0.22, Math.sin(a) * 12.9);
      r.scale.set(1.1 + (i % 3) * 0.2, 0.65, 0.95);
      r.rotation.y = a;
      pondGroup.add(r);
    }

    // --- Sharks & Diverse Colorful Fish in the Pond ---
    const sharkMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.42,
      metalness: 0.08,
      flatShading: true,
    });
    const koiOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.42,
      metalness: 0.05,
      flatShading: true,
    });
    const goldFishMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.38,
      metalness: 0.08,
      flatShading: true,
    });
    const clownFishMat = new THREE.MeshStandardMaterial({
      color: 0xff5722,
      roughness: 0.44,
      metalness: 0.04,
      flatShading: true,
    });
    const rayMat = new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.46,
      metalness: 0.06,
      flatShading: true,
    });
    disposableMaterials.push(sharkMat, koiOrangeMat, goldFishMat, clownFishMat, rayMat);

    // Helper: Build a Low-Poly Shark (facing +Z)
    const createShark = (scale: number) => {
      const sg = new THREE.Group();
      sg.scale.setScalar(scale);

      const torso = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.42, 1.55, 7)),
        sharkMat,
      );
      torso.rotation.x = Math.PI / 2;
      torso.scale.set(0.82, 1, 0.72);
      torso.position.set(0, 0.04, 0.45);

      const rear = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.42, 1.45, 7)),
        sharkMat,
      );
      rear.rotation.x = -Math.PI / 2;
      rear.scale.set(0.82, 1, 0.72);
      rear.position.set(0, 0.04, -1.0);

      const belly = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.42, 0.14, 1.35)),
        mats.stuccoWhite,
      );
      belly.position.set(0, -0.06, -0.15);

      // Iconic tall shark dorsal fin poking clearly above water
      const dorsalGeo = track(new THREE.ConeGeometry(0.24, 0.88, 3));
      const dorsal = new THREE.Mesh(dorsalGeo, sharkMat);
      dorsal.scale.set(0.28, 1, 1.25);
      dorsal.rotation.x = -0.28;
      dorsal.position.set(0, 0.46, -0.1);

      // Side pectoral fins
      const pecGeo = track(new THREE.ConeGeometry(0.2, 0.65, 3));
      for (const side of [-1, 1]) {
        const pec = new THREE.Mesh(pecGeo, sharkMat);
        pec.rotation.z = side * (Math.PI / 2 - 0.18);
        pec.rotation.y = side * 0.25;
        pec.scale.set(0.25, 1, 0.85);
        pec.position.set(side * 0.45, -0.02, 0.05);
        sg.add(pec);
      }

      // Cute eyes
      const eyeGeo = track(new THREE.SphereGeometry(0.05, 6, 6));
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, mats.ironBlack);
        eye.position.set(side * 0.22, 0.12, 0.68);
        sg.add(eye);
      }

      // Animated tail pivot
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.06, -1.55);
      const tailTop = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 0.72, 3)), sharkMat);
      tailTop.scale.set(0.24, 1, 1);
      tailTop.rotation.x = -0.75;
      tailTop.position.set(0, 0.22, -0.22);
      const tailBot = new THREE.Mesh(track(new THREE.ConeGeometry(0.14, 0.48, 3)), sharkMat);
      tailBot.scale.set(0.24, 1, 1);
      tailBot.rotation.x = 0.85;
      tailBot.position.set(0, -0.14, -0.16);
      tailPivot.add(tailTop, tailBot);

      sg.add(torso, rear, belly, dorsal, tailPivot);
      return { sg, tailPivot };
    };

    // Helper: Build colorful Low-Poly Fish (Koi, Clownfish, Blue Tang, Tropical Pink)
    const createFish = (
      bodyMat: THREE.Material,
      accentMat: THREE.Material,
      scale: number,
      hasStripe = false,
    ) => {
      const fg = new THREE.Group();
      fg.scale.setScalar(scale);

      const head = new THREE.Mesh(track(new THREE.ConeGeometry(0.26, 0.52, 6)), bodyMat);
      head.rotation.x = Math.PI / 2;
      head.scale.set(0.65, 1, 0.88);
      head.position.set(0, 0, 0.24);

      const body = new THREE.Mesh(track(new THREE.ConeGeometry(0.26, 0.62, 6)), bodyMat);
      body.rotation.x = -Math.PI / 2;
      body.scale.set(0.65, 1, 0.88);
      body.position.set(0, 0, -0.3);

      const finTop = new THREE.Mesh(track(new THREE.ConeGeometry(0.1, 0.34, 3)), accentMat);
      finTop.scale.set(0.25, 1, 1.3);
      finTop.rotation.x = -0.35;
      finTop.position.set(0, 0.22, -0.05);

      if (hasStripe) {
        const stripe = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.35, 0.38, 0.14)),
          mats.stuccoWhite,
        );
        stripe.position.set(0, 0, 0.02);
        fg.add(stripe);
      }

      const eyeGeo = track(new THREE.SphereGeometry(0.038, 5, 5));
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, mats.ironBlack);
        eye.position.set(side * 0.12, 0.06, 0.28);
        fg.add(eye);
      }

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.56);
      const tailFin = new THREE.Mesh(track(new THREE.ConeGeometry(0.22, 0.42, 3)), accentMat);
      tailFin.rotation.x = Math.PI / 2;
      tailFin.scale.set(0.22, 1, 1.15);
      tailFin.position.set(0, 0, -0.16);
      tailPivot.add(tailFin);

      fg.add(head, body, finTop, tailPivot);
      return { fg, tailPivot };
    };

    // Helper: Build cute Low-Poly Stingray (ปลากระเบน)
    const createStingray = (scale: number) => {
      const rg = new THREE.Group();
      rg.scale.setScalar(scale);

      const disc = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 4)), rayMat);
      disc.scale.set(1.25, 1, 0.95);
      const eyeGeo = track(new THREE.SphereGeometry(0.045, 5, 5));
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(eyeGeo, mats.stuccoWhite);
        eye.position.set(side * 0.16, 0.06, 0.24);
        rg.add(eye);
      }
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.45);
      const whipTail = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.05, 0.85, 5)),
        mats.trimBlue,
      );
      whipTail.rotation.x = -Math.PI / 2;
      whipTail.position.set(0, 0, -0.4);
      tailPivot.add(whipTail);

      rg.add(disc, tailPivot);
      return { rg, tailPivot };
    };

    // 2 Sharks (Big Papa Shark + Baby Shark)
    const sharkConfigs: Array<{
      scale: number;
      cx: number;
      cz: number;
      rx: number;
      rz: number;
      speed: number;
      phase: number;
      dir: 1 | -1;
    }> = [
      { scale: 1.45, cx: 0, cz: 0, rx: 5.5, rz: 7.8, speed: 0.42, phase: 0.4, dir: 1 },
      { scale: 0.98, cx: -0.6, cz: 0.5, rx: 3.3, rz: 4.8, speed: 0.58, phase: 3.2, dir: -1 },
    ];
    for (const sc of sharkConfigs) {
      const { sg, tailPivot } = createShark(sc.scale);
      pondGroup.add(sg);
      pondSwimmers.push({
        group: sg,
        tail: tailPivot,
        cx: sc.cx,
        cz: sc.cz,
        rx: sc.rx,
        rz: sc.rz,
        baseY: 0.18,
        speed: sc.speed,
        phase: sc.phase,
        dir: sc.dir,
        wiggleSpeed: 8.5,
        bobAmp: 0.05,
      });
    }

    // 10 Diverse Fish across species (Koi, Goldfish, Clownfish, Blue Tang, Pink Tropical, Stingray)
    const fishConfigs: Array<{
      kind: 'koi' | 'gold' | 'clown' | 'tang' | 'pink' | 'ray';
      scale: number;
      cx: number;
      cz: number;
      rx: number;
      rz: number;
      speed: number;
      phase: number;
      dir: 1 | -1;
    }> = [
      { kind: 'koi', scale: 1.25, cx: 1.2, cz: -2.0, rx: 4.2, rz: 5.8, speed: 0.55, phase: 0.8, dir: 1 },
      { kind: 'koi', scale: 1.05, cx: 1.2, cz: -2.0, rx: 3.7, rz: 5.2, speed: 0.55, phase: 1.35, dir: 1 },
      { kind: 'clown', scale: 1.05, cx: -2.2, cz: 3.0, rx: 2.8, rz: 3.8, speed: 0.72, phase: 2.1, dir: -1 },
      { kind: 'clown', scale: 0.95, cx: -2.2, cz: 3.0, rx: 2.3, rz: 3.2, speed: 0.74, phase: 2.75, dir: -1 },
      { kind: 'tang', scale: 1.15, cx: 0.5, cz: 1.5, rx: 6.4, rz: 8.6, speed: 0.48, phase: 4.1, dir: -1 },
      { kind: 'tang', scale: 0.95, cx: 0.5, cz: 1.5, rx: 5.8, rz: 8.0, speed: 0.48, phase: 4.55, dir: -1 },
      { kind: 'gold', scale: 1.15, cx: -1.5, cz: -3.2, rx: 3.1, rz: 4.1, speed: 0.65, phase: 5.2, dir: 1 },
      { kind: 'pink', scale: 1.1, cx: 2.4, cz: 2.6, rx: 2.9, rz: 3.9, speed: 0.68, phase: 1.6, dir: 1 },
      { kind: 'pink', scale: 0.9, cx: 2.4, cz: 2.6, rx: 2.4, rz: 3.3, speed: 0.7, phase: 2.05, dir: 1 },
      { kind: 'ray', scale: 1.15, cx: 0.2, cz: -0.4, rx: 4.8, rz: 6.8, speed: 0.36, phase: 5.5, dir: 1 },
    ];

    for (const fc of fishConfigs) {
      let fg: THREE.Group;
      let tailPivot: THREE.Object3D;
      if (fc.kind === 'ray') {
        const res = createStingray(fc.scale);
        fg = res.rg;
        tailPivot = res.tailPivot;
      } else if (fc.kind === 'koi') {
        const res = createFish(koiOrangeMat, mats.stuccoWhite, fc.scale, true);
        fg = res.fg;
        tailPivot = res.tailPivot;
      } else if (fc.kind === 'clown') {
        const res = createFish(clownFishMat, mats.stuccoWhite, fc.scale, true);
        fg = res.fg;
        tailPivot = res.tailPivot;
      } else if (fc.kind === 'tang') {
        const res = createFish(mats.trimBlue, goldFishMat, fc.scale, false);
        fg = res.fg;
        tailPivot = res.tailPivot;
      } else if (fc.kind === 'gold') {
        const res = createFish(goldFishMat, koiOrangeMat, fc.scale, false);
        fg = res.fg;
        tailPivot = res.tailPivot;
      } else {
        const res = createFish(mats.trimPink, goldFishMat, fc.scale, false);
        fg = res.fg;
        tailPivot = res.tailPivot;
      }

      pondGroup.add(fg);
      pondSwimmers.push({
        group: fg,
        tail: tailPivot,
        cx: fc.cx,
        cz: fc.cz,
        rx: fc.rx,
        rz: fc.rz,
        baseY: fc.kind === 'ray' ? 0.15 : 0.2,
        speed: fc.speed,
        phase: fc.phase,
        dir: fc.dir,
        wiggleSpeed: 11.0,
        bobAmp: 0.045,
      });
    }

    tagClickable(pondGroup, 'pond');
    scene.add(pondGroup);
    clickableRoots.push(pondGroup);
  }

  // =========================================================
  // 15. บ้านพักครู (Teacher Residence - Top-Right Corner)
  // =========================================================
  {
    const g = new THREE.Group();
    g.position.set(45, 0, -27);

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.3, 6.8)), mats.concrete);
    plinth.position.y = 0.15;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 4.6, 5.6)), mats.stuccoCream);
    body.position.y = 2.6;

    const balcony = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.25, 1.6)), mats.woodDark);
    balcony.position.set(0, 2.6, 3.1);
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(5.2, 2.2, 4)), mats.trimGreen);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.0;

    g.add(plinth, body, balcony, roof);

    for (const wx of [-1.4, 1.4]) {
      const w1 = createWindowUnit(1.1, 1.0, mats.woodDark, mats.windowGlow, disposableGeometries, mats.windowBeam);
      w1.position.set(wx, 1.6, 2.84);
      const w2 = createWindowUnit(1.1, 1.0, mats.woodDark, mats.windowGlow, disposableGeometries, mats.windowBeam);
      w2.position.set(wx, 3.7, 2.84);
      const bw1 = createWindowUnit(1.1, 1.0, mats.woodDark, mats.windowGlow, disposableGeometries, mats.windowBeam);
      bw1.rotation.y = Math.PI;
      bw1.position.set(wx, 1.6, -2.84);
      const bw2 = createWindowUnit(1.1, 1.0, mats.woodDark, mats.windowGlow, disposableGeometries, mats.windowBeam);
      bw2.rotation.y = Math.PI;
      bw2.position.set(wx, 3.7, -2.84);
      g.add(w1, w2, bw1, bw2);
    }

    const houseLight = new THREE.PointLight(0xffd275, 0, 16, 1.5);
    houseLight.position.set(0, 2.4, 4.2);
    g.add(houseLight);
    buildingLights.push(houseLight);

    tagClickable(g, 'b15');
    scene.add(g);
    clickableRoots.push(g);
  }

  return {
    flagGeometry,
    flagBasePositions,
    carouselGroup,
    pondSwimmers,
    buildingLights,
    clickableRoots,
    disposableGeometries,
    disposableTextures,
    disposableMaterials,
  };
}
