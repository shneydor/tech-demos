import { jsPDF } from 'jspdf'
import { PAPERS, type PaperId } from './layout.ts'

function rasterize(svg: string, width: number, height: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        URL.revokeObjectURL(url)
        reject(new Error('Could not draw the sheet.'))
        return
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(image, 0, 0, width, height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/png'))
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not draw the sheet.'))
    }
    image.src = url
  })
}

export async function downloadPdf(pages: string[], paper: PaperId): Promise<void> {
  const spec = PAPERS[paper]
  const pdf = new jsPDF({
    unit: 'mm',
    format: paper === 'a4' ? 'a4' : 'letter',
    compress: true,
  })
  const pxW = Math.round(spec.width * 4)
  const pxH = Math.round(spec.height * 4)
  for (let i = 0; i < pages.length; i++) {
    const png = await rasterize(pages[i], pxW, pxH)
    if (i > 0) pdf.addPage()
    pdf.addImage(png, 'PNG', 0, 0, spec.width, spec.height)
  }
  pdf.save('automat-it-paper-model.pdf')
}
