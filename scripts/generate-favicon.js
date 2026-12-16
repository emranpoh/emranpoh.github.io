#!/usr/bin/env node

/**
 * Generate favicon sizes from assets/images-source/contact.png
 * Outputs: favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png, icon-192/512.png,
 * and favicon.ico (16, 32, 48) at the site root and in assets/images. Browsers fetch
 * /favicon.ico directly for pages without <link rel="icon">, such as PDFs, so it must
 * be regenerated whenever the icon changes.
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const INPUT = path.join(__dirname, '../assets/images-source/contact.png');
const OUTPUT_DIR = path.join(__dirname, '../assets/images');

const SIZES = [
  { name: 'favicon-16x16.png', size: 16 },
  { name: 'favicon-32x32.png', size: 32 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
];

async function main() {
  const image = sharp(INPUT);

  for (const { name, size } of SIZES) {
    const outPath = path.join(OUTPUT_DIR, name);
    await image
      .clone()
      .resize(size, size)
      .png({ compressionLevel: 9 })
      .toFile(outPath);
    console.log(`Created ${name}`);
  }

  // favicon.ico: ICO container holding PNG images (supported by all current browsers).
  const icoSizes = [16, 32, 48];
  const pngs = await Promise.all(icoSizes.map((size) =>
    image.clone().resize(size, size).png({ compressionLevel: 9 }).toBuffer()));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
  let offset = 6 + 16 * pngs.length;
  const entries = pngs.map((png, i) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(icoSizes[i] % 256, 0); e.writeUInt8(icoSizes[i] % 256, 1);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6);
    e.writeUInt32LE(png.length, 8); e.writeUInt32LE(offset, 12);
    offset += png.length;
    return e;
  });
  const ico = Buffer.concat([header, ...entries, ...pngs]);
  for (const out of [path.join(__dirname, '../favicon.ico'), path.join(OUTPUT_DIR, 'favicon.ico')]) {
    fs.writeFileSync(out, ico);
  }
  console.log('Created favicon.ico (16, 32, 48)');

  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
