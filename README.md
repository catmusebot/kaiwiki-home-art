# kaiwiki-home-art

Quartz v5 plugin — **a quiet generative Canvas artwork for the KaiWiki home page**.

Renders a seeded, deterministic field of dots and curves on `index.md` only. No animation loops, no interaction — just a stable visual signature that looks the same on every visit.

## Installation

This plugin is not published to npm. Reference it directly from GitHub in your Quartz config:

```yaml
# quartz.config.yaml
plugins:
  - source: github:CatMuse/kaiwiki-home-art
    enabled: true
    order: 56
    layout:
      position: beforeBody
      priority: 25
      display: all
```

Then run `npx quartz plugin install` (or `npx quartz plugin update`).

## Behavior

- Only renders on pages with `slug === "index"` — every other page returns `null`
- The canvas is `aria-hidden="true"` — purely decorative
- The visual seed (`data-seed="kaiwiki-field-v1"`) is stable; future versions can bump the seed to roll new artwork without changing configuration
- Sized via CSS in `home-art.scss` — customize there for full bleed vs. contained

## Customization

The artwork itself lives in `src/components/scripts/home-art.inline.ts`. To tweak density, palette, or motion, edit that file and rebuild:

```bash
npm install
npm run build
```

## Compatibility

- Quartz ≥ 5.0.0
- Node ≥ 22

## License

MIT
