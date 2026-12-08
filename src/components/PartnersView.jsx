import React, { useEffect, useState } from 'react'
import {
  Users, Plus, Search, Building2, GraduationCap, Phone, Mail,
  MapPin, UserCheck, Truck, Package, CheckCircle2, X
} from 'lucide-react'

export default function PartnersView({ apiUrl, backendStatus }) {
  const [partners, setPartners] = useState([])
  const [clientLogs, setClientLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('todos')
  const [showModal, setShowModal] = useState(false)
  const [saveNotice, setSaveNotice] = useState('')
  const [newPartner, setNewPartner] = useState({
    name: '',
    tipo_cliente: 'colegio',
    ciudad: 'La Paz',
    street: '',
    phone: '',
    email: '',
    nit_ci: '',
    productos_ofertados: ''
  })

  const fetchPartners = () => {
    setLoading(true)
    fetch(`${apiUrl}/api/v1/partners`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setPartners(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))

    fetch(`${apiUrl}/api/v1/auth/client-logs`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setClientLogs(data)
      })
      .catch(() => {})
  }

  useEffect(() => {
    fetchPartners()
  }, [apiUrl, backendStatus])

  const openModalWithType = (type) => {
    setNewPartner({
      name: '',
      tipo_cliente: type,
      ciudad: 'La Paz',
      street: '',
      phone: '',
      email: '',
      nit_ci: '',
      productos_ofertados: ''
    })
    setShowModal(true)
  }

  const handleCreatePartner = async (e) => {
    e.preventDefault()
    try {
      const endpoint = newPartner.tipo_cliente === 'proveedor' ? '/api/v1/suppliers' : '/api/v1/partners'
      const res = await fetch(`${apiUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPartner)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Error al registrar en Supabase')
      setPartners([data, ...partners])
      setShowModal(false)
      const label = newPartner.tipo_cliente === 'proveedor' ? 'Proveedor' : 'Institución'
      setSaveNotice(`¡${label} "${data.name}" guardado permanentemente en Supabase PostgreSQL!`)
      setTimeout(() => setSaveNotice(''), 5000)
      setNewPartner({
        name: '',
        tipo_cliente: 'colegio',
        ciudad: 'La Paz',
        street: '',
        phone: '',
        email: '',
        nit_ci: '',
        productos_ofertados: ''
      })
    } catch (err) {
      alert('No se pudo guardar en Supabase: ' + err.message)
    }
  }

  const filtered = partners.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (p.ciudad && p.ciudad.toLowerCase().includes(searchTerm.toLowerCase())) ||
                          (p.productos_ofertados && p.productos_ofertados.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesType = filterType === 'todos' || p.tipo_cliente === filterType
    return matchesSearch && matchesType
  })

  return (
    <div className="space-y-6 animate-fadeIn">
      {saveNotice && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{saveNotice}</span>
          </div>
          <button onClick={() => setSaveNotice('')} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Cabecera */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
            Módulo CRM & Compras • Directorio Completo
          </span>
          <h2 className="text-2xl font-black text-slate-900 mt-2">Colegios, Empresas y Proveedores Textiles</h2>
          <p className="text-xs text-slate-500 mt-1">
            Gestión de instituciones clientes, convenios corporativos y proveedores de telas e insumos en Supabase.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => openModalWithType('proveedor')}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-md transition-all active:scale-95"
          >
            <Truck className="w-4 h-4" />
            <span>Registrar Proveedor</span>
          </button>
          <button
            onClick={() => openModalWithType('colegio')}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Institución</span>
          </button>
        </div>
      </div>

      {/* Buscador y Filtro */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nombre, ciudad o tela..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-1 overflow-x-auto w-full sm:w-auto bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'colegio', label: 'Colegios / Escuelas' },
            { id: 'empresa_industrial', label: 'Empresas / Mineras' },
            { id: 'proveedor', label: 'Proveedores Textiles' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                filterType === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grilla de Instituciones y Proveedores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((partner) => {
          const isSupplier = partner.tipo_cliente === 'proveedor'
          const isSchool = partner.tipo_cliente === 'colegio'
          return (
            <div
              key={partner.id}
              className={`bg-white p-6 rounded-3xl border shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 ${
                isSupplier ? 'border-amber-200' : 'border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                    isSupplier
                      ? 'bg-amber-100 text-amber-700'
                      : isSchool
                      ? 'bg-blue-50 text-blue-600'
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {isSupplier ? <Truck className="w-5 h-5" /> : isSchool ? <GraduationCap className="w-5 h-5" /> : <Building2 className="w-5 h-5" />}
                  </div>

                  <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {partner.ciudad || 'Bolivia'}
                  </span>
                </div>

                <div>
                  <h4 className="font-extrabold text-base text-slate-900">{partner.name}</h4>
                  <span className={`text-[11px] font-bold ${isSupplier ? 'text-amber-700' : 'text-blue-600'}`}>
                    {isSupplier ? 'Proveedor Textil / Insumos' : isSchool ? 'Unidad Educativa / Colegio' : 'Empresa Industrial'}
                  </span>
                </div>

                {partner.productos_ofertados && (
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-950 font-semibold flex items-start space-x-1.5">
                    <Package className="w-3.5 h-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                    <span>Suministra: {partner.productos_ofertados}</span>
                  </div>
                )}

                <div className="space-y-1.5 pt-1 text-xs text-slate-500">
                  {partner.phone && (
                    <p className="flex items-center space-x-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{partner.phone}</span>
                    </p>
                  )}
                  {partner.email && (
                    <p className="flex items-center space-x-2">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{partner.email}</span>
                    </p>
                  )}
                  {partner.street && (
                    <p className="flex items-center space-x-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{partner.street}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                <span className="text-[10px] font-bold text-slate-400">NIT: {partner.nit_ci || 'S/N'}</span>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  isSupplier ? 'text-amber-800 bg-amber-100' : 'text-emerald-600 bg-emerald-50'
                }`}>
                  {isSupplier ? 'Proveedor Activo' : 'Cliente Activo'}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Bitácora de Ingresos de Clientes (Showroom 3D & Catálogo) */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2.5 py-0.5 rounded-full border border-cyan-200">
              Auditoría de Visitantes • Portal Clientes
            </span>
            <h3 className="text-lg font-black text-slate-900 mt-1">
              Registro de Ingresos de Clientes al Sistema
            </h3>
            <p className="text-xs text-slate-500">
              Visitantes externos (independientes o de empresas/colegios) registrados en Supabase PostgreSQL al ingresar al Catálogo y Visor 3D.
            </p>
          </div>
          <span className="text-xs font-bold text-cyan-800 bg-cyan-50 px-3 py-1.5 rounded-xl border border-cyan-200">
            {clientLogs.length} ingresos registrados
          </span>
        </div>

        {clientLogs.length === 0 ? (
          <p className="text-xs text-slate-400 italic py-4 text-center bg-slate-50 rounded-2xl border border-slate-100">
            Aún no hay ingresos registrados desde el Portal Clientes.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-black">
                <tr>
                  <th className="py-2.5 px-4">Cliente</th>
                  <th className="py-2.5 px-4">Institución / Tipo</th>
                  <th className="py-2.5 px-4">Contacto</th>
                  <th className="py-2.5 px-4 text-right">Fecha y Hora</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {clientLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-4 font-bold text-slate-900 flex items-center space-x-2">
                      <UserCheck className="w-3.5 h-3.5 text-cyan-600" />
                      <span>{log.client_name}</span>
                    </td>
                    <td className="py-2.5 px-4">
                      {log.institution_name ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-bold text-[11px] border border-blue-200">
                          {log.institution_name}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-[11px]">
                          Cliente Independiente
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-500">
                      {[log.phone, log.email].filter(Boolean).join(' • ') || '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-500 font-mono text-[11px]">
                      {log.accessed_at ? new Date(log.accessed_at).toLocaleString('es-BO') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Nueva Institución / Proveedor */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 my-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  {newPartner.tipo_cliente === 'proveedor'
                    ? 'Registrar Nuevo Proveedor Textil'
                    : 'Registrar Nueva Institución'}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {newPartner.tipo_cliente === 'proveedor'
                    ? 'Registra proveedores de telas, hilos, botones o avíos en Supabase.'
                    : 'Agrega un colegio o empresa a la base de datos de Supabase.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePartner} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {newPartner.tipo_cliente === 'proveedor' ? 'Razón Social / Nombre del Proveedor' : 'Nombre de la Institución'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={newPartner.tipo_cliente === 'proveedor' ? 'Ej. Textilera Los Andes S.R.L.' : 'Ej. Colegio La Salle'}
                  value={newPartner.name}
                  onChange={(e) => setNewPartner({ ...newPartner, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Tipo de Registro</label>
                  <select
                    value={newPartner.tipo_cliente}
                    onChange={(e) => setNewPartner({ ...newPartner, tipo_cliente: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
                  >
                    <option value="colegio">Colegio / Escuela</option>
                    <option value="empresa_industrial">Empresa Industrial</option>
                    <option value="particular">Particular</option>
                    <option value="proveedor">Proveedor Textil (Telas / Avíos)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Ciudad</label>
                  <input
                    type="text"
                    required
                    placeholder="Cochabamba"
                    value={newPartner.ciudad}
                    onChange={(e) => setNewPartner({ ...newPartner, ciudad: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {newPartner.tipo_cliente === 'proveedor' && (
                <div>
                  <label className="text-xs font-bold text-amber-800 block mb-1">
                    Insumos o Telas que Suministra
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Tela Polar Antipeeling, Hilo Cono Industrial, Cierres"
                    value={newPartner.productos_ofertados}
                    onChange={(e) => setNewPartner({ ...newPartner, productos_ofertados: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50/40 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">NIT / CI</label>
                  <input
                    type="text"
                    placeholder="Ej. 1020304015"
                    value={newPartner.nit_ci}
                    onChange={(e) => setNewPartner({ ...newPartner, nit_ci: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Dirección / Almacén</label>
                  <input
                    type="text"
                    placeholder="Ej. Av. América #450"
                    value={newPartner.street}
                    onChange={(e) => setNewPartner({ ...newPartner, street: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Teléfono</label>
                  <input
                    type="tel"
                    placeholder="+591 4 4..."
                    value={newPartner.phone}
                    onChange={(e) => setNewPartner({ ...newPartner, phone: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Correo Electrónico</label>
                  <input
                    type="email"
                    placeholder={newPartner.tipo_cliente === 'proveedor' ? 'ventas@proveedor.bo' : 'contacto@colegio.bo'}
                    value={newPartner.email}
                    onChange={(e) => setNewPartner({ ...newPartner, email: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2.5 rounded-xl text-white text-xs font-bold shadow-md ${
                    newPartner.tipo_cliente === 'proveedor'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {newPartner.tipo_cliente === 'proveedor' ? 'Guardar Proveedor' : 'Guardar Institución'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
