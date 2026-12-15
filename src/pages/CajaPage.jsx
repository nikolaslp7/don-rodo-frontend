import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  FileDown,
  Calendar,
  CalendarRange,
  Users,
  Wallet,
  TrendingUp,
  Receipt,
  RefreshCw,
  CheckCircle2,
  Flame,
  AlertTriangle,
  Ban,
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
  formatMesNombre,
} from '../utils/format';
import { generarCierreCajaPDF } from '../utils/pdfGenerator';

export default function CajaPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [modoFiltro, setModoFiltro] = useState('diario'); // 'diario' | 'mensual'
  const [fechaFiltro, setFechaFiltro] = useState(getLimaDateString());
  const [mesFiltro, setMesFiltro] = useState(getLimaMonthString());
  const [meseroFiltro, setMeseroFiltro] = useState('todos');
  const [estadoFiltro, setEstadoFiltro] = useState('todos');

  const [pedidosFiltradosRaw, setPedidosFiltradosRaw] = useState([]);
  const [incidenciasFiltradasRaw, setIncidenciasFiltradasRaw] = useState([]);
  const [pedidosHoyGlobal, setPedidosHoyGlobal] = useState([]);
  const [pedidosMesGlobal, setPedidosMesGlobal] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadCajaData = useCallback(async () => {
    setLoading(true);
    try {
      const hoy = getLimaDateString();
      const mesActual = getLimaMonthString();

      const filtroParams =
        modoFiltro === 'diario' ? { fecha: fechaFiltro } : { mes: mesFiltro };

      const [filteredRes, incidenciasRes, hoyRes, mesRes] = await Promise.all([
        api.getPedidos(filtroParams),
        api.getIncidencias(filtroParams),
        api.getPedidos({ fecha: hoy }),
        api.getPedidos({ mes: mesActual }),
      ]);

      setPedidosFiltradosRaw(filteredRes.data || []);
      setIncidenciasFiltradasRaw(incidenciasRes.data || []);
      setPedidosHoyGlobal(hoyRes.data || []);
      setPedidosMesGlobal(mesRes.data || []);
    } catch (err) {
      addToast(err.message || 'Error al cargar datos de caja.', 'error');
    } finally {
      setLoading(false);
    }
  }, [modoFiltro, fechaFiltro, mesFiltro, addToast]);

  useEffect(() => {
    loadCajaData();
  }, [loadCajaData]);

  // Lista única de meseros presentes en el período (más hoy/mes) para el filtro
  const listaMeseros = useMemo(() => {
    const map = new Map();
    [...pedidosFiltradosRaw, ...pedidosMesGlobal].forEach((p) => {
      if (p.id_usuario && p.mesero) {
        map.set(String(p.id_usuario), p.mesero);
      }
    });
    return Array.from(map.entries()).map(([id, nombre]) => ({ id, nombre }));
  }, [pedidosFiltradosRaw, pedidosMesGlobal]);

  // Pedidos visibles aplicando filtro de Mesero y Estado
  const pedidosTabla = useMemo(() => {
    return pedidosFiltradosRaw.filter((p) => {
      const matchMesero = meseroFiltro === 'todos' || String(p.id_usuario) === meseroFiltro;
      const matchEstado = estadoFiltro === 'todos' || p.estado_pedido === estadoFiltro;
      return matchMesero && matchEstado;
    });
  }, [pedidosFiltradosRaw, meseroFiltro, estadoFiltro]);

  // KPIs superiores
  const kpiHoy = useMemo(() => {
    const pagados = pedidosHoyGlobal.filter((p) => p.estado_pedido === 'Pagado');
    const enCocina = pedidosHoyGlobal.filter((p) => p.estado_pedido === 'En Cocina');
    return {
      recaudado: pagados.reduce((acc, p) => acc + Number(p.subtotal || 0), 0),
      pendiente: enCocina.reduce((acc, p) => acc + Number(p.subtotal || 0), 0),
      pagadosCount: pagados.length,
    };
  }, [pedidosHoyGlobal]);

  const kpiMes = useMemo(() => {
    const pagados = pedidosMesGlobal.filter((p) => p.estado_pedido === 'Pagado');
    return {
      recaudado: pagados.reduce((acc, p) => acc + Number(p.subtotal || 0), 0),
      pagadosCount: pagados.length,
    };
  }, [pedidosMesGlobal]);

  // Totales de la tabla filtrada (excluyendo Anulado de ingresos válidos)
  const totalesTabla = useMemo(() => {
    const pagado = pedidosTabla
      .filter((p) => p.estado_pedido === 'Pagado')
      .reduce((acc, p) => acc + Number(p.subtotal || 0), 0);
    const pendiente = pedidosTabla
      .filter((p) => p.estado_pedido === 'En Cocina')
      .reduce((acc, p) => acc + Number(p.subtotal || 0), 0);
    const anuladosPedidos = pedidosTabla.filter((p) => p.estado_pedido === 'Anulado');
    const montoAnuladoPedidos = anuladosPedidos.reduce(
      (acc, p) => acc + Number(p.subtotal || 0),
      0
    );
    const general = pagado + pendiente;
    const unidades = pedidosTabla
      .filter((p) => p.estado_pedido !== 'Anulado')
      .reduce((acc, p) => acc + Number(p.cantidad || 0), 0);
    return {
      pagado,
      pendiente,
      general,
      unidades,
      anuladosCount: anuladosPedidos.length,
      montoAnuladoPedidos,
    };
  }, [pedidosTabla]);

  // Incidencias del período filtrado (respetando filtro de mesero si está activo)
  const incidenciasPeriodo = useMemo(() => {
    if (meseroFiltro === 'todos') return incidenciasFiltradasRaw;
    const pedidosIdsMesero = new Set(
      pedidosFiltradosRaw
        .filter((p) => String(p.id_usuario) === meseroFiltro)
        .map((p) => p.id_pedido)
    );
    return incidenciasFiltradasRaw.filter(
      (inc) => String(inc.id_usuario) === meseroFiltro || pedidosIdsMesero.has(inc.id_pedido)
    );
  }, [incidenciasFiltradasRaw, pedidosFiltradosRaw, meseroFiltro]);

  const kpiAnulado = useMemo(() => {
    const montoIncidencias = incidenciasPeriodo.reduce(
      (acc, i) => acc + Number(i.monto_afectado || 0),
      0
    );
    return {
      monto: incidenciasPeriodo.length > 0 ? montoIncidencias : totalesTabla.montoAnuladoPedidos,
      count: Math.max(incidenciasPeriodo.length, totalesTabla.anuladosCount),
    };
  }, [incidenciasPeriodo, totalesTabla]);

  // Resumen agrupado por mesero (excluyendo pedidos Anulados de ventas)
  const resumenPorMesero = useMemo(() => {
    const map = new Map();
    pedidosTabla.forEach((p) => {
      if (p.estado_pedido === 'Anulado') return;
      const key = p.mesero || 'Sin asignar';
      if (!map.has(key)) {
        map.set(key, { mesero: key, pedidos: 0, pagado: 0, pendiente: 0, total: 0 });
      }
      const row = map.get(key);
      const sub = Number(p.subtotal || 0);
      row.pedidos += 1;
      row.total += sub;
      if (p.estado_pedido === 'Pagado') row.pagado += sub;
      else if (p.estado_pedido === 'En Cocina') row.pendiente += sub;
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [pedidosTabla]);

  const handleExportPDF = () => {
    const periodoLabel =
      modoFiltro === 'diario'
        ? formatFechaDisplay(fechaFiltro)
        : formatMesNombre(mesFiltro);

    const meseroLabel =
      meseroFiltro === 'todos'
        ? 'Todos los meseros'
        : listaMeseros.find((m) => m.id === meseroFiltro)?.nombre || 'Mesero';

    generarCierreCajaPDF({
      pedidos: pedidosTabla,
      incidencias: incidenciasPeriodo,
      periodoLabel,
      filtroTipo: modoFiltro === 'diario' ? 'Diario' : 'Mensual',
      filtroMesero: meseroLabel,
      generadoPor: `${user?.nombre_completo || 'Usuario'} (${user?.rol || ''})`,
    });

    addToast('Reporte de Cierre de Caja PDF generado y descargado.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] tracking-tight">
            Cierre de Caja Diario y Mensual
          </h2>
          <p className="text-sm text-stone-500">
            Audita ingresos por fecha, mes y mesero, y exporta reportes formales en PDF.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadCajaData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E4] text-xs font-bold text-stone-700 shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            Exportar Cierre de Caja PDF
          </button>
        </div>
      </div>

      {/* 4 Tarjetas KPI con bordes de color */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E7E5E4] border-l-4 border-l-[#15803D] shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Recaudado Hoy (S/)
            </span>
            <div className="w-9 h-9 rounded-xl bg-green-50 text-[#15803D] flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#15803D] tabular-nums">
            {formatCurrency(kpiHoy.recaudado)}
          </div>
          <div className="mt-1.5 text-xs text-stone-500 flex items-center justify-between gap-1">
            <span>{kpiHoy.pagadosCount} pagado(s) hoy</span>
            {kpiHoy.pendiente > 0 && (
              <span className="font-semibold text-[#B45309] tabular-nums">
                +{formatCurrency(kpiHoy.pendiente)} cocina
              </span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E4] border-l-4 border-l-[#D97706] shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Total Recaudado del Mes (S/)
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#D97706] flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#1C1917] tabular-nums">
            {formatCurrency(kpiMes.recaudado)}
          </div>
          <div className="mt-1.5 text-xs text-stone-500">
            {kpiMes.pagadosCount} cobrado(s) en {formatMesNombre(getLimaMonthString())}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E4] border-l-4 border-l-[#1C1917] shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Cantidad de Pedidos
            </span>
            <div className="w-9 h-9 rounded-xl bg-stone-100 text-[#1C1917] flex items-center justify-center shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#1C1917] tabular-nums">
            {pedidosTabla.length}
          </div>
          <div className="mt-1.5 text-xs text-stone-500 tabular-nums">
            {totalesTabla.unidades} plato(s) válidos en el período
          </div>
        </div>

        {/* 4.ª Tarjeta KPI: Monto Anulado / Incidencias */}
        <div className="bg-red-50/60 rounded-2xl border border-red-200 border-l-4 border-l-[#DC2626] shadow-sm p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-red-700">
              Monto Anulado / Incidencias (S/)
            </span>
            <div className="w-9 h-9 rounded-xl bg-red-100 text-[#DC2626] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#DC2626] tabular-nums">
            {formatCurrency(kpiAnulado.monto)}
          </div>
          <div className="mt-1.5 text-xs text-red-800/80 tabular-nums">
            {kpiAnulado.count} anulación(es) excluidas de caja
          </div>
        </div>
      </div>

      {/* Barra de Filtros */}
      <section className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          {/* Tipo de Período */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Tipo de Cierre
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stone-100">
              <button
                type="button"
                onClick={() => setModoFiltro('diario')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  modoFiltro === 'diario'
                    ? 'bg-[#1C1917] text-white shadow-xs'
                    : 'text-stone-600 hover:text-[#1C1917]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                Diario
              </button>
              <button
                type="button"
                onClick={() => setModoFiltro('mensual')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  modoFiltro === 'mensual'
                    ? 'bg-[#1C1917] text-white shadow-xs'
                    : 'text-stone-600 hover:text-[#1C1917]'
                }`}
              >
                <CalendarRange className="w-3.5 h-3.5" />
                Mensual
              </button>
            </div>
          </div>

          {/* Selector de Fecha o Mes */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              {modoFiltro === 'diario' ? 'Fecha Exacta' : 'Mes / Año'}
            </label>
            {modoFiltro === 'diario' ? (
              <input
                type="date"
                value={fechaFiltro}
                onChange={(e) => setFechaFiltro(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
              />
            ) : (
              <input
                type="month"
                value={mesFiltro}
                onChange={(e) => setMesFiltro(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
              />
            )}
          </div>

          {/* Filtro por Mesero */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Filtrar por Mesero
            </label>
            <div className="relative">
              <Users className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={meseroFiltro}
                onChange={(e) => setMeseroFiltro(e.target.value)}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
              >
                <option value="todos">Todos los meseros</option>
                {listaMeseros.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filtro por Estado */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Estado de Pedido
            </label>
            <select
              value={estadoFiltro}
              onChange={(e) => setEstadoFiltro(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
            >
              <option value="todos">Todos los estados</option>
              <option value="Pagado">Solo Pagado</option>
              <option value="En Cocina">Solo En Cocina</option>
              <option value="Anulado">Solo Anulado</option>
            </select>
          </div>
        </div>
      </section>

      {/* Resumen por Mesero */}
      {resumenPorMesero.length > 0 && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {resumenPorMesero.map((row) => (
            <div
              key={row.mesero}
              className="bg-white rounded-xl border border-[#E7E5E4] p-4 flex items-center justify-between gap-3 shadow-xs"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  Resumen Mesero
                </div>
                <div className="font-bold text-sm text-[#1C1917] truncate mt-0.5">{row.mesero}</div>
                <div className="text-xs text-stone-500 mt-0.5">
                  {row.pedidos} pedido(s) · Pendiente:{' '}
                  <span className="font-semibold text-[#B45309] tabular-nums">
                    {formatCurrency(row.pendiente)}
                  </span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[11px] font-semibold text-stone-400">Pagado</div>
                <div className="text-base font-extrabold text-[#15803D] tabular-nums">
                  {formatCurrency(row.pagado)}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Tabla Detallada de Ventas con sumatoria al pie */}
      <section className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7E5E4] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#1C1917]">
            Detalle de Ventas —{' '}
            <span className="text-[#B45309]">
              {modoFiltro === 'diario'
                ? formatFechaDisplay(fechaFiltro)
                : formatMesNombre(mesFiltro)}
            </span>
          </h3>
          <div className="text-xs font-semibold text-stone-500 tabular-nums">
            Recaudado (Pagado):{' '}
            <span className="text-[#15803D] font-extrabold">{formatCurrency(totalesTabla.pagado)}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 border-b border-[#E7E5E4] text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3 font-bold">ID</th>
                <th className="px-4 py-3 font-bold">Fecha</th>
                <th className="px-4 py-3 font-bold">Hora</th>
                <th className="px-4 py-3 font-bold">Mesa</th>
                <th className="px-4 py-3 font-bold">Mesero</th>
                <th className="px-4 py-3 font-bold">Plato</th>
                <th className="px-4 py-3 font-bold text-center">Cant.</th>
                <th className="px-4 py-3 font-bold text-center">Estado</th>
                <th className="px-4 py-3 font-bold text-right">Subtotal (S/)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-stone-400">
                    Cargando registros de caja...
                  </td>
                </tr>
              ) : pedidosTabla.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-stone-400">
                    No existen ventas registradas para el período y filtros seleccionados.
                  </td>
                </tr>
              ) : (
                pedidosTabla.map((p) => {
                  const isAnulado = p.estado_pedido === 'Anulado';
                  return (
                    <tr
                      key={p.id_pedido}
                      className={`hover:bg-stone-50/70 ${isAnulado ? 'bg-red-50/35' : ''}`}
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold text-stone-500">
                        #{p.id_pedido}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-stone-600 tabular-nums whitespace-nowrap">
                        {formatFechaDisplay(p.fecha)}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-stone-600 tabular-nums whitespace-nowrap">
                        {formatHoraDisplay(p.hora)}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#1C1917] whitespace-nowrap">
                        {p.mesa}
                      </td>
                      <td className="px-4 py-3 text-xs text-stone-700">{p.mesero}</td>
                      <td
                        className={`px-4 py-3 font-semibold ${
                          isAnulado ? 'text-stone-400 line-through' : 'text-stone-800'
                        }`}
                      >
                        {p.nombre_plato}
                      </td>
                      <td className="px-4 py-3 text-center font-bold tabular-nums">{p.cantidad}</td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {isAnulado ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-[#DC2626] text-xs font-bold">
                            <Ban className="w-3 h-3" />
                            Anulado
                          </span>
                        ) : p.estado_pedido === 'Pagado' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-green-100 text-[#15803D] text-xs font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Pagado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-[#B45309] text-xs font-bold">
                            <Flame className="w-3 h-3" />
                            {p.estado_pedido}
                          </span>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-extrabold tabular-nums whitespace-nowrap ${
                          isAnulado ? 'text-[#DC2626] line-through' : 'text-[#1C1917]'
                        }`}
                      >
                        {formatCurrency(p.subtotal)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot className="bg-stone-900 text-white">
              <tr>
                <td colSpan={6} className="px-4 py-3.5 text-xs font-bold uppercase tracking-wider">
                  Sumatoria Válida del Período ({pedidosTabla.length - totalesTabla.anuladosCount}{' '}
                  válidos · {totalesTabla.unidades} platos · Excluye {totalesTabla.anuladosCount}{' '}
                  anulado(s))
                </td>
                <td className="px-4 py-3.5 text-center font-extrabold tabular-nums">
                  {totalesTabla.unidades}
                </td>
                <td className="px-4 py-3.5 text-right text-xs text-amber-300 font-semibold whitespace-nowrap">
                  Pagado: {formatCurrency(totalesTabla.pagado)}
                </td>
                <td className="px-4 py-3.5 text-right text-base font-extrabold text-white tabular-nums whitespace-nowrap">
                  {formatCurrency(totalesTabla.general)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
