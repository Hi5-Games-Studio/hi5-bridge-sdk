#!/usr/bin/env node
'use strict';
// Builds the neutral HTML5 build in dist/: index.html (with the two H5 markers), game, Phaser, Hi5 SDK, hi5-build.json.
// No bundler on purpose; with Vite the same rules apply (base: './', markers kept in index.html).
const fs = require('fs');
const path = require('path');
const here = __dirname, dist = path.join(here, 'dist');
const phaserDir = path.dirname(require.resolve('phaser/package.json', { paths: [here] }));
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
const copy = (from, to) => fs.copyFileSync(from, path.join(dist, to));
copy(path.join(here, 'index.html'), 'index.html');
copy(path.join(here, 'src/game.js'), 'game.js');
copy(path.join(phaserDir, 'dist/phaser.min.js'), 'phaser.min.js');
for (const f of ['hi5-sdk.js', 'hi5-sdk-phaser.js']) copy(path.join(here, '../../dist', f), f);

// 2 s looping tone (so the QA tool can measure that the game goes silent during ads).
const rate = 22050, n = rate * 2, wav = Buffer.alloc(44 + n * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22); wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 330 * i / rate) * 6000), 44 + i * 2);
fs.writeFileSync(path.join(dist, 'music.wav'), wav);

const info = {
  name: 'Hi5 Sample Phaser Basic',   // save namespace when the portal config has no game id
  engine: 'phaser',
  engineVersion: require(path.join(phaserDir, 'package.json')).version,
  sdkVersion: require('../../package.json').version,
  buildVersion: require('./package.json').version
};
fs.writeFileSync(path.join(dist, 'hi5-build.json'), JSON.stringify(info, null, 2) + '\n');
console.log('dist/ built: Phaser ' + info.engineVersion + ', Hi5 SDK ' + info.sdkVersion);
