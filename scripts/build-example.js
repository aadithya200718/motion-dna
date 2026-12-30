// Regenerates examples/output and docs/index.html from the bundled fixture site.
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { capture } from '../src/capture.js';
import { analyze } from '../src/analyze.js';
import { toDemo, toMarkdown } from '../src/render.js';

const root = new URL('../', import.meta.url);
const html = await readFile(new URL('examples/fixture/index.html', root));
const server = createServer((_, res) => res.setHeader('content-type', 'text/html').end(html)).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const dna = analyze(await capture(`http://127.0.0.1:${server.address().port}/`), 'Tidewater, the sample site');
server.close();
await mkdir(new URL('examples/output/', root), { recursive: true });
await writeFile(new URL('examples/output/MOTION.md', root), toMarkdown(dna));
await writeFile(new URL('examples/output/motion.json', root), JSON.stringify(dna, null, 2));
await writeFile(new URL('docs/index.html', root), toDemo(dna));
