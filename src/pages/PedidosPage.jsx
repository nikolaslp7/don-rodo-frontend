import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  Flame,
  UtensilsCrossed,
  ShoppingBag,
  RefreshCw,
  Clock,
  CheckCheck,
  AlertTriangle,
  Ban,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatCurrency,
  getLimaDateString,
  formatHoraDisplay,
  MESAS_LISTA,
  TIPOS_INCIDENCIA,
} from '../utils/format';
import { generarComandaPDF } from '../utils/pdfGenerator';

const BASE_CATEGORIES = ['Todos', 'Criollos', 'Fusión', 'Brasas', 'Bebidas'];

const CATEGORY_BADGE_STYLES = {
  Criollos: 'bg-orange-50 text-orange-800 border-orange-200',
  Fusión: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Brasas: 'bg-amber-50 text-amber-800 border-amber-300',
  Bebidas: 'bg-sky-50 text-sky-800 border-sky-200',
};

export default function PedidosPage() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [selectedMesa, setSelectedMesa] = useState('Mesa 01');
  const [platos, setPlatos] = useState([]);
  const [pedidosHoy, setPedidosHoy] = useState([]);
  const [serverDate, setServerDate] = useState(getLimaDateString());

  const [categoriaActiva, setCategoriaActiva] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstadoTabla, setFiltroEstadoTabla] = useState('Todos');
  const [soloMesaSeleccionada, setSoloMesaSeleccionada] = useState(false);

  // Carrito temporal por mesa: { 'Mesa 01': [ { id_plato, nombre_plato, precio, stock, cantidad } ] }
  const [carritosPorMesa, setCarritosPorMesa] = useState({});
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Modal rápido de Anulación / Incidencia
  const [pedidoAnular, setPedidoAnular] = useState(null);
  const [tipoIncidenciaModal, setTipoIncidenciaModal] = useState(TIPOS_INCIDENCIA[0]);
  const [motivoModal, setMotivoModal] = useState('');
  const [savingIncidencia, setSavingIncidencia] = useState(false);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    try {
      const hoy = getLimaDateString();
      const [platosRes, pedidosRes] = await Promise.all([
        api.getPlatos(true),
        api.getPedidos({ fecha: hoy }),
      ]);
      setPlatos(platosRes.data || []);
      setPedidosHoy(pedidosRes.data || []);
      if (pedidosRes.server_date) {
        setServerDate(pedidosRes.server_date);
      }
    } catch (err) {
      addToast(err.message || 'Error cargando datos del salón', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Estado por mesa basado en pedidos 'En Cocina'
  const mesasInfo = useMemo(() => {
    const map = {};
    MESAS_LISTA.forEach((m) => {
      map[m] = { enCocinaCount: 0, enCocinaTotal: 0, enCocinaIds: [] };
    });
    pedidosHoy.forEach((p) => {
      if (p.estado_pedido === 'En Cocina') {
        if (!map[p.mesa]) {
          map[p.mesa] = { enCocinaCount: 0, enCocinaTotal: 0, enCocinaIds: [] };
        }
        map[p.mesa].enCocinaCount += Number(p.cantidad || 0);
        map[p.mesa].enCocinaTotal += Number(p.subtotal || 0);
        map[p.mesa].enCocinaIds.push(p.id_pedido);
      }
    });
    return map;
  }, [pedidosHoy]);

  const categorias = useMemo(() => {
    const extras = platos
      .map((p) => p.categoria)
      .filter((c) => c && !BASE_CATEGORIES.includes(c));
    return [...BASE_CATEGORIES, ...Array.from(new Set(extras))];
  }, [platos]);

  const platosFiltrados = useMemo(() => {
    return platos.filter((p) => {
      const matchCat = categoriaActiva === 'Todos' || p.categoria === categoriaActiva;
      const matchSearch =
        !busqueda.trim() ||
        p.nombre_plato.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.categoria.toLowerCase().includes(busqueda.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [platos, categoriaActiva, busqueda]);

  const currentCart = carritosPorMesa[selectedMesa] || [];

  const cartTotal = useMemo(
    () => currentCart.reduce((acc, item) => acc + Number(item.precio) * item.cantidad, 0),
    [currentCart]
  );

  const addToCart = (plato) => {
    if (plato.stock <= 0) {
      addToast(`"${plato.nombre_plato}" no tiene stock disponible.`, 'error');
      return;
    }

    setCarritosPorMesa((prev) => {
      const list = prev[selectedMesa] || [];
      const existing = list.find((i) => i.id_plato === plato.id_plato);
      if (existing) {
        if (existing.cantidad >= plato.stock) {
          addToast(`Stock máximo alcanzado para ${plato.nombre_plato} (${plato.stock}).`, 'info');
          return prev;
        }
        return {
          ...prev,
          [selectedMesa]: list.map((i) =>
            i.id_plato === plato.id_plato ? { ...i, cantidad: i.cantidad + 1 } : i
          ),
        };
      }
      return {
        ...prev,
        [selectedMesa]: [
          ...list,
          {
            id_plato: plato.id_plato,
            nombre_plato: plato.nombre_plato,
            precio: Number(plato.precio),
            stock: Number(plato.stock),
            cantidad: 1,
          },
        ],
      };
    });
  };

  const updateCartQty = (idPlato, delta) => {
    setCarritosPorMesa((prev) => {
      const list = prev[selectedMesa] || [];
      const next = list
        .map((item) => {
          if (item.id_plato !== idPlato) return item;
          const nextQty = item.cantidad + delta;
          if (nextQty > item.stock) {
            addToast(`Solo quedan ${item.stock} unidad(es) en stock.`, 'info');
            return item;
          }
          return { ...item, cantidad: nextQty };
        })
        .filter((item) => item.cantidad > 0);
      return { ...prev, [selectedMesa]: next };
    });
  };

  const removeFromCart = (idPlato) => {
    setCarritosPorMesa((prev) => ({
      ...prev,
      [selectedMesa]: (prev[selectedMesa] || []).filter((i) => i.id_plato !== idPlato),
    }));
  };

  const clearCart = () => {
    setCarritosPorMesa((prev) => ({ ...prev, [selectedMesa]: [] }));
  };

  const handleRegistrarYGenerarComanda = async () => {
    if (currentCart.length === 0) {
      addToast('Agrega al menos un plato antes de registrar el pedido.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        mesa: selectedMesa,
        id_usuario: user.id_usuario,
        items: currentCart.map((item) => ({
          id_plato: item.id_plato,
          cantidad: item.cantidad,
          subtotal: Number((item.precio * item.cantidad).toFixed(2)),
        })),
      };

      const res = await api.createPedido(payload);
      const created = res.data;

      // Genera y descarga automáticamente el Ticket Comanda PDF 80mm
      generarComandaPDF({
        mesa: created.mesa,
        mesero: created.mesero || user.nombre_completo,
        fecha: created.fecha,
        hora: created.hora,
        items: created.items,
        total: created.total,
        numeroComanda: created.items?.[0]?.id_pedido,
      });

      clearCart();
      addToast(`Pedido registrado para ${selectedMesa} y Comanda PDF generada.`, 'success');
      await loadData();
    } catch (err) {
      addToast(err.message || 'No se pudo registrar el pedido.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarcarPagado = async (pedido) => {
    setUpdatingId(pedido.id_pedido);
    try {
      await api.updatePedidoEstado(pedido.id_pedido, 'Pagado');
      addToast(`Pedido #${pedido.id_pedido} (${pedido.mesa}) marcado como Pagado.`, 'success');
      await loadData();
    } catch (err) {
      addToast(err.message || 'Error actualizando el pedido.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCobrarMesaCompleta = async (mesaName) => {
    const ids = mesasInfo[mesaName]?.enCocinaIds || [];
    if (ids.length === 0) return;

    setUpdatingId(`mesa_${mesaName}`);
    try {
      await api.updatePedidosEstadoBatch(ids, 'Pagado');
      addToast(`Todos los pedidos de ${mesaName} fueron marcados como Pagados.`, 'success');
      await loadData();
    } catch (err) {
      addToast(err.message || 'Error al cobrar la mesa.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReimprimirComanda = (pedido) => {
    // Agrupa si existen varios platos de la misma mesa registrados exactamente a la misma hora y mesero
    const mismosDeComanda = pedidosHoy.filter(
      (p) =>
        p.mesa === pedido.mesa &&
        p.fecha === pedido.fecha &&
        p.hora === pedido.hora &&
        p.id_usuario === pedido.id_usuario
    );
    const items = mismosDeComanda.length > 0 ? mismosDeComanda : [pedido];
    const total = items.reduce((acc, i) => acc + Number(i.subtotal || 0), 0);

    generarComandaPDF({
      mesa: pedido.mesa,
      mesero: pedido.mesero,
      fecha: pedido.fecha,
      hora: pedido.hora,
      items,
      total,
      numeroComanda: pedido.id_pedido,
    });
    addToast(`Comanda PDF reimpresa (${pedido.mesa}).`, 'info');
  };

  const abrirModalAnulacion = (pedido) => {
    setPedidoAnular(pedido);
    setTipoIncidenciaModal(TIPOS_INCIDENCIA[0]);
    setMotivoModal('');
  };

  const cerrarModalAnulacion = () => {
    if (savingIncidencia) return;
    setPedidoAnular(null);
    setMotivoModal('');
  };

  const handleConfirmarAnulacion = async (e) => {
    e.preventDefault();
    if (!pedidoAnular) return;
    if (!motivoModal.trim()) {
      addToast('Debes ingresar el motivo detallado de la anulación.', 'error');
      return;
    }

    setSavingIncidencia(true);
    try {
      await api.createIncidencia({
        id_pedido: pedidoAnular.id_pedido,
        id_usuario: user.id_usuario,
        tipo_incidencia: tipoIncidenciaModal,
        motivo_detalle: motivoModal.trim(),
        monto_afectado: Number(pedidoAnular.subtotal),
      });
      addToast(
        `Pedido #${pedidoAnular.id_pedido} (${pedidoAnular.mesa}) anulado e incidencia registrada.`,
        'info'
      );
      setPedidoAnular(null);
      setMotivoModal('');
      await loadData();
    } catch (err) {
      addToast(err.message || 'No se pudo registrar la anulación.', 'error');
    } finally {
      setSavingIncidencia(false);
    }
  };

  const pedidosTablaFiltrados = useMemo(() => {
    return pedidosHoy.filter((p) => {
      const matchEstado = filtroEstadoTabla === 'Todos' || p.estado_pedido === filtroEstadoTabla;
      const matchMesa = !soloMesaSeleccionada || p.mesa === selectedMesa;
      return matchEstado && matchMesa;
    });
  }, [pedidosHoy, filtroEstadoTabla, soloMesaSeleccionada, selectedMesa]);

  const mesasActivasCount = Object.values(mesasInfo).filter((m) => m.enCocinaCount > 0).length;

  return (
    <div className="space-y-6">
      {/* Encabezado de página */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] tracking-tight">
            Toma de Pedidos &amp; Salón
          </h2>
          <p className="text-sm text-stone-500">
            Selecciona una mesa, arma el pedido de la carta y genera la comanda para cocina.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-white border border-[#E7E5E4] text-xs font-semibold text-stone-600">
            Mesas en cocina:{' '}
            <span className="text-[#D97706] font-bold tabular-nums">{mesasActivasCount} / 10</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E4] text-xs font-semibold text-stone-700 shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
        </div>
      </div>

      {/* 1. Cuadrícula Visual de Mesas (Mesa 01 a Mesa 10) */}
      <section className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
          <h3 className="text-sm font-bold text-[#1C1917] flex items-center gap-2">
            <UtensilsCrossed className="w-4 h-4 text-[#D97706]" />
            Mapa de Mesas del Salón
          </h3>
          <div className="flex items-center gap-4 text-xs font-medium text-stone-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />
              En Cocina
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-stone-300" />
              Libre
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 xl:grid-cols-10 gap-2.5">
          {MESAS_LISTA.map((mesa) => {
            const info = mesasInfo[mesa] || { enCocinaCount: 0, enCocinaTotal: 0 };
            const isOccupied = info.enCocinaCount > 0;
            const isSelected = selectedMesa === mesa;
            const cartItemsCount = (carritosPorMesa[mesa] || []).reduce(
              (acc, i) => acc + i.cantidad,
              0
            );

            return (
              <button
                key={mesa}
                type="button"
                onClick={() => setSelectedMesa(mesa)}
                className={`relative flex flex-col items-start justify-between p-3 rounded-xl border text-left transition-all cursor-pointer min-h-[84px] ${
                  isOccupied
                    ? 'bg-amber-50 border-amber-400 text-amber-950 hover:bg-amber-100/70'
                    : 'bg-stone-50 border-[#E7E5E4] text-stone-700 hover:bg-stone-100'
                } ${
                  isSelected
                    ? 'ring-2 ring-[#1C1917] ring-offset-1 shadow-sm'
                    : ''
                }`}
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold tracking-tight">{mesa}</span>
                  {isOccupied ? (
                    <Flame className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-stone-300 shrink-0" />
                  )}
                </div>

                <div className="mt-2 w-full">
                  {isOccupied ? (
                    <>
                      <div className="text-[11px] font-bold text-[#B45309]">En Cocina</div>
                      <div className="text-xs font-extrabold tabular-nums text-amber-950">
                        {formatCurrency(info.enCocinaTotal)}
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] font-medium text-stone-400">Libre</div>
                  )}
                </div>

                {cartItemsCount > 0 && (
                  <span className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-[#1C1917] text-amber-400 text-[10px] font-extrabold shadow-xs tabular-nums">
                    +{cartItemsCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. POS Principal: Catálogo de Platos + Carrito de la Mesa */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Catálogo de Platos (8 cols) */}
        <section className="xl:col-span-8 bg-white rounded-2xl border border-[#E7E5E4] shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1C1917]">Carta de Platos</h3>
              <p className="text-xs text-stone-500">
                Haz clic en un plato para agregarlo al pedido de{' '}
                <span className="font-bold text-[#B45309]">{selectedMesa}</span>
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar plato..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm"
              />
            </div>
          </div>

          {/* Filtros de Categoría */}
          <div className="flex flex-wrap gap-2">
            {categorias.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaActiva(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  categoriaActiva === cat
                    ? 'bg-[#1C1917] text-white shadow-xs'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Grid de Platos */}
          {loadingData ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-32 rounded-xl bg-stone-100 animate-pulse border border-stone-200"
                />
              ))}
            </div>
          ) : platosFiltrados.length === 0 ? (
            <div className="text-center py-12 text-stone-400 text-sm">
              No se encontraron platos disponibles para este filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {platosFiltrados.map((plato) => {
                const inCart = currentCart.find((i) => i.id_plato === plato.id_plato);
                const sinStock = plato.stock <= 0;
                const badgeColor =
                  CATEGORY_BADGE_STYLES[plato.categoria] ||
                  'bg-stone-100 text-stone-700 border-stone-200';

                return (
                  <div
                    key={plato.id_plato}
                    className={`group flex flex-col justify-between p-4 rounded-xl border transition-all ${
                      inCart
                        ? 'border-[#D97706] bg-amber-50/40 shadow-xs'
                        : 'border-[#E7E5E4] bg-white hover:border-amber-300 hover:shadow-xs'
                    } ${sinStock ? 'opacity-60' : ''}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-bold ${badgeColor}`}
                        >
                          {plato.categoria}
                        </span>
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            plato.stock <= 5 ? 'text-red-600' : 'text-stone-400'
                          }`}
                        >
                          Stock: {plato.stock}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-[#1C1917] leading-snug">
                        {plato.nombre_plato}
                      </h4>
                    </div>

                    <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                      <span className="text-base font-extrabold text-[#1C1917] tabular-nums">
                        {formatCurrency(plato.precio)}
                      </span>
                      <button
                        type="button"
                        disabled={sinStock}
                        onClick={() => addToCart(plato)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] disabled:bg-stone-300 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {inCart ? `En mesa (${inCart.cantidad})` : 'Agregar'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Carrito / Comanda de la Mesa Seleccionada (4 cols) */}
        <aside className="xl:col-span-4 bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden xl:sticky xl:top-20">
          <div className="bg-[#1C1917] text-white px-5 py-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                Nueva Comanda
              </div>
              <h3 className="text-lg font-extrabold flex items-center gap-2 mt-0.5">
                <ShoppingBag className="w-5 h-5 text-[#D97706]" />
                {selectedMesa}
              </h3>
            </div>
            {currentCart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-stone-400 hover:text-red-400 transition-colors cursor-pointer"
              >
                Vaciar
              </button>
            )}
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            {/* Si la mesa ya tiene pedidos en cocina, opción rápida de cobrar mesa */}
            {mesasInfo[selectedMesa]?.enCocinaCount > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center justify-between gap-2">
                <div className="text-xs">
                  <div className="font-bold text-amber-900">
                    Cuenta activa en cocina ({mesasInfo[selectedMesa].enCocinaCount} platos)
                  </div>
                  <div className="text-amber-800 font-extrabold tabular-nums">
                    Pendiente: {formatCurrency(mesasInfo[selectedMesa].enCocinaTotal)}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={updatingId === `mesa_${selectedMesa}`}
                  onClick={() => handleCobrarMesaCompleta(selectedMesa)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#15803D] hover:bg-green-800 text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Cobrar Mesa
                </button>
              </div>
            )}

            {/* Lista de platos del carrito */}
            {currentCart.length === 0 ? (
              <div className="py-10 text-center border-2 border-dashed border-stone-200 rounded-xl px-4">
                <ShoppingBag className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-stone-500">
                  Carrito vacío para {selectedMesa}
                </p>
                <p className="text-xs text-stone-400 mt-1">
                  Agrega platos desde la carta para armar la comanda.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                {currentCart.map((item) => (
                  <div
                    key={item.id_plato}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-stone-50 border border-[#E7E5E4]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#1C1917] truncate">
                        {item.nombre_plato}
                      </div>
                      <div className="text-[11px] text-stone-500 tabular-nums mt-0.5">
                        {formatCurrency(item.precio)} c/u
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id_plato, -1)}
                        className="w-7 h-7 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 flex items-center justify-center cursor-pointer"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-extrabold tabular-nums">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id_plato, 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-stone-300 hover:bg-stone-100 flex items-center justify-center cursor-pointer"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right shrink-0 min-w-[72px]">
                      <div className="text-xs font-extrabold text-[#1C1917] tabular-nums">
                        {formatCurrency(item.precio * item.cantidad)}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id_plato)}
                        className="text-stone-400 hover:text-red-600 mt-0.5 cursor-pointer"
                        title="Quitar plato"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Resumen Total y CTA */}
            <div className="pt-3 border-t border-[#E7E5E4] space-y-3">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Mesero responsable</span>
                <span className="font-bold text-stone-800">{user?.nombre_completo}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-stone-700">Total de Comanda</span>
                <span className="text-2xl font-extrabold text-[#1C1917] tabular-nums">
                  {formatCurrency(cartTotal)}
                </span>
              </div>

              <button
                type="button"
                disabled={currentCart.length === 0 || submitting}
                onClick={handleRegistrarYGenerarComanda}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>
                  {submitting
                    ? 'Guardando y generando PDF...'
                    : 'Registrar Pedido y Generar Comanda PDF'}
                </span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* 3. Tabla Inferior: Pedidos del Día */}
      <section className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#E7E5E4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#1C1917]">
              Pedidos del Día ({serverDate})
            </h3>
            <p className="text-xs text-stone-500">
              Gestiona pedidos en cocina, cobra mesas y reimprime comandas de 80mm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['Todos', 'En Cocina', 'Pagado', 'Anulado'].map((estado) => (
              <button
                key={estado}
                type="button"
                onClick={() => setFiltroEstadoTabla(estado)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  filtroEstadoTabla === estado
                    ? estado === 'Anulado'
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#1C1917] text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                {estado}
              </button>
            ))}

            <label className="inline-flex items-center gap-2 ml-1 px-3 py-1.5 rounded-lg border border-[#E7E5E4] bg-stone-50 text-xs font-semibold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={soloMesaSeleccionada}
                onChange={(e) => setSoloMesaSeleccionada(e.target.checked)}
                className="accent-[#D97706]"
              />
              Solo {selectedMesa}
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 border-b border-[#E7E5E4] text-xs uppercase tracking-wider text-stone-500">
              <tr>
                <th className="px-4 py-3 font-bold">#</th>
                <th className="px-4 py-3 font-bold">Hora</th>
                <th className="px-4 py-3 font-bold">Mesa</th>
                <th className="px-4 py-3 font-bold">Plato</th>
                <th className="px-4 py-3 font-bold text-center">Cant.</th>
                <th className="px-4 py-3 font-bold">Mesero</th>
                <th className="px-4 py-3 font-bold text-right">Subtotal</th>
                <th className="px-4 py-3 font-bold text-center">Estado</th>
                <th className="px-4 py-3 font-bold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E5E4]">
              {pedidosTablaFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-stone-400">
                    No hay pedidos registrados para hoy con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                pedidosTablaFiltrados.map((p) => {
                  const isEnCocina = p.estado_pedido === 'En Cocina';
                  const isAnulado = p.estado_pedido === 'Anulado';
                  return (
                    <tr
                      key={p.id_pedido}
                      className={`hover:bg-stone-50/80 transition-colors ${
                        isAnulado ? 'bg-red-50/35' : ''
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold text-stone-500">
                        #{p.id_pedido}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-stone-600 tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-stone-400" />
                          {formatHoraDisplay(p.hora)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#1C1917] whitespace-nowrap">
                        {p.mesa}
                      </td>
                      <td
                        className={`px-4 py-3 font-semibold ${
                          isAnulado ? 'text-stone-400 line-through' : 'text-stone-800'
                        }`}
                      >
                        {p.nombre_plato}
                      </td>
                      <td className="px-4 py-3 text-center font-bold tabular-nums">{p.cantidad}</td>
                      <td className="px-4 py-3 text-xs text-stone-600">{p.mesero}</td>
                      <td
                        className={`px-4 py-3 text-right font-extrabold tabular-nums whitespace-nowrap ${
                          isAnulado ? 'text-[#DC2626] line-through' : 'text-[#1C1917]'
                        }`}
                      >
                        {formatCurrency(p.subtotal)}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        {isAnulado ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-100 text-[#DC2626] text-xs font-bold">
                            <Ban className="w-3 h-3" />
                            Anulado
                          </span>
                        ) : isEnCocina ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-[#B45309] text-xs font-bold">
                            <Flame className="w-3 h-3" />
                            En Cocina
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-100 text-[#15803D] text-xs font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            {p.estado_pedido}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isEnCocina && (
                            <button
                              type="button"
                              disabled={updatingId === p.id_pedido}
                              onClick={() => handleMarcarPagado(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#15803D] hover:bg-green-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Marcar Pagado
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleReimprimirComanda(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-[#1C1917] text-xs font-bold transition-colors cursor-pointer"
                            title="Reimprimir Comanda PDF 80mm"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#D97706]" />
                            Comanda PDF
                          </button>
                          {!isAnulado && (
                            <button
                              type="button"
                              onClick={() => abrirModalAnulacion(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-[#DC2626] text-xs font-bold transition-colors cursor-pointer"
                              title="Registrar incidencia y anular pedido"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Anular / Incidencia
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Rápido de Anulación / Incidencia */}
      {pedidoAnular && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={cerrarModalAnulacion}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-[#E7E5E4] shadow-2xl overflow-hidden">
            <div className="bg-[#1C1917] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
                <div>
                  <h3 className="text-sm font-bold">Anular Pedido / Registrar Incidencia</h3>
                  <p className="text-[11px] text-stone-400">
                    Pedido #{pedidoAnular.id_pedido} · {pedidoAnular.mesa}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={cerrarModalAnulacion}
                className="p-1 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 cursor-pointer"
                aria-label="Cerrar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmarAnulacion} className="p-5 space-y-4">
              <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1C1917] truncate">
                    {pedidoAnular.nombre_plato} (x{pedidoAnular.cantidad})
                  </div>
                  <div className="text-[11px] text-stone-600 mt-0.5">
                    Estado actual: <strong>{pedidoAnular.estado_pedido}</strong>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-bold uppercase text-red-700">Monto a anular</div>
                  <div className="text-base font-extrabold text-[#DC2626] tabular-nums">
                    {formatCurrency(pedidoAnular.subtotal)}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Tipo de Incidencia
                </label>
                <select
                  value={tipoIncidenciaModal}
                  onChange={(e) => setTipoIncidenciaModal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#DC2626] outline-none text-sm font-semibold"
                >
                  {TIPOS_INCIDENCIA.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Motivo Detallado
                </label>
                <textarea
                  rows={3}
                  maxLength={255}
                  required
                  value={motivoModal}
                  onChange={(e) => setMotivoModal(e.target.value)}
                  placeholder="Indica el motivo exacto de la devolución, error o anulación..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#DC2626] outline-none text-sm resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={cerrarModalAnulacion}
                  disabled={savingIncidencia}
                  className="px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingIncidencia}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {savingIncidencia ? 'Anulando...' : 'Confirmar Anulación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
