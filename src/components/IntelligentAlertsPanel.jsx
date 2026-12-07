import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  BrainCircuit, AlertTriangle, ShieldCheck, Sparkles, TrendingUp,
  RefreshCw, Send, Play, RotateCcw, PackagePlus, ArrowRight,
  Activity, CheckCircle2, Info, Zap
} from 'lucide-react'

const SAMPLE_DIAGNOSTIC = {
  engine: 'Maquiser AI-DSS v1.0 (Reglas Difusas + Forward Chaining MRP)',
  is_simulation: false,
  metrics: {
    plant_health_index: 77.3,
    total_alerts: 3,
    critical_count: 1,
    preventive_count: 1,
    opportunity_count: 1,
    analyzed_insumos: 5,
    analyzed_orders: 3,
  },
  alerts: [
    {
      id: 'AI-BOT-1',
      insumo_id: null,
      type: 'CUELLO_DE_BOTELLA_MRP',
      severity: 'CRITICA',
      score: 88.0,
      title: 'Insumo Sin Stock Registrado: Cinta reflectiva 3M',
      summary: "El motor BOM (BOM-OVEROL) detectó que el lote OP-2026-102 requiere ~99 metros de 'Cinta reflectiva 3M', pero no figura en almacén.",
      inference_trace: [
        'R6: Regla de integridad BOM (BOM-OVEROL) -> Insumo requerido ausente en almacén',
        'R7: Riesgo de parada en línea de confección pesada',
      ],
      recommendation: "Registrar e ingresar al menos 114 metros de 'Cinta reflectiva 3M' en Inventario antes de avanzar de estación.",
      action_label: 'Ir a Inventario',
      suggested_restock: 114,
      unit: 'metros',
    },
    {
      id: 'AI-INS-1',
      insumo_id: 1,
      type: 'PREDICCION_DESABASTECIMIENTO',
      severity: 'PREVENTIVA',
      score: 41.7,
      title: 'Alerta Preventiva: Tela Drill Azul Marino 65/35',
      summary: 'Stock actual: 500 metros. Demanda comprometida en taller (OP-2026-101, OP-2026-102): 412.5 metros. Cobertura estimada: 14.5 días.',
      inference_trace: [
        'R3: Riesgo de Cobertura Post-Lote (saldo proyectado 87.5m cae cerca del margen de seguridad)',
      ],
      recommendation: 'Reabastecer +50 metros para cubrir producción activa y mantener margen de seguridad del 25%.',
      action_label: 'Reponer +50 metros',
      suggested_restock: 50,
      unit: 'metros',
    },
    {
      id: 'AI-COM-1',
      insumo_id: null,
      type: 'INTELIGENCIA_COMERCIAL',
      severity: 'OPORTUNIDAD',
      score: 55.0,
      title: 'Priorización Estratégica: Constructora Andina',
      summary: 'El pedido PED-2026-002 concentra el 54.5% de los ingresos activos (Bs. 37,500.00 de Bs. 68,850.00).',
      inference_trace: [
        'R8: Regla Pareto de Concentración Comercial (>40% del ingreso en un solo contrato)',
        "R9: Asignar prioridad 'Urgente' en taller para asegurar flujo de caja",
      ],
      recommendation: 'Priorizar inspección de insumos y estación de costura para garantizar entrega sin penalidades.',
      action_label: 'Ver Taller MRP',
      suggested_restock: 0,
      unit: '',
    },
  ],
  insumo_diagnostics: [
    { insumo_id: 1, name: 'Tela Drill Azul Marino 65/35', stock: 500, min_quantity: 50, unit: 'metros', committed_demand: 412.5, projected_remaining: 87.5, days_of_supply: 14.5, risk_score: 41.7, severity: 'PREVENTIVA', recommended_buy: 50 },
    { insumo_id: 5, name: 'Cierre Metálico Reforzado 18cm', stock: 300, min_quantity: 30, unit: 'piezas', committed_demand: 202.5, projected_remaining: 97.5, days_of_supply: 17.8, risk_score: 34.4, severity: 'OPTIMO', recommended_buy: 0 },
    { insumo_id: 4, name: 'Botón de Pasta 4 Huevos 18L', stock: 2000, min_quantity: 200, unit: 'piezas', committed_demand: 810, projected_remaining: 1190, days_of_supply: 29.6, risk_score: 14.9, severity: 'OPTIMO', recommended_buy: 0 },
    { insumo_id: 3, name: 'Hilo Poliéster Calibre 40/2 Azul', stock: 40, min_quantity: 5, unit: 'conos', committed_demand: 10.65, projected_remaining: 29.35, days_of_supply: 45.1, risk_score: 10.0, severity: 'OPTIMO', recommended_buy: 0 },
    { insumo_id: 2, name: 'Tela Popelina Blanca Camisera', stock: 350, min_quantity: 40, unit: 'metros', committed_demand: 43.5, projected_remaining: 306.5, days_of_supply: 96.6, risk_score: 10.0, severity: 'OPTIMO', recommended_buy: 0 },
  ],
}

export default function IntelligentAlertsPanel({ apiUrl, backendStatus, setActiveTab, onAlertsUpdated }) {
  const [report, setReport] = useState(SAMPLE_DIAGNOSTIC)
  const [loading, setLoading] = useState(false)
  const [simProduct, setSimProduct] = useState('Uniforme Escolar Completo')
  const [simQty, setSimQty] = useState(300)
  const [simulating, setSimulating] = useState(false)
  const [actionBusyId, setActionBusyId] = useState(null)
  const [slackNotice, setSlackNotice] = useState(null)
  const [sendingSlack, setSendingSlack] = useState(false)
  const onAlertsUpdatedRef = useRef(onAlertsUpdated)

  useEffect(() => {
    onAlertsUpdatedRef.current = onAlertsUpdated
  }, [onAlertsUpdated])

  const fetchIntelligentReport = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`${apiUrl}/api/v1/alerts/intelligent`)
      if (res.ok) {
        const data = await res.json()
        setReport(data)
        if (onAlertsUpdatedRef.current) onAlertsUpdatedRef.current(data)
      }
    } catch {
      // Mantiene datos locales si la API aún está despertando
    } finally {
      setLoading(false)
    }
  }, [apiUrl])

  useEffect(() => {
    fetchIntelligentReport()
  }, [fetchIntelligentReport, backendStatus])

  const handleSimulate = async (e) => {
    e.preventDefault()
    setSimulating(true)
    try {
      const res = await fetch(`${apiUrl}/api/v1/alerts/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_name: simProduct,
          quantity: Number(simQty) || 100,
          partner_name: 'Simulación What-If (Examen de Grado)',
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setReport(data)
      }
    } catch {
      setSlackNotice({ ok: false, text: 'No se pudo ejecutar la simulación remota; verifica conexión con Render.' })
    } finally {
      setSimulating(false)
    }
  }

  const handleQuickRestock = async (alertItem) => {
    if (!alertItem.insumo_id || !alertItem.suggested_restock) {
      if (alertItem.type === 'INTELIGENCIA_COMERCIAL') setActiveTab('production')
      else setActiveTab('inventory')
      return
    }
    setActionBusyId(alertItem.id)
    try {
      const res = await fetch(`${apiUrl}/api/v1/inventory/${alertItem.insumo_id}/restock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: alertItem.suggested_restock }),
      })
      if (res.ok) {
        await fetchIntelligentReport()
        setSlackNotice({
          ok: true,
          text: `Reposición ejecutada (+${alertItem.suggested_restock} ${alertItem.unit}) y motor de inferencia recalculado en tiempo real.`,
        })
        setTimeout(() => setSlackNotice(null), 5000)
      }
    } catch {
      setActiveTab('inventory')
    } finally {
      setActionBusyId(null)
    }
  }

  const handleNotifySlack = async () => {
    setSendingSlack(true)
    setSlackNotice(null)
    try {
      const res = await fetch(`${apiUrl}/api/v1/alerts/notify-slack`, { method: 'POST' })
      const data = await res.json()
      const sentOk = Boolean(data.success && data.configured)
      setSlackNotice({
        ok: sentOk,
        needsConfig: !data.configured,
        text: data.message || 'No se pudo enviar la alerta a Slack.'
      })
    } catch {
      setSlackNotice({
        ok: false,
        needsConfig: false,
        text: 'No se pudo conectar con el backend en Render. Espera unos segundos a que despierte e intenta nuevamente.'
      })
    } finally {
      setSendingSlack(false)
    }
  }

  const health = report?.metrics?.plant_health_index ?? 77.3
  const healthColor =
    health >= 75 ? 'text-emerald-600' : health >= 50 ? 'text-amber-600' : 'text-rose-600'
  const healthBar =
    health >= 75 ? 'bg-emerald-500' : health >= 50 ? 'bg-amber-500' : 'bg-rose-500'

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-indigo-200/80 shadow-sm space-y-6">
      {/* Cabecera del Sistema Inteligente */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-700 to-violet-600 text-white flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-500/20">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
                Sistema Inteligente • Motor AI-DSS
              </span>
              <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                Lógica Difusa + Forward Chaining MRP
              </span>
              {report?.is_simulation && (
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-300 animate-pulse">
                  Modo Simulación What-If Activo
                </span>
              )}
            </div>
            <h3 className="text-xl font-black text-slate-900 mt-1">
              Sistema de Alertas Inteligentes y Predicción de Planta
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Analiza demanda comprometida en Taller MRP vs. inventario real, predice días hasta agotamiento y sugiere reposiciones cuantificadas.
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={fetchIntelligentReport}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-600 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Analizando...' : 'Recalcular IA'}</span>
          </button>

          <button
            onClick={handleNotifySlack}
            disabled={sendingSlack}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold shadow-md transition-all active:scale-95 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sendingSlack ? 'Enviando...' : 'Alertar a Slack'}</span>
          </button>
        </div>
      </div>

      {/* Aviso de resultado */}
      {slackNotice && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            slackNotice.ok
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-amber-50 text-amber-900 border border-amber-300'
          }`}
        >
          <span>{slackNotice.text}</span>
          {slackNotice.needsConfig && (
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('slack-config-section')
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }}
              className="px-3 py-1.5 rounded-xl bg-[#4A154B] hover:bg-[#3B113C] text-white text-[11px] font-bold whitespace-nowrap"
            >
              Configurar Webhook de Slack ↓
            </button>
          )}
        </div>
      )}

      {/* Resumen de Salud de Planta + Simulador What-If */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Salud Operativa Difusa */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
              <Activity className="w-4 h-4 text-indigo-600" />
              <span>Índice de Salud Operativa</span>
            </span>
            <span className={`text-2xl font-black ${healthColor}`}>{health}%</span>
          </div>

          <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${healthBar}`}
              style={{ width: `${health}%` }}
            ></div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
              <span className="text-lg font-black text-rose-700 block">
                {report?.metrics?.critical_count ?? 0}
              </span>
              <span className="text-[10px] font-bold uppercase text-rose-600">Críticas</span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
              <span className="text-lg font-black text-amber-700 block">
                {report?.metrics?.preventive_count ?? 0}
              </span>
              <span className="text-[10px] font-bold uppercase text-amber-600">Preventivas</span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
              <span className="text-lg font-black text-indigo-700 block">
                {report?.metrics?.opportunity_count ?? 0}
              </span>
              <span className="text-[10px] font-bold uppercase text-indigo-600">Estratégicas</span>
            </div>
          </div>
        </div>

        {/* Simulador What-If */}
        <form
          onSubmit={handleSimulate}
          className="lg:col-span-7 p-5 rounded-2xl bg-gradient-to-br from-indigo-50/70 to-violet-50/70 border border-indigo-200 space-y-3"
        >
          <div className="flex justify-between items-center">
            <div>
              <span className="text-xs font-black text-indigo-950 flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Simulador Predictivo "What-If" (Pre-evaluación de Contratos)</span>
              </span>
              <p className="text-[11px] text-indigo-900/70 mt-0.5">
                Evalúa si el almacén soporta un nuevo pedido antes de firmarlo en ventas.
              </p>
            </div>
            {report?.is_simulation && (
              <button
                type="button"
                onClick={fetchIntelligentReport}
                className="flex items-center space-x-1 text-[11px] font-bold text-indigo-700 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 hover:bg-indigo-50"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar Real</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
            <div className="sm:col-span-6">
              <label className="text-[10px] font-bold uppercase text-indigo-900 block mb-1">
                Prenda a Producir (Regla BOM)
              </label>
              <select
                value={simProduct}
                onChange={(e) => setSimProduct(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-indigo-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Uniforme Escolar Completo">Uniforme Escolar Completo (Drill)</option>
                <option value="Camisa Escolar Blanca Oxford">Camisa Escolar Blanca (Popelina)</option>
                <option value="Overol Industrial Ignífugo">Overol Industrial Ignífugo</option>
                <option value="Canguro Deportivo Urbano">Canguro Deportivo Urbano</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="text-[10px] font-bold uppercase text-indigo-900 block mb-1">
                Cantidad (Unidades)
              </label>
              <input
                type="number"
                min="10"
                max="5000"
                value={simQty}
                onChange={(e) => setSimQty(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-indigo-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-3 flex items-end">
              <button
                type="submit"
                disabled={simulating}
                className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center justify-center space-x-1.5 transition-all active:scale-95 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{simulating ? 'Calculando...' : 'Simular'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Tarjetas de Alertas Inferidas con Traza Explicable (XAI) */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Inferencias Activas y Recomendaciones Prescriptivas ({report?.alerts?.length || 0})
          </span>
          <span className="text-[11px] text-slate-500 font-medium">
            Ordenadas por Índice de Criticidad Difuso
          </span>
        </div>

        {!report?.alerts || report.alerts.length === 0 ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center space-x-3 text-emerald-800 text-xs font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Planta en estado óptimo: el motor de inferencia no detecta riesgos ni cuellos de botella.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.alerts.map((al) => {
              const isCrit = al.severity === 'CRITICA'
              const isPrev = al.severity === 'PREVENTIVA'
              const cardTheme = isCrit
                ? 'bg-rose-50/70 border-rose-200'
                : isPrev
                ? 'bg-amber-50/70 border-amber-200'
                : 'bg-indigo-50/60 border-indigo-200'
              const badgeTheme = isCrit
                ? 'bg-rose-600 text-white'
                : isPrev
                ? 'bg-amber-500 text-slate-950'
                : 'bg-indigo-600 text-white'

              return (
                <div key={al.id} className={`p-5 rounded-2xl border ${cardTheme} flex flex-col justify-between space-y-3`}>
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center space-x-2">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${badgeTheme}`}>
                          {al.severity}
                        </span>
                        <span className="text-[11px] font-black text-slate-700">
                          Riesgo: {al.score}%
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">{al.id}</span>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 leading-snug">{al.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{al.summary}</p>

                    {/* Traza de Reglas de Inferencia (Explicabilidad) */}
                    <div className="p-2.5 rounded-xl bg-white/80 border border-slate-200/70 space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center space-x-1">
                        <Zap className="w-3 h-3 text-indigo-600" />
                        <span>Traza de Inferencia (Reglas Activadas):</span>
                      </span>
                      {al.inference_trace.map((rule, idx) => (
                        <p key={idx} className="text-[11px] text-slate-700 font-mono leading-tight">
                          • {rule}
                        </p>
                      ))}
                    </div>

                    <div className="text-xs font-semibold text-slate-800 bg-white/70 p-2.5 rounded-xl border border-slate-200/60">
                      <strong className="text-indigo-700">Acción Sugerida:</strong> {al.recommendation}
                    </div>
                  </div>

                  <div className="pt-1 flex justify-end">
                    <button
                      onClick={() => handleQuickRestock(al)}
                      disabled={actionBusyId === al.id}
                      className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold transition-all active:scale-95 disabled:opacity-50"
                    >
                      {al.insumo_id ? <PackagePlus className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
                      <span>{actionBusyId === al.id ? 'Aplicando...' : al.action_label}</span>
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Matriz Predictiva de Insumos */}
      <div className="pt-2">
        <div className="flex justify-between items-center mb-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Pronóstico de Cobertura por Materia Prima (Días de Autonomía)
          </span>
          <span className="text-[11px] text-slate-400">Stock Actual vs. Demanda Comprometida MRP</span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-black">
              <tr>
                <th className="py-2.5 px-4">Insumo / Tela</th>
                <th className="py-2.5 px-3 text-right">Stock</th>
                <th className="py-2.5 px-3 text-right">Comprometido MRP</th>
                <th className="py-2.5 px-3 text-right">Saldo Proyectado</th>
                <th className="py-2.5 px-3 text-right">Cobertura</th>
                <th className="py-2.5 px-4">Índice de Riesgo IA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {(report?.insumo_diagnostics || []).map((d) => {
                const barCls =
                  d.risk_score >= 70
                    ? 'bg-rose-500'
                    : d.risk_score >= 40
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                return (
                  <tr key={d.insumo_id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-4 font-bold text-slate-800">{d.name}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-700">
                      {d.stock} {d.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-indigo-700">
                      {d.committed_demand} {d.unit}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-black ${
                        d.projected_remaining < 0 ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {d.projected_remaining} {d.unit}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-700">
                      {d.days_of_supply} días
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-24 bg-slate-200 h-2 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${barCls}`} style={{ width: `${d.risk_score}%` }}></div>
                        </div>
                        <span className="font-black text-[11px] text-slate-700">{d.risk_score}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
