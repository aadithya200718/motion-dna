const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function when(m) {
  if (m.trigger === 'scroll-linked') return m.scrollDistance ? `scrubbed over ${m.scrollDistance}px of scroll` : 'scrubbed by scroll';
  const parts = [`${m.duration}ms`];
  if (m.delay > 0) parts.push(`after ${m.delay}ms`);
  if (m.stagger) parts.push(`staggered by ${m.stagger}ms`);
  if (m.iterations === 'infinite') parts.push('looping');
  return parts.join(', ');
}

function fitNote(m) {
  if (!m.easingName) return '';
  return m.fitError > 0.1
    ? ` (rough guess: no preset fits well, error ${m.fitError}; likely a spring, a chained tween or an interrupted one)`
    : ` (fitted: ${m.easingName}, error ${m.fitError})`;
}

export function toMarkdown(dna) {
  const out = [
    '# Motion spec', '',
    `Measured from ${dna.url} at ${dna.viewport.width}x${dna.viewport.height}.`,
    'It describes timing and behaviour only. Bring your own content, artwork and brand.', '',
    '## Tokens', '', '```css', ':root {',
    ...dna.durations.slice(0, 5).map((d, i) => `  --motion-duration-${i + 1}: ${d.value}ms; /* seen ${d.count}x */`),
    ...dna.easings.slice(0, 5).map((e, i) => `  --motion-ease-${i + 1}: ${e.value}; /* seen ${e.count}x */`),
    '}', '```', '',
    '## Motions', '',
  ];
  if (!dna.motions.length) out.push('None observed.', '');
  dna.motions.forEach((m, i) => {
    out.push(`### ${i + 1}. ${m.label}`, '');
    out.push(`- Timing: ${when(m)}`);
    out.push(`- Easing: \`${m.easing}\`${fitNote(m)}`);
    out.push(`- Used by: ${plural(m.count, 'element')}, via ${m.source}`, '');
    out.push('```json', JSON.stringify(m.keyframes, null, 2), '```', '');
  });
  if (dna.interactions.length) {
    out.push('## Interaction transitions', '', '| Property | Duration | Easing | Controls |', '|---|---|---|---|');
    dna.interactions.forEach((t) => out.push(`| ${t.property} | ${t.duration}ms | \`${t.easing}\` | ${t.count} |`));
    out.push('');
  }
  out.push('## Accessibility', '');
  out.push(dna.respectsReducedMotion
    ? 'The page has a `prefers-reduced-motion` rule. Keep one in your version.'
    : 'No readable `prefers-reduced-motion` rule was found. Add one in your version.', '');
  if (dna.libraries.length) out.push('## Libraries detected', '', dna.libraries.join(', '), '');
  if (dna.notes.length) out.push('## Limits of this capture', '', ...dna.notes.map((n) => `- ${n}`), '');
  return out.join('\n');
}

export function toDemo(dna) {
  const data = JSON.stringify(dna.motions).replace(/</g, '\\u003c');
  const rows = dna.motions.map((m, i) => `
    <article>
      <div class="stage"><div class="chip" data-i="${i}"></div></div>
      <h2>${esc(m.label)}</h2>
      <p>${esc(when(m))}</p>
      <canvas data-i="${i}" width="240" height="120" role="img" aria-label="Easing curve ${esc(m.easing)}"></canvas>
      <code>${esc(m.easing)}</code>
    </article>`).join('');
  return `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Motion spec for ${esc(dna.url)}</title>
<style>
:root{--ink:#17211c;--paper:#e9efe6;--line:#b9c6b8;--hot:#e2452b}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.5 "Segoe UI",system-ui,sans-serif}
header{padding:48px clamp(20px,5vw,72px) 28px;display:flex;flex-wrap:wrap;gap:20px;justify-content:space-between;align-items:end}
h1{font-size:clamp(28px,4.4vw,56px);line-height:1.02;letter-spacing:-.03em;margin:0;max-width:18ch;overflow-wrap:anywhere}
button{font:inherit;font-weight:600;padding:12px 20px;border:0;background:var(--ink);color:var(--paper);cursor:pointer}
button:focus-visible{outline:3px solid var(--hot);outline-offset:3px}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));border-top:1px solid var(--line)}
article{padding:20px clamp(20px,2vw,28px) 26px;border-right:1px solid var(--line);border-bottom:1px solid var(--line);min-width:0}
.stage{height:190px;display:grid;place-items:center;overflow:hidden}.chip{width:84px;height:84px;background:var(--hot)}
h2{font-size:18px;margin:8px 0 0}p{margin:2px 0 10px}canvas{display:block;width:100%;max-width:240px}code{font-size:12px;overflow-wrap:anywhere}
</style>
<header><h1>${esc(dna.url.replace(/^https?:\/\//, ''))}</h1><button id="play">Replay all</button></header>
<main>${rows || '<article><p>No motion was observed on this page.</p></article>'}</main>
<script>
const motions=${data};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Long travel is shortened so it stays inside its frame. MOTION.md keeps the real distances.
function fit(frames){const px=/-?\\d+(\\.\\d+)?(?=px)/g;const max=Math.max(1,...frames.flatMap(f=>((f.transform||'')+(f.translate||'')).match(px)||[]).map(n=>Math.abs(n)));
  const k=Math.min(1,95/max),shrink=v=>v&&v.replace(px,n=>(n*k).toFixed(1));return frames.map(f=>({...f,...(f.transform&&{transform:shrink(f.transform)}),...(f.translate&&{translate:shrink(f.translate)})}))}
function play(){document.querySelectorAll('.chip').forEach(el=>{const m=motions[el.dataset.i];el.getAnimations().forEach(a=>a.cancel());
  const linked=m.trigger==='scroll-linked';
  try{el.animate(fit(m.keyframes),{duration:linked?1600:Math.max(m.duration,1),delay:Math.max(m.delay,0),easing:m.source==='script'?m.easing:'linear',iterations:m.iterations==='infinite'?Infinity:m.iterations,direction:m.direction,fill:'both'})}catch(e){el.title='This motion cannot be replayed here'}})}
function curve(){document.querySelectorAll('canvas').forEach(c=>{const m=motions[c.dataset.i],x=c.getContext('2d');const probe=document.createElement('i');document.body.append(probe);
  const a=probe.animate([{opacity:0},{opacity:1}],{duration:1000,easing:m.easing,fill:'both'});a.pause();x.strokeStyle='#17211c';x.lineWidth=2;x.beginPath();
  for(let i=0;i<=60;i++){a.currentTime=i*1000/60;const p=a.effect.getComputedTiming().progress??1;x[i?'lineTo':'moveTo'](8+i*3.7,96-p*72)}x.stroke();probe.remove()})}
curve();if(!reduce)play();document.getElementById('play').onclick=play;
</script></html>
`;
}
