import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const primary = [20, 95, 140, 255];
const white = [255, 255, 255, 255];
const transparent = [0, 0, 0, 0];

function createIcon(size, maskable = false) {
  const pixels = new Uint8Array(size * size * 4);
  const scale = size / 512;
  const radius = maskable ? 0 : 108 * scale;
  const shield = [
    [256, 100], [388, 158], [388, 270], [374, 337], [337, 385],
    [256, 420], [175, 385], [138, 337], [124, 270], [124, 158],
  ].map(([x, y]) => [x * scale, y * scale]);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let color = maskable ? primary : roundedRectPixel(x, y, size, radius) ? primary : transparent;
      if (insidePolygon(x, y, shield)) color = white;
      const inVerticalCross = x >= 238 * scale && x < 274 * scale && y >= 181 * scale && y < 337 * scale;
      const inHorizontalCross = x >= 180 * scale && x < 332 * scale && y >= 239 * scale && y < 279 * scale;
      if (inVerticalCross || inHorizontalCross) color = primary;
      const offset = (y * size + x) * 4;
      pixels.set(color, offset);
    }
  }
  return encodePng(size, pixels);
}

function createNotificationIcon(size) {
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const vertical = x >= size * 0.42 && x < size * 0.58 && y >= size * 0.16 && y < size * 0.84;
      const horizontal = x >= size * 0.16 && x < size * 0.84 && y >= size * 0.42 && y < size * 0.58;
      pixels.set(vertical || horizontal ? white : transparent, (y * size + x) * 4);
    }
  }
  return encodePng(size, pixels);
}

function roundedRectPixel(x, y, size, radius) {
  const nearestX = Math.max(radius, Math.min(x, size - radius));
  const nearestY = Math.max(radius, Math.min(y, size - radius));
  return (x - nearestX) ** 2 + (y - nearestY) ** 2 <= radius ** 2;
}

function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function encodePng(size, pixels) {
  const raw = new Uint8Array((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    raw.set(pixels.subarray(y * size * 4, (y + 1) * size * 4), row + 1);
  }
  const chunks = [
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', uint32(size, size)),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ];
  return Buffer.concat(chunks);
}

function uint32(width, height) {
  const buffer = Buffer.alloc(13);
  buffer.writeUInt32BE(width, 0);
  buffer.writeUInt32BE(height, 4);
  buffer[8] = 8;
  buffer[9] = 6;
  return buffer;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])) >>> 0);
  return Buffer.concat([length, typeBuffer, data, checksum]);
}

function crc32(buffer) {
  let crc = -1;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return crc ^ -1;
}

writeFileSync('public/pwa-192.png', createIcon(192));
writeFileSync('public/pwa-512.png', createIcon(512));
writeFileSync('public/pwa-maskable-512.png', createIcon(512, true));
writeFileSync('public/apple-touch-icon.png', createIcon(180));
mkdirSync('native-assets', { recursive: true });
writeFileSync('native-assets/ic_stat_notification.png', createNotificationIcon(96));
console.log('PWA and notification icons generated');
