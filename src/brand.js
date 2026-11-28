// Optional official logo files. Drop them in public/brand/ with these names:
//   theta-xi-logo.svg (or .png / .webp)
//   georgia-tech-logo.svg (or .png / .webp)
// When a file is missing, the site falls back to a typographic monogram/wordmark.
import { existsSync } from 'node:fs';

const EXTENSIONS = ['svg', 'png', 'webp'];

function find(publicDir, base) {
  for (const ext of EXTENSIONS) {
    if (existsSync(new URL(`brand/${base}.${ext}`, publicDir))) return `/static/brand/${base}.${ext}`;
  }
  return null;
}

export function detectBrand(publicDir = new URL('../public/', import.meta.url)) {
  return {
    thetaXiLogo: find(publicDir, 'theta-xi-logo'),
    georgiaTechLogo: find(publicDir, 'georgia-tech-logo'),
  };
}
