import { fitEasing } from './easing.js';

// Everything read from a page is untrusted and ends up in front of a coding agent,
// so only known motion properties with plain numeric-looking values get through.
const MOTION_PROPS = new Set(['transform', 'opacity', 'filter', 'clipPath', 'translate', 'scale', 'rotate']);
const SAFE_VALUE = /^[\w\s.,()%+\-/]*$/;
const SAFE_EASING = /^(linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|(cubic-bezier|steps|linear)\([\w\s.,%-]*\))$/;

export const safeEasing = (v) => (typeof v === 'string' && v.length < 300 && SAFE_EASING.test(v) ? v : 'ease');
const safeValue = (v) => typeof v === 'string' && v.length < 400 && SAFE_VALUE.test(v) && !/url|expression|var\(/i.test(v);

export function cleanKeyframes(keyframes) {
  const frames = keyframes.map((frame) => {
    const out = { offset: +Number(frame.offset ?? 0).toFixed(4) };
    if (frame.easing && frame.easing !== 'linear') out.easing = safeEasing(frame.easing);
    for (const [prop, value] of Object.entries(frame)) {
      if (MOTION_PROPS.has(prop) && safeValue(String(value))) out[prop] = String(value);
    }
    return out;
  });
  return frames.some((f) => Object.keys(f).some((k) => MOTION_PROPS.has(k))) ? frames : [];
}

const round = (n, step = 1) => Math.round(n / step) * step;
const changedProps = (frames) => [...new Set(frames.flatMap((f) => Object.keys(f).filter((k) => MOTION_PROPS.has(k))))];

export function describe(frames) {
  if (frames.length < 2) return 'motion';
  const [a, b] = [frames[0], frames[frames.length - 1]];
  const bits = [];
  if (a.opacity !== undefined && a.opacity !== b.opacity) bits.push(+a.opacity < +b.opacity ? 'fade in' : 'fade out');
  const text = JSON.stringify(frames);
  if (/translate|matrix/.test(text)) bits.push('move');
  if (/scale/.test(text)) bits.push('scale');
  if (/rotate/.test(text)) bits.push('rotate');
  if (/blur/.test(text)) bits.push('blur');
  if (/clipPath/.test(text)) bits.push('clip');
  return bits.join(' + ') || changedProps(frames).join(' + ') || 'motion';
}

function fromDeclared(list) {
  return list.flatMap((d) => {
    const keyframes = cleanKeyframes(d.keyframes);
    if (keyframes.length < 2 || (!d.duration && !d.scrollLinked)) return [];
    // Browsers report CSS easing on the keyframes and WAAPI easing on the effect.
    const easing = d.easing !== 'linear' ? d.easing : keyframes[0].easing || 'linear';
    return [{
      source: { CSSAnimation: 'css animation', CSSTransition: 'css transition' }[d.kind] || 'web animation',
      trigger: d.scrollLinked ? 'scroll-linked' : d.iterations === 'infinite' ? 'loop' : 'time',
      duration: round(d.duration),
      delay: round(d.delay),
      easing: safeEasing(easing),
      iterations: d.iterations,
      direction: d.direction,
      keyframes,
    }];
  });
}

const CHANNELS = ['x', 'y', 'scale', 'rotate', 'opacity'];
const MIN_TRAVEL = [2, 2, 0.01, 0.5, 0.02];

/** Splits a sampled track into continuous moves; a gap longer than `gap` ms starts a new one. */
export function segments(samples, gap = 140) {
  const out = [];
  let current = [];
  for (const s of samples) {
    if (current.length && s[0] - current[current.length - 1][0] > gap) {
      out.push(current);
      current = [];
    }
    current.push(s);
  }
  if (current.length) out.push(current);
  return out.filter((s) => s.length >= 6);
}

function correlation(a, b) {
  const n = a.length;
  const ma = a.reduce((x, y) => x + y, 0) / n;
  const mb = b.reduce((x, y) => x + y, 0) / n;
  let ab = 0, aa = 0, bb = 0;
  for (let i = 0; i < n; i++) {
    ab += (a[i] - ma) * (b[i] - mb);
    aa += (a[i] - ma) ** 2;
    bb += (b[i] - mb) ** 2;
  }
  return aa && bb ? ab / Math.sqrt(aa * bb) : 0;
}

export function analyzeSegment(seg) {
  const first = seg[0];
  const last = seg[seg.length - 1];
  const travel = CHANNELS.map((_, i) => last[i + 2] - first[i + 2]);
  const moved = travel.map((d, i) => Math.abs(d) >= MIN_TRAVEL[i]);
  if (!moved.some(Boolean)) return null;
  // Judge easing on the channel that moved most relative to its own threshold.
  const lead = travel.reduce((best, d, i) => (Math.abs(d) / MIN_TRAVEL[i] > Math.abs(travel[best]) / MIN_TRAVEL[best] ? i : best), 0);
  const values = seg.map((s) => s[lead + 2]);
  const scrolls = seg.map((s) => s[1]);
  const scrollTravel = Math.abs(last[1] - first[1]);
  const linked = scrollTravel > 80 && Math.abs(correlation(values, scrolls)) > 0.985;
  const span = last[0] - first[0];
  const samples = seg.map((s) => [
    linked ? (s[1] - first[1]) / (last[1] - first[1]) : (s[0] - first[0]) / span,
    (s[lead + 2] - first[lead + 2]) / travel[lead],
  ]);
  const fit = fitEasing(samples);
  const frame = (s, offset) => {
    const f = { offset };
    const [x, y, scale, rotate, opacity] = s.slice(2);
    // Keep only the channels that changed; constant ones are noise in a spec.
    const parts = [];
    if (moved[0] || moved[1]) parts.push(`translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
    if (moved[3]) parts.push(`rotate(${rotate.toFixed(1)}deg)`);
    if (moved[2]) parts.push(`scale(${scale.toFixed(3)})`);
    if (parts.length) f.transform = parts.join(' ');
    if (moved[4]) f.opacity = opacity.toFixed(2);
    return f;
  };
  return {
    source: 'script',
    trigger: linked ? 'scroll-linked' : 'time',
    duration: linked ? 0 : round(span, 10),
    scrollDistance: linked ? round(scrollTravel, 10) : undefined,
    delay: 0,
    easing: fit.css,
    easingName: fit.name,
    fitError: fit.error,
    iterations: 1,
    direction: 'normal',
    keyframes: [frame(first, 0), frame(last, 1)],
  };
}

function group(motions) {
  const groups = new Map();
  for (const m of motions) {
    const bucket = m.source === 'script' ? 50 : 1;
    const shape = m.source === 'script' ? describe(m.keyframes) : JSON.stringify(m.keyframes);
    const key = [m.source, m.trigger, round(m.duration, bucket), m.easing, m.iterations, shape].join('|');
    const g = groups.get(key);
    if (g) {
      g.count++;
      g.delays.push(m.delay);
    } else groups.set(key, { ...m, count: 1, delays: [m.delay] });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).map(({ delays, ...g }) => {
    const steps = [...new Set(delays)].sort((a, b) => a - b);
    const gaps = steps.slice(1).map((d, i) => d - steps[i]);
    const stagger = gaps.length && gaps.every((x) => Math.abs(x - gaps[0]) < 2) ? Math.round(gaps[0]) : undefined;
    return { ...g, delay: steps[0], stagger, label: describe(g.keyframes) };
  });
}

const splitTop = (s) => s.split(/,(?![^(]*\))/).map((x) => x.trim());
const ms = (s) => (s.endsWith('ms') ? parseFloat(s) : parseFloat(s) * 1000);

function interactions(list) {
  const counts = new Map();
  for (const it of list) {
    const props = splitTop(it.property);
    const durations = splitTop(it.duration);
    const easings = splitTop(it.easing);
    props.forEach((property, i) => {
      const duration = ms(durations[i % durations.length]);
      if (!duration || !/^[a-z-]+$/.test(property)) return;
      const entry = { property, duration, easing: safeEasing(easings[i % easings.length]) };
      const key = JSON.stringify(entry);
      counts.set(key, (counts.get(key) || 0) + 1);
    });
  }
  return [...counts].map(([k, count]) => ({ ...JSON.parse(k), count })).sort((a, b) => b.count - a.count).slice(0, 12);
}

export function analyze(raw, url) {
  const scripted = raw.tracks.flatMap((t) => segments(t.samples).map(analyzeSegment).filter(Boolean));
  const motions = group([...fromDeclared(raw.declared), ...scripted]).slice(0, 40);
  const hover = interactions(raw.interactions);
  const tally = (pick) => {
    const m = new Map();
    for (const x of [...motions, ...hover]) {
      const v = pick(x);
      if (v) m.set(v, (m.get(v) || 0) + x.count);
    }
    return [...m].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count }));
  };
  const notes = [];
  if (raw.canvases) notes.push(`${raw.canvases} canvas element(s) found. Motion drawn inside a canvas or WebGL scene is not captured.`);
  if (raw.scrolled < raw.pageScroll) notes.push(`Only the first ${raw.scrolled}px of ${raw.pageScroll}px were scrolled. Raise --max-scroll to see the rest.`);
  if (!motions.length && !hover.length) notes.push('No motion was observed. The page may block automated browsers or start its motion only after a click.');
  return {
    version: 1,
    url,
    viewport: raw.viewport,
    libraries: raw.libraries,
    respectsReducedMotion: raw.reducedMotion,
    durations: tally((x) => x.duration).slice(0, 8),
    easings: tally((x) => x.easing).slice(0, 8),
    motions,
    interactions: hover,
    notes,
  };
}
