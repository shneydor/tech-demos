const app = document.getElementById('app')

function url(path) {
  return new URL(path, document.baseURI).href
}

function kb(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const catalog = await fetch(url('mg/catalog.json')).then((r) => {
  if (!r.ok) throw new Error(`catalog ${r.status}`)
  return r.json()
})
const films = catalog.films

const state = {
  film: null,
  token: 0,
  playing: false,
  ready: false,
  busy: false,
  want: null,
  t0: 0,
  tab: 'prompt',
  file: null,
  text: '',
  copied: false,
  big: new Set(),
}

function hashId() {
  return decodeURIComponent(location.hash.replace(/^#/, ''))
}

function go(id) {
  if (id) {
    if (location.hash === `#${id}`) render()
    else location.hash = id
    return
  }
  if (!location.hash) {
    render()
    return
  }
  history.pushState(null, '', location.pathname + location.search)
  render()
}

window.addEventListener('hashchange', () => render())
window.addEventListener('popstate', () => render())

function render() {
  const id = hashId()
  const film = films.find((item) => item.id === id) || null
  if (!film) {
    state.film = null
    state.playing = false
    state.token += 1
    drawGallery()
    return
  }
  if (state.film && state.film.id === film.id && app.querySelector('.player')) return
  state.playing = false
  state.ready = false
  state.tab = 'prompt'
  state.file = film.sources[0] || null
  state.text = ''
  state.copied = false
  state.big = new Set()
  state.token += 1
  state.film = film
  drawPlayer()
}

function drawGallery() {
  document.title = '15 Motion Styles'
  app.innerHTML = ''
  const top = el('header', 'top')
  top.append(
    linkBrand(),
    nav(),
  )
  const main = el('main', 'gallery')
  const hero = el('section', 'hero')
  const goBtn = el('button', 'go')
  goBtn.type = 'button'
  goBtn.append(document.createTextNode('Play'))
  goBtn.addEventListener('click', () => go(films[0].id))
  const copy = el('div')
  const h = document.createElement('h1')
  h.textContent = '15 Motion Styles'
  const p = document.createElement('p')
  p.textContent = 'Fifteen 10-second films, each drawn by code. Press play, then scrub any frame. The prompt and the source sit beside the picture.'
  copy.append(h, p)
  hero.append(goBtn, copy)

  const grid = el('div', 'grid')
  for (const film of films) {
    const card = document.createElement('button')
    card.type = 'button'
    card.className = 'card'
    card.style.background = film.swatch
    card.style.color = film.ink
    card.addEventListener('click', () => go(film.id))
    const num = el('span', 'num')
    num.textContent = film.number
    const style = el('span', 'style')
    style.textContent = film.style
    const title = el('span', 'title')
    title.textContent = film.title
    const meta = el('span', 'meta')
    const engine = document.createElement('span')
    engine.textContent = film.engine
    const mode = document.createElement('span')
    mode.textContent = film.mode === 'prerender' ? 'Pre-rendered' : 'Live'
    if (film.mode === 'prerender') mode.className = 'badge-pre'
    meta.append(engine, mode)
    card.append(num, style, title, meta)
    grid.append(card)
  }
  const credit = el('p', 'credit')
  credit.append(
    document.createTextNode('Films, prompts, and picture code by '),
    extLink('Vincentwei1021', catalog.repo),
    document.createTextNode(', MIT. Vendored into this page. Fourteen films call window.renderAt(t). Soft Landing is the published Blender film. '),
    extLink('Upstream repository', catalog.repo),
    document.createTextNode('.'),
  )
  main.append(hero, grid, credit)
  app.append(top, main)
}

function drawPlayer() {
  const film = state.film
  document.title = `${film.number} ${film.style} — 15 Motion Styles`
  const token = state.token
  app.innerHTML = ''
  const top = el('header', 'top')
  const back = document.createElement('button')
  back.type = 'button'
  back.textContent = 'All styles'
  back.addEventListener('click', () => go(''))
  back.style.cssText = 'appearance:none;background:transparent;border:0;padding:0;text-align:left'
  back.append()
  const brand = linkBrand()
  brand.querySelector('b').textContent = `${film.number}  ${film.style}`
  brand.querySelector('span').textContent = film.title
  brand.addEventListener('click', (event) => {
    event.preventDefault()
    go('')
  })
  top.append(brand, nav(back))

  const player = el('div', 'player')
  const col = el('div', 'stage-col')
  const stage = el('div', 'stage')
  const chip = el('div', film.mode === 'prerender' ? 'chip pre' : 'chip')
  chip.textContent = film.mode === 'prerender' ? 'Pre-rendered · Blender' : 'Live · renderAt(t)'
  const overlay = el('div', 'overlay')
  overlay.innerHTML = '<strong>Drawing the first frame…</strong><p>The film sets window.__ready, then the scrubber drives renderAt(t).</p>'
  if (film.mode === 'prerender') {
    overlay.innerHTML = '<strong>Loading the published film…</strong><p>Blender rendered this picture. The scrubber moves through the video.</p>'
  }
  const frame = document.createElement('iframe')
  frame.title = film.title
  frame.setAttribute('scrolling', 'no')
  const video = document.createElement('video')
  video.playsInline = true
  video.preload = 'auto'
  video.loop = true
  stage.append(chip, frame, video, overlay)

  const transport = el('div', 'transport')
  const prev = transportButton('Prev', () => stepFilm(-1))
  const playBtn = transportButton('Play', () => toggle())
  playBtn.classList.add('primary')
  const next = transportButton('Next', () => stepFilm(1))
  const range = document.createElement('input')
  range.type = 'range'
  range.min = '0'
  range.max = String(film.duration - 1 / film.fps)
  range.step = String(1 / film.fps)
  range.value = '0'
  range.setAttribute('aria-label', 'Timeline')
  range.disabled = true
  const time = el('span', 'time')
  time.textContent = '0.000 s · f0'
  transport.append(prev, playBtn, next, range, time)

  const panel = buildPanel(film)
  col.append(stage, transport)
  player.append(col, panel)
  app.append(top, player)

  const ui = { frame, video, overlay, range, time, playBtn, stage }
  fit(ui)
  if (!window.__mgFit) {
    window.__mgFit = () => {
      const live = currentUi()
      if (live) fit(live)
    }
    window.addEventListener('resize', window.__mgFit)
  }

  range.addEventListener('input', () => {
    pause(ui)
    const t = Number(range.value)
    if (film.mode === 'prerender') seekVideo(ui, t)
    else seekLive(ui, t)
  })

  if (film.mode === 'prerender') mountVideo(ui, token)
  else mountLive(ui, token)
  loadPrompt(film)
}

function mountLive(ui, token) {
  const film = state.film
  ui.video.style.display = 'none'
  ui.frame.style.display = 'block'
  const query = film.query ? `?${film.query}` : ''
  ui.frame.src = url(`mg/${film.entry}${query}`)
  ui.frame.onload = async () => {
    if (token !== state.token) return
    const win = ui.frame.contentWindow
    const ok = await waitReady(win, token)
    if (token !== state.token) return
    if (!ok) {
      ui.overlay.innerHTML = '<strong>This film did not start.</strong><p>window.__ready never became true. The source is still in the side panel.</p>'
      return
    }
    state.ready = true
    ui.range.disabled = false
    ui.overlay.remove()
    fit(ui)
    await seekLive(ui, 0)
    if (token === state.token) play(ui)
  }
}

function mountVideo(ui, token) {
  const film = state.film
  ui.frame.style.display = 'none'
  ui.video.style.display = 'block'
  ui.video.src = url(`mg/${film.video}`)
  // Called in the same turn as the click when hashchange is synchronous, so audio can start.
  ui.video.play().catch(() => {})
  ui.video.onloadedmetadata = () => {
    if (token !== state.token) return
    const duration = Number.isFinite(ui.video.duration) ? ui.video.duration : film.duration
    ui.range.max = String(Math.max(0, duration - 0.001))
  }
  ui.video.onloadeddata = () => {
    if (token !== state.token) return
    state.ready = true
    ui.range.disabled = false
    ui.overlay.remove()
    fit(ui)
    seekVideo(ui, 0)
    play(ui)
  }
  ui.video.ontimeupdate = () => {
    if (!state.playing || token !== state.token) return
    ui.range.value = String(ui.video.currentTime)
    showTime(ui, ui.video.currentTime)
  }
  ui.video.onerror = () => {
    if (token !== state.token) return
    ui.overlay.innerHTML = '<strong>The video file did not load.</strong>'
  }
}

async function waitReady(win, token) {
  const start = performance.now()
  while (performance.now() - start < 60000) {
    if (token !== state.token) return false
    try {
      if (win && win.__ready === true && typeof win.renderAt === 'function') return true
    } catch {
      return false
    }
    await new Promise((resolve) => setTimeout(resolve, 40))
  }
  return false
}

function quantize(t) {
  const film = state.film
  const maxFrame = Math.round(film.duration * film.fps) - 1
  const frame = Math.min(maxFrame, Math.max(0, Math.floor(t * film.fps + 1e-6)))
  return { t: frame / film.fps, frame }
}

function showTime(ui, t) {
  const q = quantize(t)
  ui.time.textContent = `${q.t.toFixed(3)} s · f${q.frame}`
}

async function seekLive(ui, t) {
  const win = ui.frame.contentWindow
  if (!win || !state.ready) return
  const q = quantize(t)
  state.want = q.t
  if (state.busy) return
  state.busy = true
  try {
    while (state.want != null) {
      const s = state.want
      state.want = null
      try {
        for (const anim of win.document.getAnimations()) {
          try {
            anim.pause()
            anim.currentTime = s * 1000
          } catch {
            /* a finished animation can refuse a seek */
          }
        }
      } catch {
        /* document may be mid-navigation */
      }
      await win.renderAt(s)
      showTime(ui, s)
    }
  } catch (error) {
    console.error(error)
    ui.time.textContent = 'Frame failed'
  } finally {
    state.busy = false
  }
}

function seekVideo(ui, t) {
  const film = state.film
  const clamped = Math.min(Math.max(t, 0), film.duration)
  try {
    ui.video.currentTime = clamped
  } catch {
    /* metadata not in yet */
  }
  showTime(ui, clamped)
}

function play(ui) {
  if (!state.ready) return
  state.playing = true
  ui.playBtn.textContent = 'Pause'
  if (state.film.mode === 'prerender') {
    ui.video.play().catch(() => pause(ui))
    return
  }
  const t = Number(ui.range.value) || 0
  state.t0 = performance.now() - t * 1000
  const token = state.token
  const tick = () => {
    if (!state.playing || token !== state.token) return
    let x = (performance.now() - state.t0) / 1000
    if (x >= state.film.duration) {
      x = 0
      state.t0 = performance.now()
    }
    ui.range.value = String(Math.min(x, Number(ui.range.max)))
    seekLive(ui, x)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function pause(ui) {
  state.playing = false
  ui.playBtn.textContent = 'Play'
  if (state.film && state.film.mode === 'prerender') ui.video.pause()
}

function toggle() {
  const ui = currentUi()
  if (!ui) return
  if (state.playing) pause(ui)
  else play(ui)
}

function stepFilm(dir) {
  const index = films.findIndex((item) => item.id === state.film.id)
  const next = films[(index + dir + films.length) % films.length]
  go(next.id)
}

function stepFrame(dir) {
  const ui = currentUi()
  if (!ui || !state.ready) return
  pause(ui)
  const q = quantize(Number(ui.range.value) || 0)
  const next = q.frame + dir
  const t = next / state.film.fps
  ui.range.value = String(Math.min(Math.max(t, 0), Number(ui.range.max)))
  if (state.film.mode === 'prerender') seekVideo(ui, Number(ui.range.value))
  else seekLive(ui, Number(ui.range.value))
}

function currentUi() {
  const stage = app.querySelector('.stage')
  if (!stage || !state.film) return null
  return {
    frame: stage.querySelector('iframe'),
    video: stage.querySelector('video'),
    overlay: stage.querySelector('.overlay'),
    range: app.querySelector('input[type="range"]'),
    time: app.querySelector('.time'),
    playBtn: app.querySelector('.transport .primary'),
    stage,
  }
}

function fit(ui) {
  const film = state.film
  if (!film) return
  const rect = ui.stage.getBoundingClientRect()
  const k = Math.min(rect.width / film.width, rect.height / film.height)
  const node = film.mode === 'prerender' ? ui.video : ui.frame
  node.style.width = `${film.width}px`
  node.style.height = `${film.height}px`
  node.style.transform = `translate(${(rect.width - film.width * k) / 2}px, ${(rect.height - film.height * k) / 2}px) scale(${k})`
}

function buildPanel(film) {
  const panel = el('aside', 'panel')
  const head = document.createElement('header')
  const kicker = el('div', 'kicker')
  kicker.textContent = `${film.number} · ${film.engine}`
  const h = document.createElement('h2')
  h.textContent = film.title
  const blurb = document.createElement('p')
  blurb.textContent = film.blurb
  head.append(kicker, h, blurb)
  const tabs = el('div', 'tabs')
  const promptTab = tabButton('Prompt', 'prompt')
  const sourceTab = tabButton('Source', 'source')
  tabs.append(promptTab, sourceTab)
  const body = el('div', 'panel-body')
  panel.append(head, tabs, body)
  paintPanel(body, film)
  promptTab.addEventListener('click', () => {
    state.tab = 'prompt'
    paintPanel(body, film)
    markTabs(promptTab, sourceTab)
  })
  sourceTab.addEventListener('click', () => {
    state.tab = 'source'
    paintPanel(body, film)
    markTabs(promptTab, sourceTab)
  })
  return panel
}

function markTabs(promptTab, sourceTab) {
  promptTab.setAttribute('aria-selected', String(state.tab === 'prompt'))
  sourceTab.setAttribute('aria-selected', String(state.tab === 'source'))
}

function tabButton(label, id) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.setAttribute('role', 'tab')
  button.setAttribute('aria-selected', String(state.tab === id))
  return button
}

function paintPanel(body, film) {
  body.innerHTML = ''
  if (state.tab === 'prompt') {
    const row = el('div', 'row')
    const note = el('p', 'note')
    note.textContent = 'The full prompt that produced this film.'
    const copy = document.createElement('button')
    copy.type = 'button'
    copy.textContent = state.copied ? 'Copied' : 'Copy'
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(state.text)
        state.copied = true
        copy.textContent = 'Copied'
      } catch {
        copy.textContent = 'Select the text'
      }
    })
    row.append(note, copy)
    const pre = el('pre', 'read')
    pre.textContent = state.text || 'Loading the prompt…'
    body.append(row, pre)
    return
  }
  const note = el('p', 'note')
  note.textContent = film.mode === 'prerender'
    ? 'Picture code and Blender scripts. The stage plays the published video because the frame sequence is not in the repository. Paths in the HTML were made relative so this page can host them.'
    : 'Paths that were root-absolute in the original repo are relative here, so the film loads under /tech-demos/mg-styles-15/.'
  const files = el('div', 'files')
  for (const file of film.sources) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'file'
    const name = file.path.split('/').slice(2).join('/') || file.path
    button.textContent = `${name} · ${kb(file.bytes)}`
    if (state.file && state.file.path === file.path) button.setAttribute('aria-current', 'true')
    button.addEventListener('click', () => openSource(film, file, body))
    files.append(button)
  }
  const pre = el('pre', 'read')
  pre.id = 'source-view'
  body.append(note, files, pre)
  if (state.file) openSource(film, state.file, body)
}

async function loadPrompt(film) {
  const token = state.token
  try {
    const text = await fetch(url(`mg/${film.prompt}`)).then((r) => r.text())
    if (token !== state.token) return
    state.text = text
    const pre = app.querySelector('.panel-body pre')
    if (state.tab === 'prompt' && pre) pre.textContent = text
  } catch {
    state.text = 'The prompt file did not load.'
  }
}

async function openSource(film, file, body) {
  state.file = file
  state.copied = false
  for (const button of body.querySelectorAll('.file')) {
    const name = file.path.split('/').slice(2).join('/')
    button.setAttribute('aria-current', button.textContent.startsWith(name) ? 'true' : 'false')
  }
  const pre = body.querySelector('#source-view')
  if (!pre) return
  if (file.bytes > 200 * 1024 && !state.big.has(file.path)) {
    pre.textContent = ''
    const ask = document.createElement('button')
    ask.type = 'button'
    ask.className = 'load-big'
    ask.textContent = `Load this ${kb(file.bytes)} file`
    ask.addEventListener('click', () => {
      state.big.add(file.path)
      fillSource(file, pre)
    })
    pre.append(ask)
    return
  }
  fillSource(file, pre)
}

async function fillSource(file, pre) {
  pre.textContent = 'Loading…'
  try {
    const text = await fetch(url(`mg/${file.path}`)).then((r) => {
      if (!r.ok) throw new Error(String(r.status))
      return r.text()
    })
    pre.textContent = text
  } catch {
    pre.textContent = 'This file did not load.'
  }
}

function transportButton(label, onClick) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.addEventListener('click', onClick)
  return button
}

function linkBrand() {
  const a = document.createElement('a')
  a.className = 'brand'
  a.href = '#/'
  const b = document.createElement('b')
  b.textContent = '15 Motion Styles'
  const s = document.createElement('span')
  s.textContent = 'Tech demos'
  a.append(b, s)
  a.addEventListener('click', (event) => {
    if (a.getAttribute('href') === '#/') {
      event.preventDefault()
      go('')
    }
  })
  return a
}

function nav(extra) {
  const n = document.createElement('nav')
  const up = document.createElement('a')
  up.href = '../'
  up.textContent = 'All demos'
  n.append(up)
  if (extra) n.append(extra)
  return n
}

function extLink(label, href) {
  const a = document.createElement('a')
  a.href = href
  a.textContent = label
  a.target = '_blank'
  a.rel = 'noreferrer'
  return a
}

function el(tag, className) {
  const node = document.createElement(tag)
  if (className) node.className = className
  return node
}

window.addEventListener('keydown', (event) => {
  const tag = event.target && event.target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') return
  if (!state.film) return
  if (event.key === ' ') {
    event.preventDefault()
    toggle()
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    stepFrame(1)
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    stepFrame(-1)
  }
})

render()
