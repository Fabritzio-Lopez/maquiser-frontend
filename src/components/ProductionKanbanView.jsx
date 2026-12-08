import React, { useEffect, useState } from 'react'
import {
  Scissors, Factory, CheckCircle2, ArrowRight, ShieldCheck,
  Clock, Eye, Plus, RefreshCw, X, AlertTriangle
} from 'lucide-react'

const STAGES = [
  { id: 'corte', title: '1. Corte de Tela', icon: Scissors, color: 'border-blue-500 bg-blue-50 text-blue-700' },
  { id: 'confeccion', title: '2. Confección & Costura', icon: Factory, color: 'border-amber-500 bg-amber-50 text-amber-700' },
  { id: 'bordado', title: '3. Bordado Computarizado', icon: ShieldCheck, color: 'border-purple-500 bg-purple-50 text-purple-700' },
  { id: 'control_calidad', title: '4. Control de Calidad', icon: Clock, color: 'border-rose-500 bg-rose-50 text-rose-700' },
  { id: 'terminado', title: '5. Listo para Entrega', icon: CheckCircle2, color: 'border-emerald-500 bg-emerald-50 text-emerald-700' },
]

export default function ProductionKanbanView({ apiUrl, backendStatus, canEdit = true }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [toast, setToast] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newOrder, setNewOrder] = useState({
    product_name: 'Uniforme Escolar Completo Varón',
    partner_name: 'Colegio San Ignacio',
    quantity: 100,
    state: 'corte',
    responsible: 'Taller de Corte Central'
  })

  const fetchProduction = () => {
    setLoading(true)
    fetch(`${apiUrl}/api/v1/production`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setOrders(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }

  useEffect(() => {
    fetchProduction()
  }, [apiUrl, backendStatus])

  const handleAdvanceStage = async (orderId, currentStage) => {
    if (!canEdit) return
    const stageFlow = ['corte', 'confeccion', 'bordado', 'control_calidad', 'terminado']
    const nextIdx = stageFlow.indexOf(currentStage) + 1
    if (nextIdx >= stageFlow.length) return

    const nextStage = stageFlow[nextIdx]
    const stageTitle = STAGES.find(s => s.id === nextStage)?.title || nextStage
    setBusyId(orderId)
    setToast(null)
    try {
      const res = await fetch(`${apiUrl}/api/v1/production/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: nextStage })
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.detail || 'Error al actualizar en Supabase')
      }
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, state: nextStage } : o))
      setToast({ ok: true, text: `Orden actualizada a "${stageTitle}" y guardada permanentemente en Supabase PostgreSQL.` })
      setTimeout(() => setToast(null), 5000)
    } catch (err) {
      setToast({ ok: false, text: `No se pudo guardar el cambio en Supabase: ${err.message}` })
    } finally {
      setBusyId(null)
    }
  }

  const handleCreateProduction = async (e) => {
    e.preventDefault()
    if (!canEdit) return
    setCreating(true)
    setToast(null)
    try {
      const res = await fetch(`${apiUrl}/api/v1/production`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newOrder,
          quantity: parseInt(newOrder.quantity, 10) || 1
        })
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.detail || 'Error al registrar orden en Supabase')
      }
      setOrders(prev => [data, ...prev])
      setShowCreateModal(false)
      setNewOrder({
        product_name: 'Uniforme Escolar Completo Varón',
        partner_name: 'Colegio San Ignacio',
        quantity: 100,
        state: 'corte',
        responsible: 'Taller de Corte Central'
      })
      setToast({ ok: true, text: `¡Orden ${data.name} registrada en Supabase PostgreSQL!` })
      setTimeout(() => setToast(null), 5000)
    } catch (err) {
      setToast({ ok: false, text: `Error al crear orden: ${err.message}` })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Feedback de guardado en Supabase */}
      {toast && (
        <div
          className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between shadow-sm animate-fadeIn ${
            toast.ok
              ? 'bg-emerald-50 border border-emerald-300 text-emerald-800'
              : 'bg-rose-50 border border-rose-300 text-rose-800'
          }`}
        >
          <div className="flex items-center space-x-2">
            {toast.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
            <span>{toast.text}</span>
          </div>
          <button onClick={() => setToast(null)} className="p-1 opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Cabecera */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
            Módulo MRP • Taller de Confección Textil
          </span>
          <h2 className="text-2xl font-black text-slate-900 mt-2">Flujo de Producción en Taller</h2>
          <p className="text-xs text-slate-500 mt-1">
            Control de lotes en estaciones de tendido, corte, costura y bordadora Tajima computarizada (persistencia en Supabase).
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={fetchProduction}
            className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-all"
            title="Recargar órdenes desde Supabase"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {!canEdit && (
            <div className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold">
              <Eye className="w-3.5 h-3.5 text-blue-600" />
              <span>Modo Consulta (Solo Lectura)</span>
            </div>
          )}

          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-2 rounded-xl">
            Lotes Activos: <strong>{orders.filter(o => o.state !== 'terminado').length}</strong>
          </span>

          {canEdit && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold shadow-md transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Nueva Orden MRP</span>
            </button>
          )}
        </div>
      </div>

      {/* Tablero Kanban de 5 Columnas de Confección */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const StageIcon = stage.icon
          const stageOrders = orders.filter(o => o.state === stage.id)

          return (
            <div key={stage.id} className="bg-slate-100/70 p-4 rounded-3xl border border-slate-200/80 flex flex-col min-h-[500px]">
              {/* Título de Columna */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                <div className="flex items-center space-x-2">
                  <StageIcon className="w-4 h-4 text-slate-700" />
                  <h4 className="text-xs font-black text-slate-900">{stage.title}</h4>
                </div>
                <span className="text-[11px] font-black bg-white px-2 py-0.5 rounded-full text-slate-700 shadow-sm">
                  {stageOrders.length}
                </span>
              </div>

              {/* Tarjetas de Órdenes */}
              <div className="space-y-3 flex-1">
                {stageOrders.length === 0 ? (
                  <div className="h-32 flex items-center justify-center text-center p-3 text-[11px] text-slate-400 italic border-2 border-dashed border-slate-200 rounded-2xl">
                    Estación disponible
                  </div>
                ) : (
                  stageOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex justify-between items-start">
                          <span className="font-mono text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            {ord.name}
                          </span>
                          <span className="text-[11px] font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                            {ord.quantity} unid.
                          </span>
                        </div>
                        <h5 className="font-bold text-xs text-slate-900 line-clamp-2">{ord.product_name}</h5>
                        <p className="text-[11px] text-slate-500 font-medium">{ord.partner_name}</p>
                      </div>

                      <div className="pt-2 border-t border-slate-100">
                        <p className="text-[10px] text-slate-400 block mb-2">{ord.responsible}</p>

                        {stage.id !== 'terminado' ? (
                          canEdit ? (
                            <button
                              onClick={() => handleAdvanceStage(ord.id, ord.state)}
                              disabled={busyId === ord.id}
                              className="w-full flex items-center justify-center space-x-1 py-1.5 px-2 bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-[11px] font-bold transition-all active:scale-95 disabled:opacity-50"
                            >
                              <span>{busyId === ord.id ? 'Guardando...' : 'Avanzar Etapa'}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <div className="w-full py-1.5 px-2 rounded-xl bg-slate-100 text-slate-500 font-bold text-[10px] text-center flex items-center justify-center space-x-1">
                              <Eye className="w-3 h-3 text-slate-400" />
                              <span>En estación (Supervisión)</span>
                            </div>
                          )
                        ) : (
                          <div className="flex items-center justify-center space-x-1 py-1 text-emerald-600 font-black text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Completado / Listo</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Modal: Nueva Orden de Producción */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="text-lg font-black text-slate-900">Nueva Orden de Producción (MRP)</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduction} className="space-y-4 mt-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Prenda / Producto a Confeccionar</label>
                <input
                  type="text"
                  required
                  value={newOrder.product_name}
                  onChange={(e) => setNewOrder({ ...newOrder, product_name: e.target.value })}
                  placeholder="Ej. Chaqueta Escolar Sastre"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Colegio / Empresa Cliente</label>
                <input
                  type="text"
                  required
                  value={newOrder.partner_name}
                  onChange={(e) => setNewOrder({ ...newOrder, partner_name: e.target.value })}
                  placeholder="Ej. Colegio San Ignacio"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Cantidad (Unidades)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newOrder.quantity}
                    onChange={(e) => setNewOrder({ ...newOrder, quantity: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Estación Inicial</label>
                  <select
                    value={newOrder.state}
                    onChange={(e) => setNewOrder({ ...newOrder, state: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white focus:ring-2 focus:ring-purple-600 focus:outline-none"
                  >
                    <option value="corte">1. Corte de Tela</option>
                    <option value="confeccion">2. Confección</option>
                    <option value="bordado">3. Bordado</option>
                    <option value="control_calidad">4. Control de Calidad</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Área / Responsable</label>
                <input
                  type="text"
                  required
                  value={newOrder.responsible}
                  onChange={(e) => setNewOrder({ ...newOrder, responsible: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-purple-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 text-xs font-bold bg-purple-700 hover:bg-purple-800 text-white rounded-xl shadow-md disabled:opacity-50"
                >
                  {creating ? 'Guardando...' : 'Guardar en Supabase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
