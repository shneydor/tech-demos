// Gallery shell around the upstream countryside example.
// Play calls the harness setOpen. Tilt stays inside the harness drag clamps.
// The slider blends only published moods. Sound stays muted until the toggle.

const STOPS = [
  [0, 'Dawn'],
  [0.25, 'Day'],
  [0.5, 'Golden hour'],
  [0.75, 'Dusk'],
  [1, 'Night'],
]

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

/** Blend the kit's night, day, golden, dusk, and night lights. Dawn is night lifted toward day. */
export function applyClock(H, t) {
  const u = clamp(t, 0, 1)
  if (u < 0.25) H.mixMood('night', 'day', 0.42 + (1 - 0.42) * (u / 0.25))
  else if (u < 0.5) H.mixMood('day', 'golden', (u - 0.25) / 0.25)
  else if (u < 0.75) H.mixMood('golden', 'dusk', (u - 0.5) / 0.25)
  else H.mixMood('dusk', 'night', (u - 0.75) / 0.25)

  // The example's own night amount: dusk 0.5, night 1, day 0.
  const night = u <= 0.5 ? 0 : u <= 0.75 ? ((u - 0.5) / 0.25) * 0.5 : 0.5 + ((u - 0.75) / 0.25) * 0.5
  H.life?.setNight(night)
  return u
}

export function clockName(t) {
  const u = clamp(t, 0, 1)
  for (let i = 0; i < STOPS.length - 1; i++) {
    const [a, aName] = STOPS[i]
    const [b, bName] = STOPS[i + 1]
    if (u <= b + 1e-6) {
      const k = (u - a) / (b - a)
      if (k < 0.12) return aName
      if (k > 0.88) return bName
      return `${aName} to ${bName}`
    }
  }
  return 'Night'
}

export function mount(H) {
  const hero = document.getElementById('hero')
  const playHero = document.getElementById('play-hero')
  const playDock = document.getElementById('play-dock')
  const soundBtn = document.getElementById('sound')
  const clock = document.getElementById('clock')
  const clockNameEl = document.getElementById('clock-name')
  const home = { yaw: H.view.tyaw, pitch: H.view.tpitch }
  let open = false
  let soundOn = false

  const paint = () => {
    const folded = open ? 'Fold flat' : 'Play'
    playHero.textContent = folded
    playDock.textContent = folded
    playHero.setAttribute('aria-pressed', String(open))
    playDock.setAttribute('aria-pressed', String(open))
    hero.hidden = open
    soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off'
    soundBtn.setAttribute('aria-pressed', String(soundOn))
    const t = clock.valueAsNumber / 1000
    clockNameEl.textContent = clockName(t)
    document.body.dataset.open = open ? '1' : '0'
    document.body.dataset.sound = soundOn ? 'on' : 'off'
    document.body.dataset.clock = clockNameEl.textContent
  }

  const toggleOpen = () => {
    open = !open
    H.setOpen(open)
    paint()
  }

  const setSound = (on) => {
    soundOn = on
    if (on) {
      H.sound.unlock()
      H.sound.setMuted(false)
    } else {
      H.sound.setMuted(true)
    }
    paint()
  }

  const tilt = (dyaw, dpitch) => {
    H.view.tyaw = clamp(H.view.tyaw + dyaw, -12, 12)
    H.view.tpitch = clamp(H.view.tpitch + dpitch, 40, 55)
  }

  playHero.addEventListener('click', toggleOpen)
  playDock.addEventListener('click', toggleOpen)
  soundBtn.addEventListener('click', () => setSound(!soundOn))

  clock.addEventListener('input', () => {
    applyClock(H, clock.valueAsNumber / 1000)
    paint()
  })

  for (const button of document.querySelectorAll('[data-tilt]')) {
    const [dyaw, dpitch] = button.dataset.tilt.split(',').map(Number)
    button.addEventListener('click', () => tilt(dyaw, dpitch))
  }
  document.getElementById('tilt-reset').addEventListener('click', () => {
    H.view.tyaw = home.yaw
    H.view.tpitch = home.pitch
  })

  applyClock(H, clock.valueAsNumber / 1000)
  paint()
}
