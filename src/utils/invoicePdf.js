/**
 * Utilidad de Facturación PDF (PDF 1.4) para Maquiser SRL Cloud ERP.
 * Descarga la factura PDF oficial desde el backend FastAPI y cuenta con
 * generador local PDF 1.4 en el navegador como respaldo inmediato.
 */

function encodeWinAnsiPdfText(text) {
  const cleaned = String(text || '').replace(/\r?\n/g, ' ')
  const bytes = []
  for (let i = 0; i < cleaned.length; i++) {
    let code = cleaned.charCodeAt(i)
    if (code > 255) code = 63 // '?'
    if (code === 40 || code === 41 || code === 92) {
      bytes.push(92) // '\'
    }
    bytes.push(code)
  }
  return bytes
}

function wrapText(text, maxWidth = 52) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['']
  const lines = []
  let current = ''
  for (const w of words) {
    if (!current) {
      current = w.slice(0, maxWidth)
    } else if (current.length + 1 + w.length <= maxWidth) {
      current += ' ' + w
    } else {
      lines.push(current)
      current = w.slice(0, maxWidth)
    }
  }
  if (current) lines.push(current)
  return lines
}

function fmtBs(val) {
  const num = Number(val || 0)
  return `Bs. ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function buildClientInvoicePdfBlob(invoiceData) {
  const W = 595.28
  const H = 841.89
  const chunks = []

  const pushAscii = (str) => {
    for (let i = 0; i < str.length; i++) {
      chunks.push(str.charCodeAt(i) & 0xff)
    }
  }

  const rect = (x, y, w, h, fillRgb, strokeRgb, lineW = 0.75) => {
    if (fillRgb) pushAscii(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg\n`)
    if (strokeRgb) pushAscii(`${lineW.toFixed(2)} w ${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG\n`)
    const op = fillRgb && strokeRgb ? 'B' : fillRgb ? 'f' : 'S'
    pushAscii(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${op}\n`)
  }

  const drawText = (x, y, txt, font = 'F1', size = 10, rgb = [0.06, 0.09, 0.16]) => {
    pushAscii(`BT /${font} ${size.toFixed(1)} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (`)
    const encoded = encodeWinAnsiPdfText(txt)
    for (const b of encoded) chunks.push(b)
    pushAscii(`) Tj ET\n`)
  }

  const drawTextRight = (xRight, y, txt, font = 'F1', size = 10, rgb = [0.06, 0.09, 0.16]) => {
    const str = String(txt || '')
    const factor = font === 'F2' ? 0.54 : 0.50
    let width = 0
    for (const ch of str) {
      if (' .,:;iIl1'.includes(ch)) width += 0.28
      else if ('MWmw'.includes(ch)) width += 0.72
      else width += factor
    }
    drawText(xRight - width * size, y, str, font, size, rgb)
  }

  const drawLine = (x1, y1, x2, y2, strokeRgb = [0.82, 0.85, 0.90], lineW = 0.75) => {
    pushAscii(`${lineW.toFixed(2)} w ${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S\n`)
  }

  const invoiceNum = String(invoiceData.invoice_number || 'FAC-2026-0001')
  const orderCode = String(invoiceData.order_code || invoiceData.name || 'PED-2026-001')
  const partnerName = String(invoiceData.partner_name || 'Cliente Particular')
  const nitCi = String(invoiceData.nit_ci || 'S/N')
  const contactName = String(invoiceData.contact_name || partnerName)
  const email = String(invoiceData.email || 'No especificado')
  const phone = String(invoiceData.phone || 'No especificado')
  const stateLabel = String(invoiceData.state || 'CONFIRMADO').toUpperCase().replace(/_/g, ' ')
  const notes = String(invoiceData.notes || '').trim()
  const total = Number(invoiceData.total ?? invoiceData.amount_total ?? 0)
  const now = new Date()
  const issuedStr = invoiceData.issued_at
    ? String(invoiceData.issued_at).slice(0, 16).replace('T', ' ')
    : `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  // Header
  rect(0, H - 118, W, 118, [0.06, 0.09, 0.16])
  rect(0, H - 122, W, 4, [0.15, 0.39, 0.92])
  drawText(40, H - 46, 'MAQUISER SRL', 'F2', 22, [1, 1, 1])
  drawText(40, H - 64, 'CONFECCION TEXTIL, UNIFORMES Y ROPA INDUSTRIAL', 'F2', 8.5, [0.58, 0.77, 0.99])
  drawText(40, H - 82, 'Av. Blanco Galindo Km 4.5 - Cochabamba, Bolivia', 'F1', 8.5, [0.80, 0.85, 0.92])
  drawText(40, H - 96, 'NIT Emisor: 348921024  |  Tel: +591 4 4520190  |  ventas@maquiser.bo', 'F1', 8.5, [0.80, 0.85, 0.92])

  rect(W - 215, H - 104, 175, 82, [0.11, 0.17, 0.29], [0.24, 0.51, 0.96], 1.0)
  drawText(W - 203, H - 40, 'FACTURA COMERCIAL', 'F2', 11.5, [1, 1, 1])
  drawText(W - 203, H - 56, `Nro: ${invoiceNum}`, 'F2', 10, [0.38, 0.76, 0.98])
  drawText(W - 203, H - 71, `Ref. Cotizacion: ${orderCode}`, 'F1', 8.2, [0.85, 0.90, 0.96])
  drawText(W - 203, H - 84, `Fecha: ${issuedStr}`, 'F1', 8.2, [0.85, 0.90, 0.96])
  drawText(W - 203, H - 97, `Estado: ${stateLabel}`, 'F2', 8.0, [0.43, 0.91, 0.72])

  // Client card
  const cardTop = H - 140
  const cardH = 84
  rect(40, cardTop - cardH, W - 80, cardH, [0.97, 0.98, 0.99], [0.85, 0.88, 0.93], 0.8)
  drawText(52, cardTop - 18, 'DATOS DEL CLIENTE / INSTITUCION', 'F2', 8.5, [0.15, 0.39, 0.92])
  drawLine(52, cardTop - 24, W - 52, cardTop - 24, [0.88, 0.91, 0.95], 0.6)

  drawText(52, cardTop - 40, 'Razon Social:', 'F2', 8.5, [0.35, 0.40, 0.48])
  drawText(122, cardTop - 40, partnerName.slice(0, 42), 'F2', 9.2, [0.06, 0.09, 0.16])
  drawText(370, cardTop - 40, 'NIT / CI:', 'F2', 8.5, [0.35, 0.40, 0.48])
  drawText(418, cardTop - 40, nitCi.slice(0, 24), 'F2', 9.2, [0.06, 0.09, 0.16])

  drawText(52, cardTop - 56, 'Contacto:', 'F2', 8.5, [0.35, 0.40, 0.48])
  drawText(122, cardTop - 56, contactName.slice(0, 38), 'F1', 8.8, [0.15, 0.20, 0.28])
  drawText(370, cardTop - 56, 'Telefono:', 'F2', 8.5, [0.35, 0.40, 0.48])
  drawText(418, cardTop - 56, phone.slice(0, 24), 'F1', 8.8, [0.15, 0.20, 0.28])

  drawText(52, cardTop - 72, 'Correo:', 'F2', 8.5, [0.35, 0.40, 0.48])
  drawText(122, cardTop - 72, email.slice(0, 42), 'F1', 8.8, [0.15, 0.20, 0.28])
  drawText(370, cardTop - 72, 'Moneda:', 'F2', 8.5, [0.35, 0.40, 0.48])
  drawText(418, cardTop - 72, 'Bolivianos (BOB)', 'F1', 8.8, [0.15, 0.20, 0.28])

  // Items header
  let yCursor = cardTop - cardH - 20
  rect(40, yCursor - 24, W - 80, 24, [0.12, 0.23, 0.54])
  drawText(50, yCursor - 15, 'CANT.', 'F2', 8.5, [1, 1, 1])
  drawText(95, yCursor - 15, 'DESCRIPCION DE PRENDA / ESPECIFICACION TEXTIL', 'F2', 8.5, [1, 1, 1])
  drawTextRight(455, yCursor - 15, 'P. UNIT.', 'F2', 8.5, [1, 1, 1])
  drawTextRight(545, yCursor - 15, 'SUBTOTAL', 'F2', 8.5, [1, 1, 1])
  yCursor -= 24

  const items = Array.isArray(invoiceData.items) && invoiceData.items.length > 0
    ? invoiceData.items
    : [{ name: notes || `Confeccion textil institucional - ${orderCode}`, quantity: 1, unit_price: total, subtotal: total }]

  items.forEach((it, idx) => {
    const qty = Number(it.quantity || 1)
    const unitP = Number(it.unit_price ?? it.price ?? it.list_price ?? 0)
    const sub = Number(it.subtotal ?? qty * unitP)
    const nameLines = wrapText(it.name || 'Prenda Textil Maquiser', 52)
    const specsParts = []
    if (it.color) specsParts.push(`Color: ${it.color}`)
    if (it.fabric) specsParts.push(`Tela: ${it.fabric}`)
    if (it.weight) specsParts.push(`(${it.weight})`)
    const specLines = specsParts.length > 0 ? wrapText(specsParts.join(' | '), 56) : []
    const allLines = [...nameLines, ...specLines]
    const rowH = Math.max(24, 10 + allLines.length * 12)
    if (yCursor - rowH < 235) return

    const bg = idx % 2 === 0 ? [1, 1, 1] : [0.97, 0.98, 0.99]
    rect(40, yCursor - rowH, W - 80, rowH, bg, [0.89, 0.91, 0.95], 0.5)
    drawText(54, yCursor - 15, String(qty), 'F2', 9.0, [0.06, 0.09, 0.16])

    let ly = yCursor - 14
    allLines.forEach((ln, li) => {
      const isSpec = li >= nameLines.length
      drawText(95, ly, ln, isSpec ? 'F1' : 'F2', isSpec ? 7.8 : 8.8, isSpec ? [0.39, 0.45, 0.54] : [0.06, 0.09, 0.16])
      ly -= 12
    })
    drawTextRight(455, yCursor - 15, fmtBs(unitP), 'F1', 8.8, [0.20, 0.25, 0.33])
    drawTextRight(545, yCursor - 15, fmtBs(sub), 'F2', 9.0, [0.06, 0.09, 0.16])
    yCursor -= rowH
  })

  // Summary box
  yCursor -= 16
  const boxTop = Math.min(yCursor, 240)
  const obsLines = wrapText(notes || 'Cotizacion completada y confirmada en sistema ERP.', 44).slice(0, 4)
  rect(40, boxTop - 86, 290, 86, [0.98, 0.98, 0.99], [0.86, 0.89, 0.94], 0.6)
  drawText(50, boxTop - 16, 'OBSERVACIONES Y DETALLE:', 'F2', 8.0, [0.30, 0.36, 0.45])
  let oy = boxTop - 30
  obsLines.forEach((ol) => {
    drawText(50, oy, ol, 'F1', 8.0, [0.20, 0.25, 0.33])
    oy -= 11
  })

  const ivaCredit = total * 0.13
  rect(345, boxTop - 86, W - 385, 86, [0.97, 0.98, 1.0], [0.82, 0.86, 0.93], 0.7)
  drawText(355, boxTop - 18, 'Subtotal Neto:', 'F1', 8.5, [0.35, 0.40, 0.48])
  drawTextRight(545, boxTop - 18, fmtBs(total), 'F2', 8.8, [0.06, 0.09, 0.16])
  drawText(355, boxTop - 34, 'IVA 13% (Credito Fiscal):', 'F1', 8.0, [0.35, 0.40, 0.48])
  drawTextRight(545, boxTop - 34, fmtBs(ivaCredit), 'F1', 8.3, [0.25, 0.30, 0.38])
  drawText(355, boxTop - 49, 'Descuento Aplicado:', 'F1', 8.0, [0.35, 0.40, 0.48])
  drawTextRight(545, boxTop - 49, 'Bs. 0.00', 'F1', 8.3, [0.25, 0.30, 0.38])

  rect(345, boxTop - 86, W - 385, 28, [0.15, 0.39, 0.92])
  drawText(355, boxTop - 76, 'TOTAL A PAGAR:', 'F2', 9.5, [1, 1, 1])
  drawTextRight(545, boxTop - 76, fmtBs(total), 'F2', 11.0, [1, 1, 1])

  // Footer
  drawLine(40, 62, W - 40, 62, [0.85, 0.88, 0.92], 0.7)
  drawText(40, 47, 'Maquiser SRL - Cloud ERP Textil & Confeccion Industrial (Supabase PostgreSQL)', 'F2', 8.0, [0.35, 0.40, 0.48])
  drawText(40, 35, 'Documento de factura generado automaticamente al completar la cotizacion comercial.', 'F1', 7.8, [0.50, 0.56, 0.65])
  drawTextRight(W - 40, 35, `Doc: ${invoiceNum}`, 'F1', 7.8, [0.50, 0.56, 0.65])

  // Assemble PDF bytes cleanly
  const streamBytes = new Uint8Array(chunks)
  const enc = new TextEncoder()
  const parts = []
  let byteLen = 0
  const pushBytes = (arr) => {
    parts.push(arr)
    byteLen += arr.length
  }
  const pushText = (s) => pushBytes(enc.encode(s))

  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a])) // %PDF-1.4\n

  const offsets = [0]
  const addObj = (bodyParts) => {
    offsets.push(byteLen)
    bodyParts.forEach((bp) => (typeof bp === 'string' ? pushText(bp) : pushBytes(bp)))
  }

  addObj(['1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'])
  addObj(['2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'])
  addObj([`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W.toFixed(2)} ${H.toFixed(2)}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`])
  addObj(['4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n'])
  addObj(['5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n'])
  addObj([`6 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n`, streamBytes, '\nendstream\nendobj\n'])

  const xrefPos = byteLen
  pushText(`xref\n0 ${offsets.length}\n`)
  pushText('0000000000 65535 f \n')
  for (let i = 1; i < offsets.length; i++) {
    pushText(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }
  pushText(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`)

  const out = new Uint8Array(byteLen)
  let pos = 0
  for (const p of parts) {
    out.set(p, pos)
    pos += p.length
  }
  return new Blob([out], { type: 'application/pdf' })
}

export async function generateAndDownloadInvoicePdf({ apiUrl, invoiceData, openPreview = false }) {
  const invoiceNum = invoiceData?.invoice_number || (invoiceData?.id ? `FAC-2026-${String(invoiceData.id).padStart(4, '0')}` : 'FAC-2026-0001')
  const filename = `Factura_Maquiser_${invoiceNum}.pdf`
  let blob = null

  if (apiUrl && invoiceData?.id) {
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 6000)
      const res = await fetch(`${apiUrl}/api/v1/sales/${invoiceData.id}/invoice.pdf${openPreview ? '?inline=true' : ''}`, {
        signal: controller.signal
      })
      clearTimeout(timer)
      if (res.ok) {
        blob = await res.blob()
      }
    } catch {
      // Respaldo instantáneo local si el backend está dormido o sin red
    }
  }

  if (!blob) {
    blob = buildClientInvoicePdfBlob({ ...invoiceData, invoice_number: invoiceNum })
  }

  const blobUrl = URL.createObjectURL(blob)
  if (openPreview) {
    window.open(blobUrl, '_blank', 'noopener,noreferrer')
  } else {
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 30000)
  return filename
}
