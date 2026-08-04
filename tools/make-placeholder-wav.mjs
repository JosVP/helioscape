// Generates an obvious placeholder WAV tone.
// Usage: node tools/make-placeholder-wav.mjs <out> [ms] [freq] [sine|square] [sweepTo]
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [out, msArg, freqArg, wave = 'sine', sweepArg] = process.argv.slice(2);
if (!out) process.exit(1);

const ms = Number(msArg ?? 200);
const f0 = Number(freqArg ?? 660);
const f1 = sweepArg ? Number(sweepArg) : f0;
const rate = 44100;
const sampleCount = Math.floor((rate * ms) / 1000);
const data = Buffer.alloc(sampleCount * 2);

for (let index = 0; index < sampleCount; index += 1) {
  const time = index / rate;
  const progress = index / sampleCount;
  const frequency = f0 + (f1 - f0) * progress;
  const phase = 2 * Math.PI * frequency * time;
  const raw = wave === 'square' ? (Math.sin(phase) >= 0 ? 1 : -1) : Math.sin(phase);
  const envelope = Math.min(1, progress * 20) * Math.min(1, (1 - progress) * 8);
  const sample = Math.max(-1, Math.min(1, raw * envelope * 0.35));
  data.writeInt16LE((sample * 32767) | 0, index * 2);
}

const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(rate, 24);
header.writeUInt32LE(rate * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.concat([header, data]));
