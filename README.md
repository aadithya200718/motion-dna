# Motion DNA

**Point it at a website. Get its motion as a spec your coding agent can build from.**

![Left: the sample site. Right: the motion measured from it.](docs/demo.gif)

```sh
npx github:aadithya200718/motion-dna linear.app
```

[See the live demo](https://aadithya200718.github.io/motion-dna/).

You get three files:

| File | What it is |
|---|---|
| `MOTION.md` | Durations, easings, staggers, scroll distances and keyframes, ready to hand to an agent |
| `motion.json` | The same data for scripts |
| `demo.html` | Every motion replayed on plain blocks, with its easing curve |

See [the spec it wrote for the sample site](examples/output/MOTION.md).

## How it works

It opens the page in your installed Chrome or Edge, scrolls through it once and watches.

- **CSS animations, transitions and Web Animations** are read from the browser, so their numbers are exact.
- **Script-driven motion**, such as GSAP, is sampled every frame. Durations are measured, and the easing is the closest of 18 presets, with its error shown.
- **Scroll-linked motion** is recognised when an element's movement tracks the scroll position.

## Use it as an agent skill

Copy `skills/motion-dna` into your agent's skills folder, for example `~/.claude/skills/`. Then ask: "Give my landing page motion like linear.app."

## Options

```
-o, --out <dir>        Output folder (default: motion-dna-out)
    --width <px>       Viewport width (default: 1440)
    --height <px>      Viewport height (default: 900)
    --max-scroll <px>  How far to scroll (default: 12000)
    --headed           Show the browser while it works
```

## What it can't see

- Motion drawn inside canvas or WebGL
- Motion that needs a click, a login or a hover. Hover timings are read from styles, not performed
- Sites that block automated browsers
- Springs and chained tweens are only approximated, and marked as a rough guess

## Fair use

Motion DNA records timing and behaviour. It never saves a site's code, text, images or fonts. Use it to learn from a site, not to clone it.

## Development

```sh
npm install
npm test                        # needs Chrome or Edge
node scripts/build-example.js   # regenerates examples/output and docs/index.html
```

MIT licensed.
