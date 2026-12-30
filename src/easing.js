// Easing maths: evaluate cubic-beziers and find which one best matches sampled progress.

export const PRESETS = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
  'sine.out': [0.61, 1, 0.88, 1],
  'quad.out': [0.5, 1, 0.89, 1],
  'cubic.out': [0.33, 1, 0.68, 1],
  'quart.out': [0.25, 1, 0.5, 1],
  'expo.out': [0.16, 1, 0.3, 1],
  'back.out': [0.34, 1.56, 0.64, 1],
  'quad.in': [0.11, 0, 0.5, 0],
  'cubic.in': [0.32, 0, 0.67, 0],
  'expo.in': [0.7, 0, 0.84, 0],
  'sine.inOut': [0.37, 0, 0.63, 1],
  'cubic.inOut': [0.65, 0, 0.35, 1],
  'quart.inOut': [0.76, 0, 0.24, 1],
  'expo.inOut': [0.87, 0, 0.13, 1],
};

const axis = (t, a, b) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;

export function bezier([x1, y1, x2, y2], x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (axis(mid, x1, x2) < x) lo = mid;
    else hi = mid;
  }
  return axis((lo + hi) / 2, y1, y2);
}

/** samples: [[time 0..1, progress], ...]. Returns the closest preset and its RMS error. */
export function fitEasing(samples) {
  let best = { name: 'linear', error: Infinity };
  for (const [name, points] of Object.entries(PRESETS)) {
    const sum = samples.reduce((acc, [t, p]) => acc + (bezier(points, t) - p) ** 2, 0);
    const error = Math.sqrt(sum / samples.length);
    if (error < best.error) best = { name, error };
  }
  const points = PRESETS[best.name];
  return { name: best.name, css: `cubic-bezier(${points.join(', ')})`, error: +best.error.toFixed(3) };
}
