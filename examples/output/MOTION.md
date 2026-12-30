# Motion spec

Measured from Tidewater, the sample site at 1440x900.
It describes timing and behaviour only. Bring your own content, artwork and brand.

## Tokens

```css
:root {
  --motion-duration-1: 900ms; /* seen 4x */
  --motion-duration-2: 180ms; /* seen 2x */
  --motion-duration-3: 2400ms; /* seen 1x */
  --motion-duration-4: 690ms; /* seen 1x */
  --motion-ease-1: cubic-bezier(0.16, 1, 0.3, 1); /* seen 4x */
  --motion-ease-2: cubic-bezier(0.34, 1.56, 0.64, 1); /* seen 2x */
  --motion-ease-3: ease-in-out; /* seen 1x */
  --motion-ease-4: cubic-bezier(0, 0, 1, 1); /* seen 1x */
  --motion-ease-5: cubic-bezier(0.33, 1, 0.68, 1); /* seen 1x */
}
```

## Motions

### 1. fade in + move

- Timing: 900ms, staggered by 80ms
- Easing: `cubic-bezier(0.16, 1, 0.3, 1)`
- Used by: 4 elements, via css animation

```json
[
  {
    "offset": 0,
    "easing": "cubic-bezier(0.16, 1, 0.3, 1)",
    "transform": "translateY(120px)",
    "opacity": "0"
  },
  {
    "offset": 1,
    "easing": "cubic-bezier(0.16, 1, 0.3, 1)",
    "transform": "translateY(0px)",
    "opacity": "1"
  }
]
```

### 2. move

- Timing: 2400ms, looping
- Easing: `ease-in-out`
- Used by: 1 element, via css animation

```json
[
  {
    "offset": 0,
    "easing": "ease-in-out",
    "transform": "translateY(-14px)"
  },
  {
    "offset": 1,
    "easing": "ease-in-out",
    "transform": "translateY(14px)"
  }
]
```

### 3. scale

- Timing: 180ms
- Easing: `cubic-bezier(0.34, 1.56, 0.64, 1)`
- Used by: 1 element, via css transition

```json
[
  {
    "offset": 0,
    "transform": "none"
  },
  {
    "offset": 1,
    "transform": "scale(1.06)"
  }
]
```

### 4. move

- Timing: scrubbed over 2580px of scroll
- Easing: `cubic-bezier(0, 0, 1, 1)` (fitted: linear, error 0)
- Used by: 1 element, via script

```json
[
  {
    "offset": 0,
    "transform": "translate(-176.0px, 0.0px)"
  },
  {
    "offset": 1,
    "transform": "translate(340.0px, 0.0px)"
  }
]
```

### 5. fade in + move

- Timing: 690ms
- Easing: `cubic-bezier(0.33, 1, 0.68, 1)` (fitted: cubic.out, error 0.003)
- Used by: 1 element, via script

```json
[
  {
    "offset": 0,
    "transform": "translate(0.0px, 80.0px)",
    "opacity": "0.00"
  },
  {
    "offset": 1,
    "transform": "translate(0.0px, 0.0px)",
    "opacity": "1.00"
  }
]
```

## Interaction transitions

| Property | Duration | Easing | Controls |
|---|---|---|---|
| transform | 180ms | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 1 |

## Accessibility

The page has a `prefers-reduced-motion` rule. Keep one in your version.
