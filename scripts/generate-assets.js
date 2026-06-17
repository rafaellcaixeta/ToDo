/**
 * Gera os assets PNG do Prioriza (icon, splash, adaptive-icon)
 * usando apenas Node.js nativo (zlib para compressão PNG).
 * Execute: node scripts/generate-assets.js
 */

const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const DIR = path.join(__dirname, '..', 'assets', 'images')

function crc32(buf) {
  const table = []
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[i] = c
  }
  let crc = 0xffffffff
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const crcInput = Buffer.concat([typeBytes, data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(crcInput), 0)
  return Buffer.concat([len, typeBytes, data, crcBuf])
}

function createPNG(width, height, pixels) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

  const ihdrData = Buffer.alloc(13)
  ihdrData.writeUInt32BE(width, 0)
  ihdrData.writeUInt32BE(height, 4)
  ihdrData[8] = 8  // bit depth
  ihdrData[9] = 2  // color type RGB
  ihdrData[10] = 0; ihdrData[11] = 0; ihdrData[12] = 0
  const ihdr = chunk('IHDR', ihdrData)

  const rowSize = width * 3
  const raw = Buffer.alloc(height * (rowSize + 1))
  for (let y = 0; y < height; y++) {
    raw[y * (rowSize + 1)] = 0 // filter byte
    for (let x = 0; x < width; x++) {
      const px = pixels[y * width + x]
      raw[y * (rowSize + 1) + 1 + x * 3] = (px >> 16) & 0xff
      raw[y * (rowSize + 1) + 2 + x * 3] = (px >> 8) & 0xff
      raw[y * (rowSize + 1) + 3 + x * 3] = px & 0xff
    }
  }
  const compressed = zlib.deflateSync(raw)
  const idat = chunk('IDAT', compressed)
  const iend = chunk('IEND', Buffer.alloc(0))

  return Buffer.concat([sig, ihdr, idat, iend])
}

function fillPixels(w, h, color) {
  return new Array(w * h).fill(color)
}

function drawCircle(pixels, w, cx, cy, r, color) {
  for (let y = 0; y < pixels.length / w; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx, dy = y - cy
      if (dx * dx + dy * dy <= r * r) pixels[y * w + x] = color
    }
  }
}

function drawText_P(pixels, w, h, color) {
  // Desenha um "P" estilizado simples — bloco de pixels
  const scale = Math.floor(h / 8)
  const ox = Math.floor(w * 0.33)
  const oy = Math.floor(h * 0.2)

  for (let row = 0; row < 6 * scale; row++) {
    for (let col = 0; col < scale; col++) {
      pixels[(oy + row) * w + (ox + col)] = color
    }
  }
  for (let row = 0; row < 3 * scale; row++) {
    for (let col = scale; col < 3 * scale; col++) {
      pixels[(oy + row) * w + (ox + col)] = color
    }
  }
  for (let col = scale; col < 3 * scale; col++) {
    pixels[(oy + 3 * scale) * w + (ox + col)] = color
  }
}

const VERDE = 0x5C7A4E
const CREME = 0xF5F0E4

console.log('Gerando assets...')

// icon.png (1024x1024) — fundo verde, "P" creme
{
  const W = 1024, H = 1024
  const px = fillPixels(W, H, VERDE)
  drawText_P(px, W, H, CREME)
  fs.writeFileSync(path.join(DIR, 'icon.png'), createPNG(W, H, px))
  console.log('✓ icon.png (1024x1024)')
}

// splash.png (2048x2048) — fundo creme
{
  const W = 512, H = 512
  const px = fillPixels(W, H, CREME)
  const centerX = Math.floor(W / 2), centerY = Math.floor(H / 2)
  drawCircle(px, W, centerX, centerY, Math.floor(W * 0.35), VERDE)
  drawText_P(px, W, H, CREME)
  fs.writeFileSync(path.join(DIR, 'splash.png'), createPNG(W, H, px))
  console.log('✓ splash.png (512x512 placeholder)')
}

// adaptive-icon.png (1024x1024) — fundo creme, círculo verde
{
  const W = 1024, H = 1024
  const px = fillPixels(W, H, CREME)
  drawCircle(px, W, Math.floor(W / 2), Math.floor(H / 2), Math.floor(W * 0.4), VERDE)
  drawText_P(px, W, H, CREME)
  fs.writeFileSync(path.join(DIR, 'adaptive-icon.png'), createPNG(W, H, px))
  console.log('✓ adaptive-icon.png (1024x1024)')
}

console.log('\nAssets gerados em assets/images/')
