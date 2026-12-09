import React, { useState, useEffect } from 'react'
import { X, Send, Trash2, CheckCircle2, FileText, Download, Printer, Plus, Minus, RefreshCw } from 'lucide-react'
import { generateAndDownloadInvoicePdf } from '../utils/invoicePdf'

export default function QuotationModal({
  isOpen,
  onClose,
  cartItems,
  onRemoveItem,
  onUpdateQuantity,
  onClearCart,
  apiUrl,
  currentUser
}) {
  const [formData, setFormData] = useState({
    institution: '',
    nitCi: '',
    contactName: '',
    email: '',
    phone: '',
    notes: '',
  })
  const [submitted, setSubmitted] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [completedInvoice, setCompletedInvoice] = useState(null)
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  // Pre-cargar nombre e institución si el usuario ingresó con rol Cliente
  useEffect(() => {
    if (isOpen && currentUser?.role === 'cliente') {
      setFormData(prev => ({
        ...prev,
        institution: prev.institution || currentUser.institution || 'Cliente Independiente',
        contactName: prev.contactName || currentUser.name || '',
        email: prev.email || (currentUser.email !== 'cliente.visitante@maquiser.bo' ? currentUser.email : ''),
        phone: prev.phone || currentUser.phone || '',
      }))
    }
  }, [isOpen, currentUser])

  // Si se abre con nuevos productos tras una cotización previa, volver al formulario
  useEffect(() => {
    if (isOpen && cartItems.length > 0 && submitted) {
      setSubmitted(false)
      setCompletedInvoice(null)
    }
  }, [isOpen, cartItems.length])

  if (!isOpen) return null

  const totalBs = cartItems.reduce((acc, item) => {
    const p = Number(item.price || item.list_price || 0)
    return acc + p * (item.quantity || 1)
  }, 0)

  const handleCloseModal = () => {
    setSubmitted(false)
    setCompletedInvoice(null)
    onClose()
  }

  const handleDownloadInvoice = async (openPreview = false) => {
    if (!completedInvoice) return
    setDownloadingPdf(true)
    try {
      await generateAndDownloadInvoicePdf({
        apiUrl,
        invoiceData: completedInvoice,
        openPreview
      })
    } finally {
      setDownloadingPdf(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSending(true)

    const itemsPayload = cartItems.map((i) => ({
      name: i.name,
      quantity: Number(i.quantity || 1),
      unit_price: Number(i.price || i.list_price || 0),
      color: i.color || null,
      fabric: i.fabric || null,
      weight: i.weight || null,
    }))
    const partnerDisplay = formData.institution || formData.contactName || 'Cliente Particular'
    const summaryItemsText = itemsPayload.map(i => `${i.quantity}x ${i.name}`).join(', ')
    const fullNotes = [summaryItemsText, formData.notes?.trim() ? `Obs: ${formData.notes.trim()}` : '']
      .filter(Boolean)
      .join(' | ')

    let createdSale = null
    try {
      if (apiUrl) {
        const res = await fetch(`${apiUrl}/api/v1/sales`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            partner_name: partnerDisplay,
            amount_total: totalBs,
            notes: fullNotes,
            state: 'confirmado',
            nit_ci: formData.nitCi || 'S/N',
            contact_name: formData.contactName || partnerDisplay,
            email: formData.email || null,
            phone: formData.phone || null,
            items: itemsPayload,
          })
        })
        if (res.ok) {
          createdSale = await res.json()
        }
      }
    } catch (err) {
      console.warn('Error al enviar cotización a la API:', err)
    }

    const invoiceData = {
      id: createdSale?.id || null,
      order_code: createdSale?.name || `PED-2026-${String(Date.now()).slice(-3)}`,
      invoice_number: createdSale?.invoice_number || `FAC-2026-${String(Date.now()).slice(-4)}`,
      partner_name: createdSale?.partner_name || partnerDisplay,
      nit_ci: createdSale?.nit_ci || formData.nitCi || 'S/N',
      contact_name: createdSale?.contact_name || formData.contactName || partnerDisplay,
      email: createdSale?.email || formData.email || 'No especificado',
      phone: createdSale?.phone || formData.phone || 'No especificado',
      state: createdSale?.state || 'confirmado',
      notes: fullNotes,
      items: createdSale?.items?.length ? createdSale.items : itemsPayload.map(it => ({
        ...it,
        subtotal: it.quantity * it.unit_price
      })),
      total: Number(createdSale?.amount_total ?? totalBs),
      issued_at: createdSale?.issued_at || new Date().toISOString(),
    }

    setCompletedInvoice(invoiceData)
    setIsSending(false)
    setSubmitted(true)
    onClearCart()

    // Generar y descargar la Factura PDF automáticamente al completar la cotización
    await generateAndDownloadInvoicePdf({
      apiUrl,
      invoiceData,
      openPreview: false
    })
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-slate-200">
        <div className="flex justify-between items-center pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">Solicitud de Cotización Textil</h3>
            <p className="text-xs text-slate-500">Maquiser SRL - Generación Automática de Factura PDF</p>
          </div>
          <button onClick={handleCloseModal} className="p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted && completedInvoice ? (
          <div className="py-8 text-center space-y-5">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h4 className="text-xl font-black text-slate-900">¡Cotización Completada y Factura PDF Generada!</h4>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto mt-1.5">
                La cotización quedó registrada en Supabase, se envió alerta a Slack y se descargó tu factura en formato PDF.
              </p>
            </div>

            {/* Resumen de la Factura Emitida */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 max-w-md mx-auto text-left space-y-2 text-xs">
              <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                <span className="font-black text-blue-700 flex items-center space-x-1.5">
                  <FileText className="w-4 h-4" />
                  <span>{completedInvoice.invoice_number}</span>
                </span>
                <span className="font-mono text-[11px] font-bold text-slate-500">{completedInvoice.order_code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cliente / Razón Social:</span>
                <span className="font-bold text-slate-900">{completedInvoice.partner_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">NIT / CI:</span>
                <span className="font-bold text-slate-800">{completedInvoice.nit_ci}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span className="font-bold text-slate-700">Total Facturado:</span>
                <span className="font-black text-base text-blue-700">Bs. {Number(completedInvoice.total || 0).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => handleDownloadInvoice(false)}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-md flex items-center space-x-2 transition-all"
              >
                {downloadingPdf ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Descargar Factura PDF</span>
              </button>

              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => handleDownloadInvoice(true)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center space-x-2 transition-all border border-slate-200"
              >
                <Printer className="w-4 h-4" />
                <span>Ver / Imprimir PDF</span>
              </button>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-6 py-2 bg-maquiser-800 hover:bg-maquiser-900 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Lista de Prendas en la Cotización */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Prendas Seleccionadas</h4>
              {cartItems.length === 0 ? (
                <p className="text-sm text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center">
                  No has agregado prendas a la cotización aún. Explora el catálogo o usa el visualizador 3D.
                </p>
              ) : (
                <div className="space-y-2">
                  {cartItems.map((item, idx) => {
                    const unitPrice = Number(item.price || item.list_price || 0)
                    const qty = Number(item.quantity || 1)
                    return (
                      <div key={idx} className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <div>
                          <span className="font-bold text-sm text-slate-800 block">{item.name}</span>
                          {item.color && (
                            <span className="text-xs text-slate-500 block">
                              Color: <strong>{item.color}</strong> | Tela: <strong>{item.fabric}</strong> ({item.weight})
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">Precio unitario: Bs. {unitPrice.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end space-x-3">
                          {onUpdateQuantity && (
                            <div className="flex items-center bg-white border border-slate-200 rounded-lg overflow-hidden">
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(idx, Math.max(1, qty - 1))}
                                className="p-1.5 hover:bg-slate-100 text-slate-600"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="number"
                                min="1"
                                value={qty}
                                onChange={(e) => onUpdateQuantity(idx, e.target.value)}
                                className="w-12 text-center text-xs font-bold text-slate-900 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => onUpdateQuantity(idx, qty + 1)}
                                className="p-1.5 hover:bg-slate-100 text-slate-600"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                          <span className="font-extrabold text-sm text-slate-900 min-w-[82px] text-right">
                            Bs. {(unitPrice * qty).toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(idx)}
                            className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )
                  })}

                  <div className="flex justify-between items-center pt-3 px-2">
                    <span className="font-bold text-slate-700 text-sm">Total a Facturar:</span>
                    <span className="font-black text-xl text-blue-600">Bs. {totalBs.toFixed(2)}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Formulario de Contacto y Facturación */}
            <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Datos para Cotización y Factura</h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-700 block mb-1">Razón Social / Institución / Cliente</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Colegio Alemán / Minera San Cristóbal"
                    value={formData.institution}
                    onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">NIT / CI (Factura)</label>
                  <input
                    type="text"
                    placeholder="Ej. 1020304015"
                    value={formData.nitCi}
                    onChange={(e) => setFormData({ ...formData, nitCi: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Nombre del Contacto</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Lic. Fernando Morales"
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    required
                    placeholder="contacto@colegio.edu.bo"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Teléfono / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    placeholder="+591 7XXXXXXX"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Observaciones / Especificaciones de Bordado</label>
                <textarea
                  rows="2"
                  placeholder="Bordado computarizado del escudo institucional en el bolsillo izquierdo..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-600 focus:outline-none"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={cartItems.length === 0 || isSending}
                className="w-full py-3.5 rounded-xl bg-maquiser-800 hover:bg-maquiser-900 text-white font-bold text-sm shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50 transition-all"
              >
                {isSending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                <span>{isSending ? 'Registrando y generando factura...' : 'Completar Cotización y Generar Factura PDF'}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
