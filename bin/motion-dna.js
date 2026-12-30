#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { capture } from '../src/capture.js';
import { analyze } from '../src/analyze.js';
import { toDemo, toMarkdown } from '../src/render.js';

const HELP = `motion-dna <url> [options]

  -o, --out <dir>      Output folder (default: motion-dna-out)
      --width <px>     Viewport width (default: 1440)
      --height <px>    Viewport height (default: 900)
      --max-scroll <px> How far to scroll (default: 12000)
      --headed         Show the browser while it works
  -h, --help`;

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string', short: 'o', default: 'motion-dna-out' },
      width: { type: 'string', default: '1440' },
      height: { type: 'string', default: '900' },
      'max-scroll': { type: 'string', default: '12000' },
      headed: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (values.help || !positionals[0]) {
    console.log(HELP);
    process.exit(values.help ? 0 : 1);
  }
  const url = new URL(/^[a-z]+:\/\//i.test(positionals[0]) ? positionals[0] : `https://${positionals[0]}`);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only http and https URLs are supported.');
  const [width, height, maxScroll] = [values.width, values.height, values['max-scroll']].map(Number);
  if (![width, height, maxScroll].every((n) => Number.isFinite(n) && n > 0)) throw new Error('Sizes must be positive numbers.');

  console.log(`Watching ${url.href}`);
  const dna = analyze(await capture(url.href, { width, height, maxScroll, headless: !values.headed }), url.origin + url.pathname);
  const out = resolve(values.out);
  await mkdir(out, { recursive: true });
  await Promise.all([
    writeFile(join(out, 'motion.json'), JSON.stringify(dna, null, 2)),
    writeFile(join(out, 'MOTION.md'), toMarkdown(dna)),
    writeFile(join(out, 'demo.html'), toDemo(dna)),
  ]);
  console.log(`Found ${dna.motions.length} distinct motions and ${dna.interactions.length} interaction transitions.`);
  dna.notes.forEach((n) => console.log(`Note: ${n}`));
  console.log(`Wrote MOTION.md, motion.json and demo.html to ${out}`);
} catch (error) {
  console.error(`motion-dna: ${error.message}`);
  process.exitCode = 1;
}
