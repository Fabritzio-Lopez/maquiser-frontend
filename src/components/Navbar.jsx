import React, { useState } from 'react'
import {
  Scissors, Box, Layers, ShieldCheck, Database, MessageSquare, Bell, BrainCircuit,
  TrendingUp, Factory, Package, Users, BarChart3, Menu, X, LogOut, User
} from 'lucide-react'

export default function Navbar({
  activeTab,
  setActiveTab,
  backendStatus,
  backendChecking = false,
  intelligentAlerts = [],
  cartCount,
  onOpenCart,
  currentUser,
  onLogout
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [alertsDropdownOpen, setAlertsDropdownOpen] = useState(false)

  const allNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'sales', label: 'Ventas', icon: TrendingUp },
    { id: 'production', label: 'Taller MRP', icon: Factory },
    { id: 'catalog', label: 'Catálogo', icon: Layers },
    { id: 'customizer', label: 'Visor 3D', icon: Box, badge: 'GLB' },
    { id: 'inventory', label: 'Inventario', icon: Package },
    { id: 'partners', label: 'Clientes y Prov.', icon: Users },
  ]

  // Filtrar los módulos según los permisos del usuario activo (RBAC)
  const navItems = allNavItems.filter((item) => {
    if (!currentUser || !currentUser.allowed_tabs) return true
    return currentUser.allowed_tabs.includes(item.id)
  })

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo y Nombre de la Empresa */}
          <div
            className="flex items-center space-x-3 cursor-pointer select-none"
            onClick={() => {
              const firstTab = currentUser?.allowed_tabs?.[0] || 'dashboard'
              setActiveTab(firstTab)
            }}
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-900 to-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Scissors className="w-5 h-5 transform -rotate-45" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-black text-xl tracking-tight text-slate-900">MAQUISER</span>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800">ERP</span>
              </div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Cloud ERP Textil</p>
            </div>
          </div>

          {/* Navegación Dinámica Filtrada por Rol */}
          <nav className="hidden xl:flex items-center space-x-1 bg-slate-100 p-1 rounded-2xl">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-white text-blue-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="text-[9px] bg-blue-100 text-blue-700 px-1 py-0.2 rounded font-black">
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Barra de Herramientas Derecha: Supabase, Cotizador y Usuario */}
          <div className="flex items-center space-x-3">
            {/* Estado de Base de Datos */}
            <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-slate-500 font-medium">Supabase:</span>
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  backendStatus
                    ? 'bg-emerald-500 animate-pulse'
                    : backendChecking
                    ? 'bg-blue-500 animate-ping'
                    : 'bg-amber-400'
                }`}
              ></span>
              <span className="font-bold text-slate-800">
                {backendStatus ? 'Conectado' : backendChecking ? 'Conectando...' : 'Local'}
              </span>
            </div>

            {/* Estado de Integración Slack y Campana IA (solo personal interno) */}
            {currentUser?.role !== 'cliente' && (
              <>
                <div
                  onClick={() => setActiveTab('dashboard')}
                  className="hidden xl:flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200 text-xs cursor-pointer transition-all"
                  title="Click para ver configuración y pruebas de Slack en el Dashboard"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-purple-700" />
                  <span className="text-purple-700 font-bold">Slack:</span>
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="font-extrabold text-slate-800">Paso 3.2</span>
                </div>

                {/* Campana de Alertas Inteligentes (AI-DSS) */}
                <div className="relative">
                  <button
                    onClick={() => {
                      setAlertsDropdownOpen(!alertsDropdownOpen)
                      setUserDropdownOpen(false)
                    }}
                    className="relative p-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 transition-all"
                    title="Sistema de Alertas Inteligentes (Motor AI-DSS)"
                  >
                    <Bell className="w-4 h-4" />
                    {intelligentAlerts.length > 0 && (
                      <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow">
                        {intelligentAlerts.length}
                      </span>
                    )}
                  </button>

                  {alertsDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-indigo-200 p-3 z-50 animate-fadeIn space-y-2.5">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <div className="flex items-center space-x-1.5">
                          <BrainCircuit className="w-4 h-4 text-indigo-600" />
                          <span className="text-xs font-black text-slate-900">Alertas Inteligentes (AI-DSS)</span>
                        </div>
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                          {intelligentAlerts.length} activas
                        </span>
                      </div>

                      {intelligentAlerts.length === 0 ? (
                        <p className="text-xs text-slate-500 py-3 text-center">
                          Planta estable. Sin alertas críticas detectadas.
                        </p>
                      ) : (
                        <div className="max-h-64 overflow-y-auto space-y-2">
                          {intelligentAlerts.slice(0, 4).map((al) => (
                            <div key={al.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                              <div className="flex justify-between items-center">
                                <span
                                  className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase ${
                                    al.severity === 'CRITICA'
                                      ? 'bg-rose-600 text-white'
                                      : al.severity === 'PREVENTIVA'
                                      ? 'bg-amber-500 text-slate-950'
                                      : 'bg-indigo-600 text-white'
                                  }`}
                                >
                                  {al.severity}
                                </span>
                                <span className="text-[10px] font-bold text-slate-500">Riesgo: {al.score}%</span>
                              </div>
                              <p className="font-bold text-slate-900 leading-tight">{al.title}</p>
                              <p className="text-[11px] text-slate-600 leading-snug">{al.recommendation}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {currentUser?.allowed_tabs?.includes('dashboard') && (
                        <button
                          onClick={() => {
                            setAlertsDropdownOpen(false)
                            setActiveTab('dashboard')
                          }}
                          className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all"
                        >
                          Abrir Panel Inteligente en Dashboard
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Carrito de Cotización */}
            <button
              onClick={onOpenCart}
              className="relative flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold shadow-md transition-all active:scale-95"
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Cotizador</span>
              {cartCount > 0 && (
                <span className="bg-amber-500 text-slate-950 text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Perfil del Usuario Activo & Logout */}
            {currentUser && (
              <div className="relative">
                <div
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center space-x-2 p-1.5 pr-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer shadow-sm transition-all"
                >
                  <div className={`w-8 h-8 rounded-xl ${currentUser.avatar_color || 'bg-blue-600 text-white'} font-black text-xs flex items-center justify-center flex-shrink-0 shadow-sm`}>
                    {currentUser.avatar_initials || currentUser.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="hidden md:block text-left">
                    <span className="text-xs font-black text-slate-900 block leading-tight truncate max-w-[110px]">
                      {currentUser.name.split(' ')[0]}
                    </span>
                    <span className="text-[9px] font-bold text-blue-600 uppercase tracking-tight block">
                      {currentUser.role_name || 'Usuario'}
                    </span>
                  </div>
                </div>

                {/* Dropdown del Usuario */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-50 animate-fadeIn">
                    <div className="pb-3 border-b border-slate-100">
                      <span className="text-xs font-black text-slate-900 block">{currentUser.name}</span>
                      <span className="text-[11px] text-slate-400 block">{currentUser.email}</span>
                      <span className="inline-block mt-1 text-[9px] font-black uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                        {currentUser.role_name}
                      </span>
                    </div>

                    <div className="py-2 text-[11px] text-slate-500 space-y-1">
                      <div className="flex justify-between">
                        <span>Permisos activos:</span>
                        <strong className="text-slate-800">{currentUser.allowed_tabs?.length || 0} módulos</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Edición Producción:</span>
                        <strong className={currentUser.can_edit_production ? 'text-emerald-600' : 'text-slate-400'}>
                          {currentUser.can_edit_production ? 'Habilitada' : 'Solo lectura'}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Edición Inventario:</span>
                        <strong className={currentUser.can_edit_inventory ? 'text-emerald-600' : 'text-slate-400'}>
                          {currentUser.can_edit_inventory ? 'Habilitada' : 'Solo lectura'}
                        </strong>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setUserDropdownOpen(false)
                        onLogout()
                      }}
                      className="w-full mt-2 flex items-center justify-center space-x-2 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-all"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Cerrar Sesión</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Botón de Menú Móvil */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menú Móvil Desplegable */}
        {mobileMenuOpen && (
          <div className="xl:hidden py-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id)
                    setMobileMenuOpen(false)
                  }}
                  className={`flex items-center space-x-2 p-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </header>
  )
}
