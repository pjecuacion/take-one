// Draws the app icon (a red record dot on a dark rounded square) with the bundled ffmpeg.
// Run: node scripts/make-icon.js  →  build/icon.png (512×512)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';

const out = path.resolve(import.meta.dirname, '..', 'build', 'icon.png');
fs.mkdirSync(path.dirname(out), { recursive: true });

// Inside a 440 px rounded square (radius 96): dark background; red dot of radius 150 with a soft ring.
const inSquare = "lte(hypot(max(abs(X-256)-124,0),max(abs(Y-256)-124,0)),96)";
const d = 'hypot(X-256,Y-256)';
const pick = (dot, ring, bg) => `if(${inSquare},if(lte(${d},150),${dot},if(lte(${d},176),${ring},${bg})),0)`;
const filter = [
  `r='${pick(225, 120, 19)}'`,
  `g='${pick(29, 24, 22)}'`,
  `b='${pick(72, 40, 28)}'`,
  `a='if(${inSquare},255,0)'`,
].join(':');

execFileSync(ffmpegPath, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-f', 'lavfi', '-i', 'color=c=black:s=512x512,format=rgba',
  '-vf', `geq=${filter}`, '-frames:v', '1', out,
]);
console.log(`wrote ${out}`);
