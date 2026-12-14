import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const outputDirectory = path.join(scriptDirectory, '..', 'public', 'textures');
const webpQuality = 80;

function grainTile(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <rect width="100%" height="100%" filter="url(#grain)"/>
  </svg>`;
}

function creaseSheet(size, diffuseConstant, elevation) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <filter id="crumple" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="turbulence" baseFrequency="0.0065" numOctaves="4" seed="11" stitchTiles="stitch"/>
      <feDiffuseLighting lighting-color="#ffffff" surfaceScale="2.4" diffuseConstant="${diffuseConstant}">
        <feDistantLight azimuth="225" elevation="${elevation}"/>
      </feDiffuseLighting>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <rect width="100%" height="100%" filter="url(#crumple)"/>
  </svg>`;
}

const textures = [
  { fileName: 'paper-grain.webp', size: 220, markup: grainTile(220) },
  { fileName: 'paper-creases-light.webp', size: 900, markup: creaseSheet(900, 1.1, 62) },
  { fileName: 'paper-creases-dark.webp', size: 900, markup: creaseSheet(900, 1, 30) },
];

await mkdir(outputDirectory, { recursive: true });
const browser = await chromium.launch();
try {
  for (const texture of textures) {
    const page = await browser.newPage({ viewport: { width: texture.size, height: texture.size } });
    await page.setContent(`<!DOCTYPE html><html><body style="margin:0">${texture.markup}</body></html>`);
    const screenshot = await page.screenshot({ clip: { x: 0, y: 0, width: texture.size, height: texture.size }, timeout: 180000 });
    await page.close();
    const webp = await sharp(screenshot).grayscale().webp({ quality: webpQuality }).toBuffer();
    await writeFile(path.join(outputDirectory, texture.fileName), webp);
    console.log(`${texture.fileName}: ${Math.round(webp.length / 1024)} KB`);
  }
} finally {
  await browser.close();
}
