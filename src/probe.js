// Runs inside the page, before any of its own scripts. Must stay self-contained.
export function probe() {
  const PROPS = ['transform', 'opacity', 'filter', 'clipPath', 'translate', 'scale', 'rotate'];
  const state = { declared: new Map(), tracks: new Map(), ids: new WeakMap(), next: 1 };
  const idOf = (el) => {
    if (!state.ids.has(el)) state.ids.set(el, state.next++);
    return state.ids.get(el);
  };

  // CSS animations, CSS transitions and Web Animations all surface through getAnimations().
  const declared = () => {
    for (const a of document.getAnimations()) {
      const fx = a.effect;
      if (!fx?.target || !fx.getKeyframes) continue;
      const kind = a.constructor.name;
      const name = a.animationName || a.transitionProperty || '';
      const key = `${idOf(fx.target)}|${kind}|${name}|${fx.pseudoElement || ''}`;
      if (state.declared.has(key) || state.declared.size > 3000) continue;
      const t = fx.getTiming();
      const timeline = a.timeline?.constructor?.name || 'DocumentTimeline';
      state.declared.set(key, {
        kind,
        name,
        tag: fx.target.localName,
        scrollLinked: timeline !== 'DocumentTimeline',
        duration: typeof t.duration === 'number' ? t.duration : 0,
        delay: t.delay,
        easing: t.easing,
        iterations: t.iterations === Infinity ? 'infinite' : t.iterations,
        direction: t.direction,
        keyframes: fx.getKeyframes().map(({ composite, computedOffset, ...k }) => ({ ...k, offset: computedOffset })),
      });
    }
  };

  // Script-driven motion (GSAP and friends) shows up as inline style writes. Sample those elements per frame.
  const watch = (el) => {
    if (!(el instanceof HTMLElement || el instanceof SVGElement)) return;
    const id = idOf(el);
    if (state.tracks.has(id) || state.tracks.size >= 250) return;
    state.tracks.set(id, { el, tag: el.localName, samples: [], last: '' });
  };
  const sample = () => {
    const now = performance.now();
    for (const track of state.tracks.values()) {
      if (track.samples.length > 1500 || !track.el.isConnected) continue;
      // A running declared animation is already recorded exactly; do not sample it twice.
      if (track.el.getAnimations().length) continue;
      const cs = getComputedStyle(track.el);
      const m = new DOMMatrixReadOnly(cs.transform === 'none' ? '' : cs.transform);
      const v = [m.m41, m.m42, Math.hypot(m.a, m.b), (Math.atan2(m.b, m.a) * 180) / Math.PI, +cs.opacity];
      const key = v.map((n) => n.toFixed(3)).join();
      if (key !== track.last) track.samples.push([now, window.scrollY, ...v]);
      track.last = key;
    }
  };
  const loop = () => {
    declared();
    sample();
    requestAnimationFrame(loop);
  };
  const start = () => {
    new MutationObserver((records) => records.forEach((r) => watch(r.target))).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['style'],
      subtree: true,
    });
    loop();
  };
  if (document.documentElement) start();
  else document.addEventListener('readystatechange', start, { once: true });

  window.__motionDna = () => {
    const interactive = [...document.querySelectorAll('a, button, input, [role="button"], summary')].slice(0, 400);
    const interactions = interactive.map((el) => {
      const cs = getComputedStyle(el);
      return { tag: el.localName, property: cs.transitionProperty, duration: cs.transitionDuration, delay: cs.transitionDelay, easing: cs.transitionTimingFunction };
    });
    const libraries = {
      GSAP: window.gsap || window.TweenMax,
      ScrollTrigger: window.ScrollTrigger,
      Lenis: window.Lenis || window.lenis || document.documentElement.classList.contains('lenis'),
      'anime.js': window.anime,
      'Three.js': window.THREE || window.__THREE__,
      'Lottie': window.lottie || window.bodymovin,
      Barba: window.barba,
      'Locomotive Scroll': window.LocomotiveScroll,
      Framer: document.querySelector('[data-framer-name]'),
    };
    let reducedMotion = false;
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules) if (rule.conditionText?.includes('prefers-reduced-motion')) reducedMotion = true;
      } catch { /* cross-origin sheet: unreadable by design */ }
    }
    return {
      declared: [...state.declared.values()],
      tracks: [...state.tracks.values()].map(({ tag, samples }) => ({ tag, samples })),
      interactions,
      libraries: Object.keys(libraries).filter((k) => libraries[k]),
      canvases: document.querySelectorAll('canvas').length,
      reducedMotion,
      props: PROPS,
    };
  };
}
