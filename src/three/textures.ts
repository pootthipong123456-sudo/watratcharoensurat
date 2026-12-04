import * as THREE from 'three';

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createSchoolSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  // Bright warm yellow background
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Royal blue & deep navy border frame
  ctx.strokeStyle = '#1E3A8A';
  ctx.lineWidth = 18;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 6;
  ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);

  // Cute stylized crest on left
  const cx = 135;
  const cy = 160;
  ctx.fillStyle = '#1E3A8A';
  ctx.beginPath();
  ctx.arc(cx, cy, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1E3A8A';
  ctx.font = 'bold 34px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ว.ร.จ.', cx, cy + 2);

  // School Name (Royal Blue)
  ctx.fillStyle = '#1E3A8A';
  ctx.font = 'bold 64px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('โรงเรียนวัดราษฏร์เจริญ', 230, 128);

  // Subtitle (Blue)
  ctx.fillStyle = '#1D4ED8';
  ctx.font = '600 30px "Noto Sans Thai", sans-serif';
  ctx.fillText('สำนักงานเขตพื้นที่การศึกษาประถมศึกษาสุราษฎร์ธานี เขต 1', 234, 206);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createGateArchBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#78350F';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = '#FEF3C7';
  ctx.font = 'bold 52px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('โรงเรียนวัดราษฏร์เจริญ', canvas.width / 2, canvas.height / 2 + 2);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createThaiFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  const h = canvas.height;
  // Standard Thai flag ratios: 1 : 1 : 2 : 1 : 1 (total 6)
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, 0, 256, h / 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, h / 6, 256, h / 6);
  ctx.fillStyle = '#1E3A8A';
  ctx.fillRect(0, (h * 2) / 6, 256, (h * 2) / 6);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, (h * 4) / 6, 256, h / 6);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(0, (h * 5) / 6, 256, h / 6);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createFootballFieldTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Lush deeper green surrounding turf
  ctx.fillStyle = '#23963F';
  ctx.fillRect(0, 0, 1024, 640);

  const cx = 512;
  const cy = 320;
  const straightHalf = 210;
  const outerR = 294;
  const innerR = 216;

  const drawStadiumPath = (radius: number) => {
    ctx.beginPath();
    ctx.arc(cx - straightHalf, cy, radius, Math.PI / 2, (Math.PI * 3) / 2);
    ctx.lineTo(cx + straightHalf, cy - radius);
    ctx.arc(cx + straightHalf, cy, radius, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
  };

  // Running track outer bright coral red
  drawStadiumPath(outerR);
  ctx.fillStyle = '#FF4757';
  ctx.fill();

  // Track white lane lines
  ctx.strokeStyle = 'rgba(255,255,255,0.84)';
  ctx.lineWidth = 3;
  for (let r = innerR + 15; r < outerR; r += 19) {
    drawStadiumPath(r);
    ctx.stroke();
  }

  // Track outer & inner white border
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  drawStadiumPath(outerR - 3);
  ctx.stroke();
  drawStadiumPath(innerR);
  ctx.stroke();

  // Inner grass field
  drawStadiumPath(innerR - 3);
  ctx.fillStyle = '#28A745';
  ctx.fill();

  // Mowed grass stripes clipped to inner field
  ctx.save();
  drawStadiumPath(innerR - 4);
  ctx.clip();
  ctx.fillStyle = '#1E8438';
  for (let x = 80; x < 950; x += 64) {
    ctx.fillRect(x, 60, 32, 520);
  }
  ctx.restore();

  // Soccer pitch lines
  const pLeft = 178;
  const pRight = 846;
  const pTop = 142;
  const pBot = 498;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5;
  ctx.strokeRect(pLeft, pTop, pRight - pLeft, pBot - pTop);

  // Center line & circle
  ctx.beginPath();
  ctx.moveTo(cx, pTop);
  ctx.lineTo(cx, pBot);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes
  ctx.strokeRect(pLeft, cy - 86, 76, 172);
  ctx.strokeRect(pRight - 76, cy - 86, 76, 172);
  ctx.strokeRect(pLeft, cy - 42, 30, 84);
  ctx.strokeRect(pRight - 30, cy - 42, 30, 84);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createBasketballCourtTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Outer vibrant candy-coral apron
  ctx.fillStyle = '#FF3366';
  ctx.fillRect(0, 0, 768, 512);

  // Inner bright sunny orange-gold court
  ctx.fillStyle = '#FFD026';
  ctx.fillRect(42, 42, 684, 428);

  // Key areas (bright orange)
  ctx.fillStyle = '#FF8826';
  ctx.fillRect(42, 186, 120, 140);
  ctx.fillRect(606, 186, 120, 140);

  // White court lines
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.strokeRect(42, 42, 684, 428);

  // Center line & circle
  ctx.beginPath();
  ctx.moveTo(384, 42);
  ctx.lineTo(384, 470);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(384, 256, 56, 0, Math.PI * 2);
  ctx.stroke();

  // Key boxes & 3-point arcs
  ctx.strokeRect(42, 186, 120, 140);
  ctx.strokeRect(606, 186, 120, 140);

  ctx.beginPath();
  ctx.arc(162, 256, 46, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(606, 256, 46, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(90, 256, 152, -Math.PI / 2.2, Math.PI / 2.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(678, 256, 152, Math.PI - Math.PI / 2.2, Math.PI + Math.PI / 2.2);
  ctx.stroke();

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D97706';
  ctx.fillRect(0, 0, 256, 256);

  const colors = ['#F59E0B', '#D97706', '#EA580C', '#B45309'];
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = colors[(y / 16) % colors.length];
    ctx.fillRect(0, y, 256, 14);
    ctx.fillStyle = 'rgba(120, 53, 15, 0.28)';
    ctx.fillRect(0, y + 14, 256, 2);
  }

  return finalizeColorTexture(canvas, maxAnisotropy, 3, 2);
}

export function createRoadTexture(maxAnisotropy: number, repeatLen = 6): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#78889E';
  ctx.fillRect(0, 0, 256, 256);

  // Bright curb edges
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, 14, 256);
  ctx.fillRect(242, 0, 14, 256);

  // Center dashed line
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(123, 24, 10, 92);
  ctx.fillRect(123, 148, 10, 92);

  return finalizeColorTexture(canvas, maxAnisotropy, 1, repeatLen);
}

export function createTileWalkwayTexture(
  maxAnisotropy: number,
  rx = 4,
  ry = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  return finalizeColorTexture(canvas, maxAnisotropy, rx, ry);
}

export function createWindowLightBeamTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, 'rgba(255, 240, 160, 0.92)');
  grad.addColorStop(0.32, 'rgba(255, 224, 110, 0.45)');
  grad.addColorStop(0.72, 'rgba(255, 200, 70, 0.14)');
  grad.addColorStop(1.0, 'rgba(255, 190, 50, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

export function createPierSignTexture(
  maxAnisotropy: number,
  berthLabel: string,
  accentBg: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = accentBg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 54px "Prompt", "Noto Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`FERRY ${berthLabel}`, canvas.width / 2, 74);

  ctx.fillStyle = '#FEF9C3';
  ctx.font = '600 32px "Noto Sans Thai", sans-serif';
  ctx.fillText('ท่าเทียบเรือโดยสาร', canvas.width / 2, 138);

  return finalizeColorTexture(canvas, maxAnisotropy);
}

