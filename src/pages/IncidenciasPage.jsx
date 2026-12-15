import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  AlertTriangle,
  FileDown,
  RefreshCw,
  Search,
  Clock,
  Calendar,
  Ban,
  ShieldAlert,
  Send,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  getLimaDateString,
  getLimaMonthString,
  formatFechaDisplay,
  formatHoraDisplay,
  TIPOS_INCIDENCIA,
} from '../utils/format';
import { generarReporteIncidenciasPDF } from '../utils/pdfGenerator';

const TIPO_BADGE_STYLE = {
  'Plato devuelto por cliente': 'bg-red-50 text-[#DC2626] border-red-200',
  'Error de digitación': 'bg-amber-50 text-[#B45309] border-amber-200',
  'Demora en cocina': 'bg-orange-50 text-orange-800 border-orange-200',
  'Cambio de mesa': 'bg-stone-100 text-stone-700 border-stone-300',
  'Cortesía autorizada': 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

export default function IncidenciasPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [incidencias, setIncidencias] = useState([]);
  const [pedidosActivos, setPedidosActivos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Formulario manual
  const [selectedPedidoId, setSelectedPedidoId] = useState('');
  const [tipoIncidencia, setTipoIncidencia] = useState(TIPOS_INCIDENCIA[0]);
  const [motivoDetalle, setMotivoDetalle] = useState('');

  // Filtros de tabla
  const [busqueda, setBusqueda] = useState('');
  const [tipoFiltro, setTipoFiltro] = useState('Todos');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [incRes, pedRes] = await Promise.all([api.getIncidencias(), api.getPedidos()]);
      setIncidencias(incRes.data || []);
      const activos = (pedRes.data || []).filter(
        (p) => p.estado_pedido === 'En Cocina' || p.estado_pedido === 'Pagado'
      );
      setPedidosActivos(activos);
    } catch (err) {
      addToast(err.message || 'Error al cargar incidencias y pedidos.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedPedido = useMemo(
    () => pedidosActivos.find((p) => String(p.id_pedido) === String(selectedPedidoId)) || null,
    [pedidosActivos, selectedPedidoId]
  );

  // KPIs superiores
  const kpis = useMemo(() => {
    const hoy = getLimaDateString();
    const mes = getLimaMonthString();

    const deHoy = incidencias.filter((i) => i.fecha === hoy);
    const delMes = incidencias.filter((i) => String(i.fecha || '').startsWith(mes));

    return {
      hoyCount: deHoy.length,
      montoHoy: deHoy.reduce((acc, i) => acc + Number(i.monto_afectado || 0), 0),
      mesCount: delMes.length,
      montoMes: delMes.reduce((acc, i) => acc + Number(i.monto_afectado || 0), 0),
    };
  }, [incidencias]);

  // Tabla filtrada
  const incidenciasFiltradas = useMemo(() => {
    return incidencias.filter((inc) => {
      const matchTipo = tipoFiltro === 'Todos' || inc.tipo_incidencia === tipoFiltro;
      const q = busqueda.trim().toLowerCase();
      const matchSearch =
        !q ||
        String(inc.id_incidencia).includes(q) ||
        String(inc.mesa || '').toLowerCase().includes(q) ||
        String(inc.nombre_plato || '').toLowerCase().includes(q) ||
        String(inc.motivo_detalle || '').toLowerCase().includes(q) ||
        String(inc.reportado_por || '').toLowerCase().includes(q);
      return matchTipo && matchSearch;
    });
  }, [incidencias, tipoFiltro, busqueda]);

  const totalMontoListado = useMemo(
    () => incidenciasFiltradas.reduce((acc, i) => acc + Number(i.monto_afectado || 0), 0),
    [incidenciasFiltradas]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedPedido) {
      addToast('Selecciona un pedido activo (En Cocina o Pagado) para anular.', 'error');
      return;
    }
    if (!motivoDetalle.trim()) {
      addToast('Ingresa el motivo detallado de la incidencia.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.createIncidencia({
        id_pedido: selectedPedido.id_pedido,
        id_usuario: user.id_usuario,
        tipo_incidencia: tipoIncidencia,
        motivo_detalle: motivoDetalle.trim(),
        monto_afectado: Number(selectedPedido.subtotal),
      });

      addToast(
        `Incidencia registrada. El pedido #${selectedPedido.id_pedido} (${selectedPedido.mesa}) fue marcado como Anulado.`,
        'success'
      );
      setSelectedPedidoId('');
      setMotivoDetalle('');
      setTipoIncidencia(TIPOS_INCIDENCIA[0]);
      await loadData();
    } catch (err) {
      addToast(err.message || 'No se pudo registrar la incidencia.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportPDF = () => {
    generarReporteIncidenciasPDF({
      incidencias: incidenciasFiltradas,
      generadoPor: `${user?.nombre_completo || 'Usuario'} (${user?.rol || ''})`,
      kpis,
    });
    addToast('Reporte de Incidencias PDF generado y descargado.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] tracking-tight flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-[#DC2626]" />
            Incidencias y Anulaciones
          </h2>
          <p className="text-sm text-stone-500">
            Registra devoluciones, errores de digitación o cortesías y audita el impacto en caja.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E4] text-xs font-bold text-stone-700 shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            Exportar Reporte Incidencias PDF
          </button>
        </div>
      </div>

      {/* 3 Tarjetas KPI Superiores */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#E7E5E4] border-l-4 border-l-[#D97706] shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Incidencias Hoy
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#1C1917] tabular-nums">
            {kpis.hoyCount}
          </div>
          <div className="mt-1.5 text-xs text-stone-500">
            Fecha actual: {formatFechaDisplay(getLimaDateString())}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-red-200 border-l-4 border-l-[#DC2626] shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-red-700">
              Monto Anulado Hoy (S/)
            </span>
            <div className="w-9 h-9 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center">
              <Ban className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#DC2626] tabular-nums">
            {formatCurrency(kpis.montoHoy)}
          </div>
          <div className="mt-1.5 text-xs text-stone-500">
            Excluido automáticamente del cierre de caja
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E4] border-l-4 border-l-[#1C1917] shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Incidencias del Mes
            </span>
            <div className="w-9 h-9 rounded-xl bg-stone-100 text-[#1C1917] flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#1C1917] tabular-nums">
            {kpis.mesCount}
          </div>
          <div className="mt-1.5 text-xs text-stone-500 tabular-nums">
            Monto mensual anulado:{' '}
            <span className="font-bold text-[#DC2626]">{formatCurrency(kpis.montoMes)}</span>
          </div>
        </div>
      </div>

      {/* Formulario Superior para Registrar Incidencia Manual */}
      <section className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden">
        <div className="bg-[#1C1917] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#DC2626]" />
            <div>
              <h3 className="text-sm font-bold">Registrar Incidencia / Anular Pedido</h3>
              <p className="text-[11px] text-stone-400">
                El pedido seleccionado cambiará automáticamente a estado &ldquo;Anulado&rdquo; en
                una transacción segura.
              </p>
            </div>
          </div>
          {selectedPedido && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-bold tabular-nums">
              Monto afectado: {formatCurrency(selectedPedido.subtotal)}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Selector de Pedido Activo */}
            <div className="lg:col-span-5">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Pedido Activo (En Cocina o Pagado)
              </label>
              <select
                value={selectedPedidoId}
                onChange={(e) => setSelectedPedidoId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
              >
                <option value="">-- Selecciona un pedido activo --</option>
                {pedidosActivos.map((p) => (
                  <option key={p.id_pedido} value={p.id_pedido}>
                    #{p.id_pedido} · {p.mesa} · {p.nombre_plato} (x{p.cantidad}) —{' '}
                    {formatCurrency(p.subtotal)} [{p.estado_pedido}]
                  </option>
                ))}
              </select>
              {pedidosActivos.length === 0 && !loading && (
                <p className="text-xs text-stone-400 mt-1">
                  No hay pedidos activos disponibles para anular en este momento.
                </p>
              )}
            </div>

            {/* Tipo de Incidencia */}
            <div className="lg:col-span-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Tipo de Incidencia
              </label>
              <select
                value={tipoIncidencia}
                onChange={(e) => setTipoIncidencia(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
              >
                {TIPOS_INCIDENCIA.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </div>

            {/* Monto Afectado (Solo lectura desde el pedido) */}
            <div className="lg:col-span-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Monto Afectado (S/)
              </label>
              <div className="w-full px-3.5 py-2.5 rounded-xl border border-red-200 bg-red-50/70 text-[#DC2626] text-sm font-extrabold tabular-nums">
                {selectedPedido ? formatCurrency(selectedPedido.subtotal) : 'S/ 0.00'}
              </div>
            </div>
          </div>

          {/* Motivo Detallado + Botón Submit */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-9">
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Motivo Detallado
              </label>
              <input
                type="text"
                maxLength={255}
                value={motivoDetalle}
                onChange={(e) => setMotivoDetalle(e.target.value)}
                placeholder="Describe brevemente qué ocurrió (ej. Cliente solicitó término medio y salió bien cocido)..."
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#DC2626] outline-none text-sm"
              />
            </div>

            <div className="lg:col-span-3">
              <button
                type="submit"
                disabled={submitting || !selectedPedido}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#DC2626] hover:bg-red-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Registrando...' : 'Registrar Anulación'}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Tabla Histórica de Incidencias */}
      <section className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E7E5E4] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#1C1917]">
              Historial de Incidencias ({incidenciasFiltradas.length})
            </h3>
            <p className="text-xs text-stone-500">
              Total anulado en la vista actual:{' '}
              <span className="font-extrabold text-[#DC2626] tabular-nums">
                {formatCurrency(totalMontoListado)}
              </span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={tipoFiltro}
              onChange={(e) => setTipoFiltro(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E7E5E4] bg-stone-50 text-xs font-bold text-stone-700 outline-none focus:border-[#D97706]"
            >
              <option value="Todos">Todos los tipos</option>
              {TIPOS_INCIDENCIA.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar mesa, plato, motivo..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-xs font-medium"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 border-b border-[#E7E5E4] text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3 font-bold">ID</th>
                <th className="px-4 py-3 font-bold">Fecha / Hora</th>
                <th className="px-4 py-3 font-bold">Mesa</th>
                <th className="px-4 py-3 font-bold">Plato</th>
                <th className="px-4 py-3 font-bold">Tipo</th>
                <th className="px-4 py-3 font-bold">Motivo</th>
                <th className="px-4 py-3 font-bold text-right">Monto Anulado (S/)</th>
                <th className="px-4 py-3 font-bold">Responsable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-stone-400">
                    Cargando historial de incidencias...
                  </td>
                </tr>
              ) : incidenciasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-stone-400">
                    No se registran incidencias ni anulaciones con los filtros actuales.
                  </td>
                </tr>
              ) : (
                incidenciasFiltradas.map((inc) => {
                  const badgeStyle =
                    TIPO_BADGE_STYLE[inc.tipo_incidencia] ||
                    'bg-red-50 text-[#DC2626] border-red-200';
                  return (
                    <tr key={inc.id_incidencia} className="hover:bg-stone-50/70 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-stone-500 whitespace-nowrap">
                        #{inc.id_incidencia}
                        <div className="text-[10px] text-stone-400">Ped #{inc.id_pedido}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-stone-600 tabular-nums whitespace-nowrap">
                        <div>{formatFechaDisplay(inc.fecha)}</div>
                        <div className="inline-flex items-center gap-1 text-stone-400">
                          <Clock className="w-3 h-3" />
                          {formatHoraDisplay(inc.hora)}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#1C1917] whitespace-nowrap">
                        {inc.mesa}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-stone-800">{inc.nombre_plato}</div>
                        <div className="text-[11px] text-stone-400">Cant: {inc.cantidad}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-bold ${badgeStyle}`}
                        >
                          {inc.tipo_incidencia}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-600 max-w-xs">
                        {inc.motivo_detalle}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-[#DC2626] tabular-nums whitespace-nowrap">
                        {formatCurrency(inc.monto_afectado)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-stone-700 whitespace-nowrap">
                        {inc.reportado_por}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {incidenciasFiltradas.length > 0 && (
              <tfoot className="bg-red-50/80 border-t border-red-200">
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-red-900"
                  >
                    Total Anulado ({incidenciasFiltradas.length} incidencia(s))
                  </td>
                  <td className="px-4 py-3 text-right text-sm font-extrabold text-[#DC2626] tabular-nums whitespace-nowrap">
                    {formatCurrency(totalMontoListado)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </div>
  );
}
