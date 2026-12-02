const LOGO_SIZE = { width: 1625, height: 850 }
const WORDMARK = { x: 70, y: 250, w: 640, h: 180 }

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('That file could not be read. Use a PNG or JPEG.'))
    image.src = url
  })
}

export function drawImageFit(image: CanvasImageSource, maxSide: number, sw?: number, sh?: number): HTMLCanvasElement {
  const sourceW = sw ?? (image as HTMLImageElement).naturalWidth
  const sourceH = sh ?? (image as HTMLImageElement).naturalHeight
  const scale = Math.min(1, maxSide / Math.max(sourceW, sourceH))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(2, Math.round(sourceW * scale))
  canvas.height = Math.max(2, Math.round(sourceH * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw the picture.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** Crop the official banner down to the Automat-it wordmark. */
export async function wordmarkCanvas(logoUrl: string): Promise<HTMLCanvasElement> {
  const image = await loadImage(logoUrl)
  const sx = image.naturalWidth / LOGO_SIZE.width
  const sy = image.naturalHeight / LOGO_SIZE.height
  const crop = {
    x: WORDMARK.x * sx,
    y: WORDMARK.y * sy,
    w: WORDMARK.w * sx,
    h: WORDMARK.h * sy,
  }
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 720 / crop.w)
  canvas.width = Math.max(2, Math.round(crop.w * scale))
  canvas.height = Math.max(2, Math.round(crop.h * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw the logo.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height)
  return canvas
}

export function drawCloud(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 520
  canvas.height = 360
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw the cloud.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const puff = (x: number, y: number, r: number, color: string) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  puff(260, 210, 86, '#55BB6A')
  puff(150, 214, 62, '#78D04B')
  puff(365, 208, 70, '#78D04B')
  puff(195, 150, 56, '#A7EB20')
  puff(320, 146, 52, '#A7EB20')
  puff(255, 168, 34, '#F7F7F8')
  ctx.strokeStyle = '#111111'
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(258, 196, 24, 0.15 * Math.PI, 0.85 * Math.PI)
  ctx.stroke()
  return canvas
}

export function drawRocket(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 420
  canvas.height = 540
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not draw the rocket.')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = '#55BB6A'
  ctx.beginPath()
  ctx.moveTo(168, 372)
  ctx.lineTo(210, 492)
  ctx.lineTo(252, 372)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#A7EB20'
  ctx.beginPath()
  ctx.moveTo(186, 372)
  ctx.lineTo(210, 446)
  ctx.lineTo(234, 372)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#78D04B'
  ctx.beginPath()
  ctx.moveTo(148, 268)
  ctx.lineTo(78, 392)
  ctx.lineTo(150, 352)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(272, 268)
  ctx.lineTo(342, 392)
  ctx.lineTo(270, 352)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#111111'
  ctx.beginPath()
  ctx.roundRect(148, 156, 124, 220, 18)
  ctx.fill()

  ctx.fillStyle = '#A7EB20'
  ctx.beginPath()
  ctx.moveTo(148, 168)
  ctx.lineTo(210, 46)
  ctx.lineTo(272, 168)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = '#F7F7F8'
  ctx.beginPath()
  ctx.arc(210, 246, 30, 0, Math.PI * 2)
  ctx.fill()
  ctx.lineWidth = 7
  ctx.strokeStyle = '#A7EB20'
  ctx.stroke()
  return canvas
}
