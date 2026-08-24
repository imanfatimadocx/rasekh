import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

// Course title → template file in /public/certificates/
const COURSE_TEMPLATES: Record<string, string> = {
  'Web Development': '/certificates/web-temp.pdf',
  'Cyber Security': '/certificates/cysec-temp.pdf',
  'Intro to Cybersecurity': '/certificates/cysec-temp.pdf',  // ← add this
  'Programming - Intro to AI': '/certificates/prog-temp.pdf',
  'Programming — Intro to AI': '/certificates/prog-temp.pdf',
}

// Name stamp config — calibrated for PNG-derived PDFs (960 x 678.7 pts)
const NAME_X = 480        // horizontal centre of page
const NAME_Y = 285        // Y from bottom in PDF points
const NAME_FONT_SIZE = 44
const NAME_COLOR = rgb(0x1A / 255, 0x1A / 255, 0x1A / 255)

export async function generateCertificate(
  studentName: string,
  courseTitle: string
): Promise<Uint8Array | null> {
  const templatePath = COURSE_TEMPLATES[courseTitle]
  if (!templatePath) {
    console.error('No certificate template for course:', courseTitle)
    return null
  }

  const res = await fetch(templatePath)
  console.log('cert fetch:', res.status, res.headers.get('content-type'), templatePath)
  if (!res.ok) {
    console.error('Failed to fetch certificate template:', templatePath)
    return null
  }

  const templateBytes = await res.arrayBuffer()
  const pdfDoc = await PDFDocument.load(templateBytes, { ignoreEncryption: true })
  const page = pdfDoc.getPages()[0]

  const font = await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic)

  // Centre the name at NAME_X
  const textWidth = font.widthOfTextAtSize(studentName, NAME_FONT_SIZE)
  page.drawText(studentName, {
    x: NAME_X - textWidth / 2,
    y: NAME_Y,
    size: NAME_FONT_SIZE,
    font,
    color: NAME_COLOR,
  })

  const pdfBytes = await pdfDoc.save()
  return new Uint8Array(pdfBytes)
}

export function downloadPdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)

  // iOS Safari doesn't support programmatic download — open in new tab instead
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  if (isIOS) {
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    return
  }

  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}