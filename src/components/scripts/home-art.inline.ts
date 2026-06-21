// @ts-nocheck
const ART_SELECTOR = ".kaiwiki-home-art"
const cleanupWindow = window
const EN_GLYPHS = Array.from(" .,:;irsXA253hMHGS#9B&@")
const ZH_GLYPHS = Array.from(" 　丶一丨丿十口日月山水文言知光影")
const BOTH_GLYPHS = Array.from(" .,:;irXA25#@丶一丨十口文知光影")
const READER_WORDS = {
  en: ["kaiwiki", "garden", "thinking", "agent", "ai", "read", "note", "memory", "idea", "light", "trace"],
  zh: ["维基", "数字", "花园", "思考", "阅读", "笔记", "记忆", "想法", "光", "影"],
  both: ["kaiwiki", "维基", "garden", "花园", "thinking", "思考", "agent", "ai", "read", "光", "note", "影"],
}

function hashSeed(seed) {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function cssColor(scope, name, fallback) {
  const value = getComputedStyle(scope).getPropertyValue(name).trim()
  return value || fallback
}

function parseHex(color, fallback) {
  const hex = (color || fallback).trim().replace("#", "")
  if (!/^[0-9a-f]{6}$/i.test(hex)) return parseHex(fallback, "#000000")
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
  ]
}

function rgba(rgb, alpha) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`
}

function mix(a, b, amount) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * amount),
    Math.round(a[1] + (b[1] - a[1]) * amount),
    Math.round(a[2] + (b[2] - a[2]) * amount),
  ]
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function bilingualMode() {
  const mode = document.documentElement.dataset.bilingualMode
  return mode === "en" || mode === "zh" || mode === "both" ? mode : "both"
}

function timeMood() {
  const now = new Date()
  const hour = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600
  const cycle = (hour / 24) * Math.PI * 2
  const daylight = clamp(Math.sin(((hour - 6) / 12) * Math.PI), 0, 1)
  const morning = clamp(Math.sin(((hour - 5) / 5.5) * Math.PI), 0, 1)
  const evening = clamp(Math.sin(((hour - 16) / 5.5) * Math.PI), 0, 1)
  const warmth = clamp(morning * 0.65 + evening * 0.85 + (1 - daylight) * 0.18, 0, 1)
  return {
    hour,
    daylight,
    warmth,
    coolness: 1 - daylight,
    angle: Math.sin(cycle - Math.PI * 0.35),
  }
}

function glyphFor(value, x, y, time, mode) {
  if (mode === "en") {
    return EN_GLYPHS[Math.round(value * (EN_GLYPHS.length - 1))]
  }

  if (mode === "zh") {
    const index = Math.round(value * (ZH_GLYPHS.length - 1))
    return ZH_GLYPHS[index]
  }

  const weave = Math.sin(x * 0.41 + y * 0.73 + time * 0.22)
  if (weave > 0.42 && value > 0.36) {
    const zhValue = clamp(value * 0.9 + 0.04, 0, 1)
    return ZH_GLYPHS[Math.round(zhValue * (ZH_GLYPHS.length - 1))]
  }

  return BOTH_GLYPHS[Math.round(value * (BOTH_GLYPHS.length - 1))]
}

function readerGlyph(x, y, time, mode, pointer, cols, rows) {
  if (!pointer.active || pointer.influence < 0.12) return null

  const now = performance.now()
  const dwell = clamp((now - pointer.lastMoveAt - 560) / 1050, 0, 1) * pointer.influence
  if (dwell <= 0) return null

  const px = pointer.x * Math.max(cols - 1, 1)
  const py = pointer.y * Math.max(rows - 1, 1)
  const dx = x - px
  const dy = y - py
  const focus = clamp(1 - Math.hypot(dx / 11, dy / 4.8), 0, 1)
  if (focus <= 0) return null

  const words = READER_WORDS[mode] || READER_WORDS.both
  const lineOffsets = [-2, 0, 2]
  for (let line = 0; line < lineOffsets.length; line++) {
    const row = Math.round(py + lineOffsets[line])
    if (Math.abs(y - row) > 0) continue

    const word = words[(line + Math.floor(time * 0.22)) % words.length]
    const chars = Array.from(word)
    const start = Math.round(px - chars.length / 2 + Math.sin(time * 0.7 + line) * 2)
    const charIndex = x - start
    if (charIndex >= 0 && charIndex < chars.length) {
      const local = 1 - Math.abs(charIndex - chars.length / 2) / Math.max(chars.length / 2, 1)
      const strength = dwell * focus * (0.55 + local * 0.45)
      if (strength > 0.18) return { glyph: chars[charIndex], strength }
    }
  }

  return null
}

function makeAsciiScene(cols, rows, seed) {
  const rand = mulberry32(hashSeed(seed))
  const leaves = []
  const beams = []
  const grains = []

  for (let i = 0; i < 16; i++) {
    leaves.push({
      x: -0.18 + rand() * 1.38,
      y: -0.28 + rand() * 1.56,
      rx: 0.06 + rand() * 0.13,
      ry: 0.18 + rand() * 0.38,
      angle: (rand() > 0.5 ? 1 : -1) * (0.35 + rand() * 0.95),
      depth: 0.45 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
      strength: 0.18 + rand() * 0.32,
    })
  }

  for (let i = 0; i < 5; i++) {
    beams.push({
      x: -0.2 + i * 0.28 + (rand() - 0.5) * 0.09,
      width: 0.11 + rand() * 0.13,
      skew: 0.12 + rand() * 0.18,
      phase: rand() * Math.PI * 2,
      strength: 0.13 + rand() * 0.17,
    })
  }

  for (let i = 0; i < cols * rows; i++) {
    grains.push((rand() - 0.5) * 0.14)
  }

  return { leaves, beams, grains }
}

function ellipseMask(x, y, leaf, time, parallax) {
  const sway = Math.sin(time * (0.13 + leaf.depth * 0.04) + leaf.phase) * 0.035
  const cx = leaf.x + sway + parallax * 0.04 * leaf.depth
  const cy = leaf.y + Math.cos(time * 0.11 + leaf.phase) * 0.015
  const ca = Math.cos(leaf.angle + sway * 1.2)
  const sa = Math.sin(leaf.angle + sway * 1.2)
  const dx = x - cx
  const dy = y - cy
  const px = ca * dx + sa * dy
  const py = -sa * dx + ca * dy
  const d = (px * px) / (leaf.rx * leaf.rx) + (py * py) / (leaf.ry * leaf.ry)
  return clamp(1 - (d - 0.72) / 0.7, 0, 1)
}

function initHomeArt(root = document) {
  const containers = Array.from(root.querySelectorAll(ART_SELECTOR))
  for (const container of containers) {
    if (container.dataset.ready === "true") continue
    container.dataset.ready = "true"

    const canvas = document.createElement("canvas")
    container.appendChild(canvas)
    const ctx = canvas.getContext("2d")
    if (!ctx) continue

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const pointer = { x: 0.5, y: 0.5, active: false, parallax: 0, influence: 0, lastMoveAt: 0 }
    let width = 1
    let height = 1
    let cols = 1
    let rows = 1
    let cellW = 8
    let cellH = 14
    let frame = 0
    let scene = makeAsciiScene(cols, rows, "kaiwiki-ascii-reading-light-v1")

    const colors = () => {
      const bg = parseHex(cssColor(container, "--kaiwiki-art-bg", "#fffcf0"), "#fffcf0")
      const bgSoft = parseHex(cssColor(container, "--kaiwiki-art-bg-soft", "#f2f0e5"), "#f2f0e5")
      const accent = parseHex(cssColor(container, "--kaiwiki-art-dot", "#24837b"), "#24837b")
      const line = parseHex(cssColor(container, "--kaiwiki-art-line", "#6f6e69"), "#6f6e69")
      const warm = parseHex(cssColor(container, "--kaiwiki-art-warm", "#ad8301"), "#ad8301")
      const quiet = parseHex(cssColor(container, "--kaiwiki-art-quiet", "#cecdc3"), "#cecdc3")
      const ink = parseHex(cssColor(container, "--kaiwiki-art-ink", "#100f0f"), "#100f0f")
      return { bg, bgSoft, accent, line, warm, quiet, ink }
    }

    const resize = () => {
      const rect = container.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const fontSize = width < 520 ? 9 : 10
      cellW = fontSize * 0.66
      cellH = fontSize * 1.18
      cols = Math.max(24, Math.floor(width / cellW))
      rows = Math.max(8, Math.floor(height / cellH))
      scene = makeAsciiScene(cols, rows, container.dataset.seed || "kaiwiki-ascii-reading-light-v1")
      draw(0)
    }

    const drawPaper = (palette) => {
      const gradient = ctx.createLinearGradient(0, 0, width, height)
      gradient.addColorStop(0, rgba(palette.bg, 1))
      gradient.addColorStop(0.52, rgba(mix(palette.bg, palette.bgSoft, 0.5), 1))
      gradient.addColorStop(1, rgba(palette.bgSoft, 1))
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, width, height)
    }

    const brightnessAt = (x, y, index, time, mood) => {
      const nx = x / Math.max(cols - 1, 1)
      const ny = y / Math.max(rows - 1, 1)
      let light = 0.39 + mood.daylight * 0.12 + mood.coolness * 0.025
      light += Math.sin(nx * 7.4 + ny * 3.1 + time * 0.18) * 0.045
      light += Math.cos(nx * 2.6 - ny * 5.5) * 0.035

      for (const beam of scene.beams) {
        const drift = reducedMotion ? 0 : Math.sin(time * 0.12 + beam.phase) * 0.035
        const sunShift = mood.angle * 0.13
        const skew = beam.skew * (0.65 + mood.daylight * 0.55) + mood.angle * 0.08
        const center = beam.x + drift + sunShift + ny * skew + pointer.parallax * 0.035
        const distance = Math.abs(nx - center)
        const band = clamp(1 - distance / beam.width, 0, 1)
        light += band * band * beam.strength * (0.58 + mood.daylight * 0.62)
      }

      for (const leaf of scene.leaves) {
        light -= ellipseMask(nx, ny, leaf, time, pointer.parallax + mood.angle * 0.18) * leaf.strength * (0.78 + mood.daylight * 0.34)
      }

      if (pointer.active && pointer.influence > 0.01) {
        const dx = nx - pointer.x
        const dy = ny - pointer.y
        const radius = Math.hypot(dx * 1.3, dy * 1.9)
        light += clamp(1 - radius / 0.34, 0, 1) * (0.28 + mood.coolness * 0.12) * pointer.influence
      }

      light += scene.grains[index] || 0
      return clamp(light, 0, 1)
    }

    const drawAscii = (palette, time, mood) => {
      const fontSize = cellH / 1.18
      ctx.font = `${fontSize}px "IBM Plex Mono", "SFMono-Regular", Consolas, monospace`
      ctx.textBaseline = "top"
      ctx.textAlign = "left"
      const mode = bilingualMode()

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const index = y * cols + x
          const value = brightnessAt(x, y, index, time, mood)
          const revealed = readerGlyph(x, y, time, mode, pointer, cols, rows)
          const glyph = revealed?.glyph ?? glyphFor(value, x, y, time, mode)
          if (glyph === " " || glyph === "　") continue

          const nx = x / Math.max(cols - 1, 1)
          const warmBand = Math.sin(nx * 4.2 + y * 0.21 + time * 0.08) > 0.63
          const isZhGlyph = /[\u3400-\u9fff丶丨丿]/.test(glyph)
          const warmInk = mix(palette.warm, palette.ink, 0.48)
          const coolInk = mix(palette.accent, palette.ink, 0.52)
          const moodInk = mix(coolInk, warmInk, mood.warmth)
          const base =
            value > 0.74
              ? mix(palette.accent, palette.warm, mood.warmth * 0.45)
              : isZhGlyph
                ? mix(palette.accent, moodInk, 0.42)
                : warmBand && value > 0.55
                  ? mix(palette.warm, palette.accent, mood.coolness * 0.42)
                  : moodInk
          const revealStrength = revealed?.strength ?? 0
          const color = mix(
            palette.bg,
            revealStrength > 0 ? mix(base, palette.accent, 0.35 + mood.coolness * 0.2) : base,
            isZhGlyph ? 0.38 + value * 0.5 + revealStrength * 0.22 : 0.32 + value * 0.58 + revealStrength * 0.2,
          )
          const alpha =
            (isZhGlyph ? 0.2 : 0.24) + value * (isZhGlyph ? 0.52 : 0.6) + revealStrength * 0.18
          ctx.fillStyle = rgba(color, alpha)
          ctx.fillText(glyph, x * cellW + 1, y * cellH)
        }
      }
    }

    const draw = (time) => {
      const t = time * 0.001
      const mood = timeMood()
      const palette = colors()
      ctx.clearRect(0, 0, width, height)
      drawPaper(palette)
      drawAscii(palette, t, mood)

      const vignette = ctx.createRadialGradient(width * 0.55, height * 0.45, height * 0.16, width * 0.55, height * 0.45, width * 0.78)
      vignette.addColorStop(0, rgba(palette.bg, 0))
      vignette.addColorStop(1, rgba(palette.ink, 0.035 + mood.coolness * 0.035))
      ctx.fillStyle = vignette
      ctx.fillRect(0, 0, width, height)

      if (!reducedMotion) frame = requestAnimationFrame(draw)
    }

    const onPointerMove = (event) => {
      const rect = container.getBoundingClientRect()
      const localX = event.clientX - rect.left
      const localY = event.clientY - rect.top
      const clampedX = clamp(localX, 0, width)
      const clampedY = clamp(localY, 0, height)
      const outsideX = Math.max(0, -localX, localX - width)
      const outsideY = Math.max(0, -localY, localY - height)
      const distance = Math.hypot(outsideX / Math.max(width, 1), outsideY / Math.max(height, 1))
      pointer.x = clamp(clampedX / Math.max(width, 1), 0, 1)
      pointer.y = clamp(clampedY / Math.max(height, 1), 0, 1)
      pointer.parallax = (pointer.x - 0.5) * 2
      pointer.active = true
      pointer.influence = clamp(1 - distance * 1.65, 0, 1)
      pointer.lastMoveAt = performance.now()
    }

    const onPointerLeave = () => {
      pointer.active = false
      pointer.parallax = 0
      pointer.influence = 0
    }

    const onThemeChange = () => draw(0)
    const themeObserver = new MutationObserver(onThemeChange)
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["saved-theme", "data-bilingual-mode"] })
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerleave", onPointerLeave)
    document.addEventListener("themechange", onThemeChange)
    resize()
    if (!reducedMotion) frame = requestAnimationFrame(draw)

    cleanupWindow.addCleanup?.(() => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      themeObserver.disconnect()
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerleave", onPointerLeave)
      document.removeEventListener("themechange", onThemeChange)
      canvas.remove()
      container.dataset.ready = "false"
    })
  }
}

document.addEventListener("nav", () => initHomeArt())
document.addEventListener("render", () => initHomeArt())
initHomeArt()
