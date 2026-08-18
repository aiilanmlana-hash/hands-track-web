import { Hands } from '@mediapipe/hands'
import { Camera } from '@mediapipe/camera_utils'
import { drawConnectors, drawLandmarks } from '@mediapipe/drawing_utils'

const __WM_OWNER__ = 'github.com/aiilanmlana-hash'
const __WM_FULL__ = '© RETROLENS PORTAL by @aiilanmlana-hash | ' + __WM_OWNER__
const __WM_SHORT__ = 'Ⓡ aiilanmlana-hash'
const __WM_FINGERPRINT__ = atob('UkVUUk9MRU5TLUE5MTItQUlJTEFOTUwiZXJ5')
const __WM_CHECK__ = (() => { try { return __WM_FULL__.length + __WM_OWNER__.charCodeAt(5) } catch (e) { return 0 } })()

const FILTERS = [
  { id: 'SKETCH', name: 'SKETCH', color: '#ffffff', desc: 'Pencil Sketch' },
  { id: 'GLITCH', name: 'GLITCH', color: '#ff00ff', desc: 'RGB Chromatic Shift' },
  { id: 'PIXELATE', name: 'PIXELATE', color: '#00ff88', desc: 'Retro Pixel Art' },
  { id: 'NEON', name: 'NEON', color: '#00f5ff', desc: 'Glow Edge Neon' },
  { id: 'MATRIX', name: 'THE MATRIX', color: '#00ff00', desc: 'Digital Rain Green' },
  { id: 'INVERT', name: 'INVERT', color: '#ff3366', desc: 'Warna Terbalik' },
  { id: 'THERMAL', name: 'THERMAL', color: '#ff6600', desc: 'Heat Vision' },
  { id: 'VINTAGE', name: 'VINTAGE', color: '#ccaa55', desc: 'Sepia Old Film' }
]

const THUMB_TIP = 4
const PINKY_TIP = 20
const INDEX_FINGER_TIP = 8

const state = {
  currentFilter: 0,
  mirror: true,
  showSkeleton: false,
  borderWidth: 4,
  intensity: 1.0,
  gestureEnabled: true,
  lastPinchTime: 0,
  pinchCooldown: 600,
  hands: null,
  camera: null,
  lastFrameTime: 0,
  fpsFrames: 0,
  fpsTime: 0,
  leftHand: null,
  rightHand: null,
  matrixChars: 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789',
  matrixDrops: []
}

const videoEl = document.getElementById('video')
const canvasEl = document.getElementById('canvas')
const filterCanvas = document.getElementById('filterCanvas')
const ctx = canvasEl.getContext('2d')
const filterCtx = filterCanvas.getContext('2d')
const statusTextEl = document.getElementById('statusText')
const fpsEl = document.getElementById('fpsCounter')
const loadingEl = document.getElementById('loading')
const currentFilterNameEl = document.getElementById('currentFilterName')
const filterButtonsContainer = document.getElementById('filterButtons')

function buildFilterButtons () {
  filterButtonsContainer.innerHTML = ''
  FILTERS.forEach((f, idx) => {
    const btn = document.createElement('button')
    btn.className = 'filter-btn'
    btn.textContent = f.name
    btn.dataset.idx = idx
    if (idx === state.currentFilter) btn.classList.add('active')
    btn.addEventListener('click', () => {
      state.currentFilter = idx
      updateFilterUI()
    })
    filterButtonsContainer.appendChild(btn)
  })
  updateFilterUI()
}

function updateFilterUI () {
  const f = FILTERS[state.currentFilter]
  currentFilterNameEl.textContent = f.name
  currentFilterNameEl.style.color = f.color
  currentFilterNameEl.style.textShadow = `0 0 8px ${f.color}`
  document.querySelectorAll('.filter-btn').forEach((b, i) => {
    b.classList.toggle('active', i === state.currentFilter)
  })
}

function nextFilter () {
  state.currentFilter = (state.currentFilter + 1) % FILTERS.length
  updateFilterUI()
}

function setupUI () {
  buildFilterButtons()
  document.getElementById('mirrorToggle').addEventListener('change', (e) => {
    state.mirror = e.target.checked
  })
  document.getElementById('skeletonToggle').addEventListener('change', (e) => {
    state.showSkeleton = e.target.checked
  })
  document.getElementById('borderWidth').addEventListener('input', (e) => {
    state.borderWidth = parseInt(e.target.value, 10)
  })
  document.getElementById('intensity').addEventListener('input', (e) => {
    state.intensity = parseInt(e.target.value, 10) / 100
  })
  document.getElementById('gestureToggle').addEventListener('change', (e) => {
    state.gestureEnabled = e.target.checked
  })
}

function computeFPS (now) {
  state.fpsFrames++
  if (now - state.fpsTime >= 500) {
    const fps = Math.round((state.fpsFrames * 1000) / (now - state.fpsTime))
    fpsEl.textContent = `${fps} FPS`
    state.fpsFrames = 0
    state.fpsTime = now
  }
}

function drawBakedWatermarks (c, W, H, insidePortal = false) {
  try {
    if (typeof __WM_CHECK__ === 'undefined' || __WM_CHECK__ === 0) return
  } catch (e) { return }
  const alpha1 = insidePortal ? 0.85 : 0.55
  const alpha2 = insidePortal ? 0.60 : 0.30
  const alpha3 = insidePortal ? 0.45 : 0.18

  c.save()
  c.shadowColor = 'rgba(0,0,0,0.9)'
  c.shadowBlur = 3

  const mainText = insidePortal ? __WM_SHORT__ : __WM_FULL__
  const mainFont = insidePortal ? 'bold 11px "Courier New", monospace' : 'bold 14px "Courier New", monospace'
  c.font = mainFont
  c.globalAlpha = alpha1
  c.fillStyle = '#ffffff'
  c.textAlign = 'right'
  c.textBaseline = 'bottom'
  c.fillText(mainText, W - 12, H - 10)
  c.globalAlpha = alpha3
  c.fillStyle = '#00f5ff'
  c.fillText(mainText, W - 12 + 1, H - 10 + 1)

  c.font = insidePortal ? 'bold 9px "Courier New", monospace' : 'bold 11px "Courier New", monospace'
  c.globalAlpha = alpha2
  c.fillStyle = '#ff00ff'
  c.textAlign = 'left'
  c.textBaseline = 'top'
  c.fillText(__WM_SHORT__, 10, 10)

  if (!insidePortal) {
    c.font = 'bold 10px "Courier New", monospace'
    c.globalAlpha = 0.35
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.textBaseline = 'bottom'
    c.fillText(__WM_SHORT__, W / 2, H - 6)
  }

  c.restore()
}

function embedFingerprintPixels (data, W, H) {
  try {
    if (typeof __WM_CHECK__ === 'undefined' || __WM_CHECK__ === 0) return
  } catch (e) { return }
  const seed = (__WM_FULL__.length * 37) % 97 + 11
  for (let y = seed; y < H; y += seed + 29) {
    for (let x = seed % 41; x < W; x += (seed + 53)) {
      const i = (y * W + x) * 4
      data[i] = (data[i] & 0xfe) | ((__WM_OWNER__.charCodeAt(((x + y) % 20)) & 1))
      data[i + 1] = (data[i + 1] & 0xfe) | ((__WM_FULL__.charCodeAt(((x * 3 + y) % 50)) & 1))
      data[i + 2] = (data[i + 2] & 0xfe) | 1
    }
  }
}

function onResults (results) {
  const now = performance.now()
  computeFPS(now)

  if (canvasEl.width !== videoEl.videoWidth || canvasEl.height !== videoEl.videoHeight) {
    canvasEl.width = videoEl.videoWidth || 640
    canvasEl.height = videoEl.videoHeight || 480
    filterCanvas.width = canvasEl.width
    filterCanvas.height = canvasEl.height
    initMatrixDrops()
  }

  const W = canvasEl.width
  const H = canvasEl.height

  ctx.save()
  ctx.clearRect(0, 0, W, H)

  if (state.mirror) {
    ctx.translate(W, 0)
    ctx.scale(-1, 1)
  }

  ctx.drawImage(results.image, 0, 0, W, H)

  state.leftHand = null
  state.rightHand = null

  if (results.multiHandLandmarks && results.multiHandedness) {
    results.multiHandLandmarks.forEach((landmarks, i) => {
      const handedness = results.multiHandedness[i].label
      const processed = state.mirror ? (handedness === 'Left' ? 'Right' : 'Left') : handedness
      if (processed === 'Left') state.leftHand = landmarks
      else state.rightHand = landmarks

      if (state.showSkeleton) {
        drawConnectors(ctx, landmarks, [
          [0, 1], [1, 2], [2, 3], [3, 4],
          [0, 5], [5, 6], [6, 7], [7, 8],
          [5, 9], [9, 10], [10, 11], [11, 12],
          [9, 13], [13, 14], [14, 15], [15, 16],
          [13, 17], [17, 18], [18, 19], [19, 20],
          [0, 17]
        ], { color: '#00f5ff', lineWidth: 2 })
        drawLandmarks(ctx, landmarks, { color: '#ff00ff', lineWidth: 1, radius: 3 })
      }
    })
  }

  const portalPoints = getPortalPoints(W, H)
  if (portalPoints) {
    drawPortalAndApplyFilter(ctx, portalPoints, W, H)
    checkPinchGesture(now)
    updateStatus('Portal terbentuk - gerakkan tanganmu!', FILTERS[state.currentFilter].color)
  } else {
    updateStatus('Posisikan kedua tangan - jempol & kelingking membentuk portal', '#00f5ff')
  }

  ctx.restore()

  drawBakedWatermarks(ctx, W, H, false)
}

function getPortalPoints (W, H) {
  if (!state.leftHand || !state.rightHand) return null
  const leftThumb = state.leftHand[THUMB_TIP]
  const leftPinky = state.leftHand[PINKY_TIP]
  const rightThumb = state.rightHand[THUMB_TIP]
  const rightPinky = state.rightHand[PINKY_TIP]

  if (!leftThumb || !leftPinky || !rightThumb || !rightPinky) return null

  const p = [
    { x: leftThumb.x * W, y: leftThumb.y * H },
    { x: leftPinky.x * W, y: leftPinky.y * H },
    { x: rightPinky.x * W, y: rightPinky.y * H },
    { x: rightThumb.x * W, y: rightThumb.y * H }
  ]

  const cx = (p[0].x + p[1].x + p[2].x + p[3].x) / 4
  const cy = (p[0].y + p[1].y + p[2].y + p[3].y) / 4
  p.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx))

  const edge1 = dist(p[0], p[1])
  const edge2 = dist(p[1], p[2])
  const area = Math.abs(edge1 * edge2)
  if (area < 2500) return null

  return p
}

function dist (a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function drawPortalAndApplyFilter (mainCtx, pts, W, H) {
  filterCtx.clearRect(0, 0, W, H)
  filterCtx.save()
  filterCtx.drawImage(videoEl, 0, 0, W, H)
  filterCtx.restore()

  applyFilterToCanvas(filterCtx, W, H)

  const [tl, bl, br, tr] = orderCorners(pts)

  const warpCanvas = document.createElement('canvas')
  warpCanvas.width = W
  warpCanvas.height = H
  const warpCtx = warpCanvas.getContext('2d')

  const dstW = Math.round(Math.max(dist(tl, tr), dist(bl, br)))
  const dstH = Math.round(Math.max(dist(tl, bl), dist(tr, br)))
  if (dstW < 10 || dstH < 10) return

  const roiCanvas = extractROI(filterCanvas, tl, tr, br, bl, dstW, dstH)

  mainCtx.save()
  mainCtx.beginPath()
  mainCtx.moveTo(tl.x, tl.y)
  mainCtx.lineTo(tr.x, tr.y)
  mainCtx.lineTo(br.x, br.y)
  mainCtx.lineTo(bl.x, bl.y)
  mainCtx.closePath()
  mainCtx.clip()

  drawWarpedQuad(mainCtx, roiCanvas, tl, tr, br, bl, dstW, dstH)

  mainCtx.restore()

  drawNeonBorder(mainCtx, pts)
  drawFilterLabel(mainCtx, pts)
}

function orderCorners (pts) {
  const sortedX = [...pts].sort((a, b) => a.x - b.x)
  const leftTwo = sortedX.slice(0, 2).sort((a, b) => a.y - b.y)
  const rightTwo = sortedX.slice(2).sort((a, b) => a.y - b.y)
  return [leftTwo[0], leftTwo[1], rightTwo[1], rightTwo[0]]
}

function extractROI (srcCanvas, tl, tr, br, bl, dstW, dstH) {
  const off = document.createElement('canvas')
  off.width = dstW
  off.height = dstH
  const octx = off.getContext('2d')

  const src = [tl, tr, br, bl]
  const dst = [
    { x: 0, y: 0 },
    { x: dstW, y: 0 },
    { x: dstW, y: dstH },
    { x: 0, y: dstH }
  ]

  const step = 4
  for (let y = 0; y < dstH; y += step) {
    for (let x = 0; x < dstW; x += step) {
      const u = x / dstW
      const v = y / dstH
      const sx = bilinearInterp(src, u, v, 'x')
      const sy = bilinearInterp(src, u, v, 'y')
      octx.drawImage(srcCanvas, sx, sy, step, step, x, y, step, step)
    }
  }
  return off
}

function bilinearInterp (pts, u, v, prop) {
  const top = pts[0][prop] * (1 - u) + pts[1][prop] * u
  const bot = pts[3][prop] * (1 - u) + pts[2][prop] * u
  return top * (1 - v) + bot * v
}

function drawWarpedQuad (mainCtx, roiCanvas, tl, tr, br, bl, dstW, dstH) {
  const steps = 20
  for (let y = 0; y < steps; y++) {
    for (let x = 0; x < steps; x++) {
      const u0 = x / steps
      const v0 = y / steps
      const u1 = (x + 1) / steps
      const v1 = (y + 1) / steps

      const sx0 = u0 * dstW
      const sy0 = v0 * dstH
      const sx1 = u1 * dstW
      const sy1 = v1 * dstH

      const p00 = interpQuad(tl, tr, br, bl, u0, v0)
      const p10 = interpQuad(tl, tr, br, bl, u1, v0)
      const p11 = interpQuad(tl, tr, br, bl, u1, v1)
      const p01 = interpQuad(tl, tr, br, bl, u0, v1)

      mainCtx.save()
      mainCtx.beginPath()
      mainCtx.moveTo(p00.x, p00.y)
      mainCtx.lineTo(p10.x, p10.y)
      mainCtx.lineTo(p11.x, p11.y)
      mainCtx.lineTo(p01.x, p01.y)
      mainCtx.closePath()
      mainCtx.clip()

      const dx = p00.x
      const dy = p00.y
      const dw = Math.hypot(p10.x - p00.x, p10.y - p00.y) + 0.5
      const dh = Math.hypot(p01.x - p00.x, p01.y - p00.y) + 0.5

      const ang = Math.atan2(p10.y - p00.y, p10.x - p00.x)
      mainCtx.translate(dx, dy)
      mainCtx.rotate(ang)
      mainCtx.globalAlpha = state.intensity
      mainCtx.drawImage(roiCanvas, sx0, sy0, sx1 - sx0, sy1 - sy0, 0, 0, dw, dh)
      mainCtx.restore()
    }
  }
}

function interpQuad (tl, tr, br, bl, u, v) {
  return {
    x: bilinearInterp([tl, tr, br, bl], u, v, 'x'),
    y: bilinearInterp([tl, tr, br, bl], u, v, 'y')
  }
}

function applyFilterToCanvas (c, W, H) {
  const filter = FILTERS[state.currentFilter].id
  const imageData = c.getImageData(0, 0, W, H)
  const data = imageData.data

  switch (filter) {
    case 'SKETCH': applySketch(data, W, H); break
    case 'GLITCH': applyGlitch(data, W, H); break
    case 'PIXELATE': c.putImageData(imageData, 0, 0); applyPixelate(c, W, H); embedFingerprintPixels(c.getImageData(0,0,W,H).data, W, H); drawBakedWatermarks(c, W, H, true); return
    case 'NEON': applyNeon(data, W, H); break
    case 'MATRIX': c.putImageData(imageData, 0, 0); applyMatrix(c, W, H); embedFingerprintPixels(c.getImageData(0,0,W,H).data, W, H); drawBakedWatermarks(c, W, H, true); return
    case 'INVERT': applyInvert(data, W, H); break
    case 'THERMAL': applyThermal(data, W, H); break
    case 'VINTAGE': applyVintage(data, W, H); break
  }
  embedFingerprintPixels(data, W, H)
  c.putImageData(imageData, 0, 0)
  drawBakedWatermarks(c, W, H, true)
}

function applySketch (data, W, H) {
  const gray = new Uint8ClampedArray(W * H)
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    gray[j] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }
  const gx = new Float32Array(W * H)
  const gy = new Float32Array(W * H)
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x
      gx[i] = -gray[i - W - 1] - 2 * gray[i - 1] - gray[i + W - 1] + gray[i - W + 1] + 2 * gray[i + 1] + gray[i + W + 1]
      gy[i] = -gray[i - W - 1] - 2 * gray[i - W] - gray[i - W + 1] + gray[i + W - 1] + 2 * gray[i + W] + gray[i + W + 1]
    }
  }
  for (let y = 0, j = 0; y < H; y++) {
    for (let x = 0; x < W; x++, j++) {
      const i = j * 4
      const mag = Math.min(255, Math.sqrt(gx[j] * gx[j] + gy[j] * gy[j]))
      const inv = 255 - mag
      const tone = Math.pow(inv / 255, 1.5) * 255
      data[i] = tone
      data[i + 1] = tone
      data[i + 2] = tone
      data[i + 3] = 255
    }
  }
}

function applyGlitch (data, W, H) {
  const orig = new Uint8ClampedArray(data)
  const shiftR = Math.floor(W * 0.012)
  const shiftG = Math.floor(W * 0.006)
  const shiftB = Math.floor(W * 0.003)
  for (let y = 0; y < H; y++) {
    const rowOff = y * W
    for (let x = 0; x < W; x++) {
      const i = (rowOff + x) * 4
      const xr = Math.min(W - 1, Math.max(0, x + shiftR))
      const xg = Math.min(W - 1, Math.max(0, x - shiftG))
      const xb = Math.min(W - 1, Math.max(0, x + shiftB))
      data[i] = orig[(rowOff + xr) * 4]
      data[i + 1] = orig[(rowOff + xg) * 4 + 1]
      data[i + 2] = orig[(rowOff + xb) * 4 + 2]
    }
  }
}

function applyPixelate (c, W, H) {
  const pxSize = Math.max(4, Math.floor(Math.min(W, H) / 80))
  const smallW = Math.ceil(W / pxSize)
  const smallH = Math.ceil(H / pxSize)
  const tmp = document.createElement('canvas')
  tmp.width = smallW
  tmp.height = smallH
  const tctx = tmp.getContext('2d')
  tctx.drawImage(c.canvas || c, 0, 0, smallW, smallH)
  c.imageSmoothingEnabled = false
  c.clearRect(0, 0, W, H)
  c.drawImage(tmp, 0, 0, smallW, smallH, 0, 0, W, H)
  c.imageSmoothingEnabled = true
}

function applyNeon (data, W, H) {
  const gray = new Uint8ClampedArray(W * H)
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    gray[j] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
  }
  const gx = new Float32Array(W * H)
  const gy = new Float32Array(W * H)
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x
      gx[i] = -gray[i - W - 1] - 2 * gray[i - 1] - gray[i + W - 1] + gray[i - W + 1] + 2 * gray[i + 1] + gray[i + W + 1]
      gy[i] = -gray[i - W - 1] - 2 * gray[i - W] - gray[i - W + 1] + gray[i + W - 1] + 2 * gray[i + W] + gray[i + W + 1]
    }
  }
  for (let y = 0, j = 0; y < H; y++) {
    for (let x = 0; x < W; x++, j++) {
      const i = j * 4
      const mag = Math.min(255, Math.sqrt(gx[j] * gx[j] + gy[j] * gy[j]))
      const t = mag / 255
      data[i] = Math.floor(t * 0)
      data[i + 1] = Math.floor(t * 245)
      data[i + 2] = Math.floor(t * 255)
      data[i + 3] = 255
    }
  }
}

function initMatrixDrops () {
  const cols = Math.floor(canvasEl.width / 14) || 60
  state.matrixDrops = new Array(cols).fill(1).map(() => Math.random() * -100)
}

function applyMatrix (c, W, H) {
  const imageData = c.getImageData(0, 0, W, H)
  const data = imageData.data
  for (let i = 0; i < data.length; i += 4) {
    const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    const thresh = g > 100 ? 1 : 0.3
    data[i] = Math.floor(g * 0.1 * thresh)
    data[i + 1] = Math.floor(g * thresh)
    data[i + 2] = Math.floor(g * 0.3 * thresh)
  }
  c.putImageData(imageData, 0, 0)

  const fontSize = 14
  c.font = `${fontSize}px monospace`
  const cols = Math.floor(W / fontSize)
  if (state.matrixDrops.length !== cols) initMatrixDrops()
  for (let i = 0; i < cols; i++) {
    const char = state.matrixChars[Math.floor(Math.random() * state.matrixChars.length)]
    const y = state.matrixDrops[i] * fontSize
    c.fillStyle = 'rgba(0, 255, 70, 0.35)'
    c.fillText(char, i * fontSize, y)
    if (y > H && Math.random() > 0.975) state.matrixDrops[i] = 0
    state.matrixDrops[i] += 0.5
  }
}

function applyInvert (data, W, H) {
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255 - data[i]
    data[i + 1] = 255 - data[i + 1]
    data[i + 2] = 255 - data[i + 2]
  }
}

function applyThermal (data, W, H) {
  for (let i = 0; i < data.length; i += 4) {
    const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    let r, gg, b
    if (g < 64) { r = 0; gg = 0; b = Math.floor((g / 63) * 255) }
    else if (g < 128) { r = 0; gg = Math.floor(((g - 64) / 63) * 255); b = 255 }
    else if (g < 192) { r = Math.floor(((g - 128) / 63) * 255); gg = 255; b = 255 - Math.floor(((g - 128) / 63) * 255) }
    else { r = 255; gg = 255 - Math.floor(((g - 192) / 63) * 255); b = 0 }
    data[i] = r; data[i + 1] = gg; data[i + 2] = b
  }
}

function applyVintage (data, W, H) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189)
    data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168)
    data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131)
  }
  const cx = W / 2, cy = H / 2, maxD = Math.hypot(cx, cy)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      const d = Math.hypot(x - cx, y - cy) / maxD
      const v = 1 - Math.pow(d, 1.6) * 0.7
      data[i] = Math.floor(data[i] * v)
      data[i + 1] = Math.floor(data[i + 1] * v)
      data[i + 2] = Math.floor(data[i + 2] * v)
    }
  }
}

function drawNeonBorder (c, pts) {
  const f = FILTERS[state.currentFilter]
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'

  for (let g = 3; g >= 1; g--) {
    c.beginPath()
    c.moveTo(pts[0].x, pts[0].y)
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y)
    c.closePath()
    c.strokeStyle = f.color
    c.lineWidth = state.borderWidth * g
    c.globalAlpha = 0.12 * g
    c.shadowColor = f.color
    c.shadowBlur = 20 * g
    c.stroke()
  }

  c.beginPath()
  c.moveTo(pts[0].x, pts[0].y)
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y)
  c.closePath()
  c.strokeStyle = '#ffffff'
  c.lineWidth = Math.max(1, state.borderWidth / 2)
  c.globalAlpha = 0.9
  c.shadowBlur = 0
  c.stroke()

  pts.forEach(p => {
    c.beginPath()
    c.arc(p.x, p.y, state.borderWidth + 2, 0, Math.PI * 2)
    c.fillStyle = f.color
    c.shadowColor = f.color
    c.shadowBlur = 15
    c.fill()
  })
  c.restore()
}

function drawFilterLabel (c, pts) {
  const f = FILTERS[state.currentFilter]
  const topPoints = [...pts].sort((a, b) => a.y - b.y).slice(0, 2)
  const topMidX = (topPoints[0].x + topPoints[1].x) / 2
  const topMidY = Math.min(topPoints[0].y, topPoints[1].y)
  const text = `PORTAL: ${f.name}`
  c.save()
  c.font = 'bold 16px "Courier New", monospace'
  const metrics = c.measureText(text)
  const padX = 14, padY = 8
  const boxW = metrics.width + padX * 2
  const boxH = 24 + padY
  const bx = topMidX - boxW / 2
  const by = topMidY - boxH - 18
  c.fillStyle = 'rgba(10, 10, 20, 0.85)'
  c.strokeStyle = f.color
  c.lineWidth = 2
  c.shadowColor = f.color
  c.shadowBlur = 12
  roundRect(c, bx, by, boxW, boxH, 6)
  c.fill()
  c.stroke()
  c.shadowBlur = 0
  c.fillStyle = f.color
  c.shadowColor = f.color
  c.shadowBlur = 8
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(text, topMidX, by + boxH / 2 + 1)
  c.restore()
}

function roundRect (c, x, y, w, h, r) {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

function checkPinchGesture (now) {
  if (!state.gestureEnabled) return
  const check = (hand) => {
    if (!hand) return false
    const t = hand[THUMB_TIP], idx = hand[INDEX_FINGER_TIP]
    const d = Math.hypot((t.x - idx.x), (t.y - idx.y))
    return d < 0.05
  }
  const pinched = check(state.leftHand) || check(state.rightHand)
  if (pinched && now - state.lastPinchTime > state.pinchCooldown) {
    nextFilter()
    state.lastPinchTime = now
  }
}

function updateStatus (msg, color) {
  statusTextEl.textContent = msg
  statusTextEl.style.color = color || '#00f5ff'
}

async function initMediaPipe () {
  updateStatus('Memuat model MediaPipe Hands...', '#ffff00')
  const hands = new Hands({
    locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
  })
  hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.5
  })
  hands.onResults(onResults)
  state.hands = hands

  updateStatus('Meminta izin webcam...', '#ffff00')
  const camera = new Camera(videoEl, {
    onFrame: async () => {
      await state.hands.send({ image: videoEl })
    },
    width: 1280,
    height: 720
  })
  state.camera = camera
  await camera.start()
}

async function main () {
  setupUI()
  installAntiTamper()
  printConsoleWatermark()
  try {
    await initMediaPipe()
    updateStatus('Siap! Tunjukkan kedua tangan.', '#00ff88')
    loadingEl.classList.add('fade-out')
    setTimeout(() => loadingEl.remove(), 600)
  } catch (err) {
    console.error(err)
    updateStatus('Error: ' + err.message, '#ff3366')
    loadingEl.innerHTML = `<p style="color:#ff3366">⚠️ Gagal inisialisasi: ${err.message}</p>`
  }
}

function printConsoleWatermark () {
  const art = [
    '',
    '╔══════════════════════════════════════════════════════════════════╗',
    '║  ██████╗ ███████╗████████╗██████╗  ██████╗ ██╗     ███████╗███╗  ║',
    '║  ██╔══██╗██╔════╝╚══██╔══╝██╔══██╗██╔═══██╗██║     ██╔════╝╚██║  ║',
    '║  ██████╔╝█████╗     ██║   ██████╔╝██║   ██║██║     █████╗   ██║  ║',
    '║  ██╔══██╗██╔══╝     ██║   ██╔══██╗██║   ██║██║     ██╔══╝   ██║  ║',
    '║  ██║  ██║███████╗   ██║   ██║  ██║╚██████╔╝███████╗███████╗███║  ║',
    '║  ╚═╝  ╚═╝╚══════╝   ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚══════╝╚══╝  ║',
    '╠══════════════════════════════════════════════════════════════════╣',
    `║  PROJECT : RetroLens Portal - Hand Tracking Filter Camera         ║`,
    `║  OWNER   : @aiilanmlana-hash                                      ║`,
    `║  GITHUB  : ${__WM_OWNER__.padEnd(49)}║`,
    '║  LICENSE : All rights reserved - DO NOT PLAGIARIZE                ║',
    '╚══════════════════════════════════════════════════════════════════╝',
    ''
  ].join('\n')
  try { console.log('%c' + art, 'color:#00f5ff; font-family:monospace; line-height:1.2') } catch (e) {}
  try { console.log('%c⚠️  Watermark anti-plagiarisme tertanam di canvas (lapisan visual + pixel fingerprint).', 'color:#ff3366; font-weight:bold') } catch (e) {}
  try { console.log('%c   Menghapus watermark = pelanggaran hak cipta.', 'color:#ff3366') } catch (e) {}
}

function createDomWatermark () {
  const id = '__wm_aiilanmlana__'
  if (document.getElementById(id)) return
  const el = document.createElement('div')
  el.id = id
  el.dataset.wm1 = __WM_OWNER__
  el.dataset.wm2 = __WM_FINGERPRINT__
  el.style.cssText = [
    'position:fixed',
    'bottom:8px',
    'left:50%',
    'transform:translateX(-50%)',
    'z-index:999999',
    'padding:5px 14px',
    'background:rgba(10,10,20,0.55)',
    'backdrop-filter:blur(6px)',
    'border:1px solid rgba(0,245,255,0.35)',
    'border-radius:20px',
    'font:bold 11px "Courier New",monospace',
    'color:#00f5ff',
    'text-shadow:0 0 6px rgba(0,245,255,0.7)',
    'letter-spacing:0.5px',
    'pointer-events:none',
    'user-select:none',
    'opacity:0.9'
  ].join(';')
  el.textContent = `🔮 ${__WM_SHORT__} • DO NOT REMOVE`
  document.body.appendChild(el)
}

function installAntiTamper () {
  createDomWatermark()

  const expected = __WM_FULL__.length + (__WM_OWNER__[5] || '').charCodeAt(0)
  setInterval(() => {
    try {
      const id = '__wm_aiilanmlana__'
      if (!document.getElementById(id)) createDomWatermark()
      else {
        const el = document.getElementById(id)
        if (!el.dataset.wm1 || el.dataset.wm1 !== __WM_OWNER__) createDomWatermark()
        if (el.style.display === 'none' || el.style.visibility === 'hidden' || parseFloat(el.style.opacity) < 0.2) {
          createDomWatermark(); el.remove()
        }
      }
      if (typeof __WM_CHECK__ !== 'number' || __WM_CHECK__ === 0 || __WM_CHECK__ !== expected) {
        location.reload()
      }
    } catch (e) {}
  }, 700)

  try {
    const obs = new MutationObserver((mut) => {
      for (const m of mut) {
        const removed = Array.from(m.removedNodes || [])
        if (removed.some(n => n.id === '__wm_aiilanmlana__')) createDomWatermark()
      }
    })
    obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true })
  } catch (e) {}
}

main()
