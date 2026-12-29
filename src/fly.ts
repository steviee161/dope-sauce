/** Graphics that cross the screen after something is saved. Decoration only: they never take taps, and Reduce Motion turns them off. */
export type Flight = 'birds' | 'whale' | 'comet' | 'plane' | 'balloons'

const LIME = '#A3E635', INK = 'var(--ink)', SUN = 'var(--sun)'
const svg = (w: number, h: number, body: string) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`
const BIRD = svg(60, 40, `<g class="flap"><path d="M30 22C24 8 12 4 2 8C14 10 20 18 27 27Z" fill="${LIME}" stroke="#25082F" stroke-width="1.5"/><path d="M30 22C36 8 48 4 58 8C46 10 40 18 33 27Z" fill="${LIME}" stroke="#25082F" stroke-width="1.5"/></g><ellipse cx="30" cy="25" rx="9" ry="4" fill="${LIME}" stroke="#25082F" stroke-width="1.5"/>`)
const PLANE = svg(110, 80, `<path d="M4 36L106 6L70 72L48 48Z" fill="${LIME}" stroke="#33172F" stroke-width="3" stroke-linejoin="round"/><path d="M106 6L48 48L46 70L58 57" fill="#6F9E1C" stroke="#33172F" stroke-width="3" stroke-linejoin="round"/>`)
const COMET = svg(330, 90, `<defs><linearGradient id="tail"><stop offset="0" stop-color="#FF9B73" stop-opacity="0"/><stop offset=".6" stop-color="#FF9B73" stop-opacity=".75"/><stop offset="1" stop-color="#FFE08A"/></linearGradient></defs><path d="M0 45C120 36 220 22 290 17A28 28 0 0 1 290 73C220 68 120 54 0 45Z" fill="url(#tail)"/><path d="M90 45C170 42 230 36 290 32V58C230 54 170 48 90 45Z" fill="${LIME}" opacity=".7"/><circle cx="292" cy="45" r="28" fill="#FFB765"/><circle cx="298" cy="39" r="15" fill="#FFF1C9"/>`)
const WHALE = svg(250, 150, `<g class="spout" fill="none" stroke="${LIME}" stroke-width="6" stroke-linecap="round"><path d="M182 40C182 22 172 14 160 16"/><path d="M182 40C182 22 192 14 204 16"/></g><g class="tail"><path d="M52 84C34 78 22 62 6 60C8 74 16 82 26 88C16 92 10 102 10 114C28 112 42 102 56 98Z" fill="#7A4A8C"/></g><path d="M40 92C70 84 92 48 152 46C206 44 240 66 240 92C240 124 200 136 150 134C100 132 62 118 40 92Z" fill="#7A4A8C"/><path d="M238 100C230 126 194 136 150 134C116 132 86 124 64 110C120 120 190 116 238 100Z" fill="#FFD9A8"/><path class="fin" d="M140 108C132 126 118 138 104 140C106 124 112 110 122 102Z" fill="#5B3358"/><circle cx="208" cy="82" r="5" fill="#FFF3EC"/><circle cx="209" cy="82" r="2.6" fill="#1C1124"/><path d="M216 98Q226 100 234 94" fill="none" stroke="#5B3358" stroke-width="3" stroke-linecap="round"/>`)
const balloon = (a: string, b: string) => svg(110, 160, `<path d="M55 4C84 4 106 26 106 54C106 82 80 102 68 118H42C30 102 4 82 4 54C4 26 26 4 55 4Z" fill="${a}"/><path d="M55 4C70 4 80 26 80 54C80 82 68 102 62 118H48C42 102 30 82 30 54C30 26 40 4 55 4Z" fill="${b}"/><path d="M44 118L46 134M66 118L64 134" stroke="${INK}" stroke-width="2.5"/><rect x="42" y="134" width="26" height="20" rx="5" fill="#A85F78"/>`)
const STAR = svg(24, 24, `<path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" fill="${SUN}"/>`)

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || typeof Element.prototype.animate !== 'function'
function layer() {
  const el = document.createElement('div')
  el.className = 'fly'
  el.setAttribute('aria-hidden', 'true')
  document.body.append(el)
  return el
}
function send(box: HTMLElement, art: string, frames: Keyframe[], duration: number, delay = 0, easing = 'linear') {
  const el = document.createElement('div')
  el.innerHTML = art
  box.append(el)
  return el.animate(frames, { duration, delay, easing, fill: 'both' }).finished
}
const at = (x: number, y: number, rotate = 0, scale = 1) => ({ transform: `translate(${x}px,${y}px) rotate(${rotate}deg) scale(${scale})` })

/** Clears the air, for moments that need quiet. */
export const land = () => document.querySelectorAll('.fly').forEach((x) => x.remove())

export function fly(kind: Flight) {
  if (calm()) return
  document.querySelectorAll('.fly.big').forEach((x) => x.remove()) // one at a time
  const box = layer(), w = innerWidth, h = innerHeight, jobs: Promise<unknown>[] = []
  box.classList.add('big')
  if (kind === 'birds') [[0, 0], [-46, -34], [-50, 30], [-98, -62], [-104, 60], [-150, -92], [-160, 88]].forEach(([dx, dy], i) => {
    const s = 1.1 - i * 0.07, y = h * 0.42 + dy
    jobs.push(send(box, BIRD, [at(-70 + dx, y + 90, -8, s), at(w * 0.45 + dx, y - 10 + (i % 2) * 12, -12, s), at(w + 190 + dx, y - h * 0.3, -16, s)], 3000, i * 40))
  })
  if (kind === 'whale') {
    const y = h * 0.3
    jobs.push(send(box, WHALE, [at(-260, y + 50, -6), at(w * 0.05, y - 20, -4), at(w * 0.5, y + 24, 5), at(w + 30, y - 40, -8)], 4200))
    for (let i = 0; i < 7; i++) jobs.push(send(box, STAR, [{ ...at(w * (i + 0.4) / 7, y + 60 + (i % 3) * 42, 0, 0), opacity: 1 }, { ...at(w * (i + 0.4) / 7, y + 50 + (i % 3) * 42, 60, 1), opacity: 1 }, { ...at(w * (i + 0.4) / 7, y + 80 + (i % 3) * 42, 120, 0), opacity: 0 }], 1100, 900 + i * 330))
  }
  if (kind === 'comet') {
    const tilt = Math.atan2(-h * 0.55, w + 380) * 180 / Math.PI
    jobs.push(send(box, COMET, [at(-340, h * 0.66, tilt), at(w + 40, h * 0.11, tilt)], 1700, 0, 'cubic-bezier(.35,.1,.7,.9)'))
    for (let i = 0; i < 16; i++) {
      const p = (i + 0.5) / 16, x = w * p, y = h * (0.52 - 0.36 * p) + (i % 2 ? 26 : -26)
      jobs.push(send(box, STAR, [{ ...at(x, y, 0, 0), opacity: 1 }, { ...at(x, y + 10, 90, 0.7 + (i % 3) * 0.35), opacity: 1 }, { ...at(x, y + 90, 180, 0), opacity: 0 }], 1500, 480 + i * 55))
    }
  }
  if (kind === 'plane') {
    // Level flight, one full loop, then away.
    const cx = w * 0.42, cy = h * 0.36, r = Math.min(95, w * 0.24), loop = Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * 2 * Math.PI
      return at(cx + r * Math.sin(a), cy + r * Math.cos(a), 12 - i * 22.5)
    })
    jobs.push(send(box, PLANE, [at(-130, cy + r + 40, 0), ...loop, at(w + 40, cy - 60, -356)], 2900, 0, 'cubic-bezier(.3,.2,.6,.9)'))
  }
  if (kind === 'balloons') [[0.04, 1.15, LIME, '#C9F27E', 0], [0.55, 0.85, '#F59A3C', '#FFD9A8', 350], [0.3, 0.65, '#B63A2B', '#FF9B73', 800], [0.72, 1.05, '#7A4A8C', '#F3B7B4', 1100], [0.12, 0.7, '#F59A3C', LIME, 1500]].forEach(([x, s, a, b, d]) => {
    const X = w * (x as number), S = s as number
    jobs.push(send(box, balloon(a as string, b as string), [at(X, h + 40, -4, S), at(X + 22, h * 0.6, 4, S), at(X - 10, h * 0.2, -4, S), at(X + 16, -220, 3, S)], 4600, d as number))
  })
  Promise.allSettled(jobs).then(() => box.remove())
}

/** A few sparks from a button that was just picked. */
export function spark(from: Element) {
  if (calm()) return
  const r = from.getBoundingClientRect(), box = layer(), x = r.left + r.width / 2 - 12, y = r.top + r.height / 2 - 12
  Promise.allSettled(Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * 2 * Math.PI - 1.2, far = 0.5 * r.width + 26
    return send(box, i % 2 ? STAR : STAR.replace(SUN, LIME), [{ ...at(x, y, 0, 0.3), opacity: 1 }, { ...at(x + Math.cos(a) * far, y + Math.sin(a) * 44, 90, 0.8), opacity: 1 }, { ...at(x + Math.cos(a) * far * 1.25, y + Math.sin(a) * 56 + 14, 150, 0), opacity: 0 }], 650, 0, 'ease-out')
  })).then(() => box.remove())
}
