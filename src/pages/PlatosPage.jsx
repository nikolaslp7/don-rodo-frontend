import { useEffect, useState, useMemo, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  BookOpen,
  X,
  Save,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';

const CATEGORIAS_SUGERIDAS = ['Criollos', 'Fusión', 'Brasas', 'Bebidas', 'Entradas', 'Postres'];

const CATEGORY_BADGES = {
  Criollos: 'bg-orange-50 text-orange-800 border-orange-200',
  Fusión: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  Brasas: 'bg-amber-50 text-amber-800 border-amber-300',
  Bebidas: 'bg-sky-50 text-sky-800 border-sky-200',
  Entradas: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Postres: 'bg-pink-50 text-pink-800 border-pink-200',
};

const EMPTY_FORM = {
  id_plato: null,
  nombre_plato: '',
  categoria: 'Criollos',
  precio: '',
  stock: '30',
  estado: 1,
};

export default function PlatosPage() {
  const { addToast } = useToast();
  const [platos, setPlatos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(EMPTY_FORM);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');

  const loadPlatos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getPlatos(false);
      setPlatos(res.data || []);
    } catch (err) {
      addToast(err.message || 'Error cargando la carta de platos.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadPlatos();
  }, [loadPlatos]);

  const isEditing = form.id_plato !== null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const precioNum = parseFloat(form.precio);
    const stockNum = parseInt(form.stock, 10);

    if (!form.nombre_plato.trim() || !form.categoria.trim()) {
      addToast('Ingresa el nombre del plato y selecciona una categoría.', 'error');
      return;
    }
    if (Number.isNaN(precioNum) || precioNum <= 0) {
      addToast('Ingresa un precio válido mayor a S/ 0.00.', 'error');
      return;
    }
    if (Number.isNaN(stockNum) || stockNum < 0) {
      addToast('El stock no puede ser negativo.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nombre_plato: form.nombre_plato.trim(),
        categoria: form.categoria.trim(),
        precio: precioNum,
        stock: stockNum,
        estado: Number(form.estado),
      };

      if (isEditing) {
        await api.updatePlato({ ...payload, id_plato: form.id_plato });
        addToast('Plato actualizado correctamente.', 'success');
      } else {
        await api.createPlato(payload);
        addToast('Nuevo plato agregado a la carta.', 'success');
      }

      setForm(EMPTY_FORM);
      await loadPlatos();
    } catch (err) {
      addToast(err.message || 'Error al guardar el plato.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (plato) => {
    setForm({
      id_plato: plato.id_plato,
      nombre_plato: plato.nombre_plato,
      categoria: plato.categoria,
      precio: String(plato.precio),
      stock: String(plato.stock),
      estado: plato.estado,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (plato) => {
    const confirmed = window.confirm(
      `¿Deseas eliminar "${plato.nombre_plato}" de la carta?\n(Si tiene pedidos históricos se desactivará automáticamente).`
    );
    if (!confirmed) return;

    try {
      const res = await api.deletePlato(plato.id_plato);
      addToast(res.message || 'Plato eliminado.', res.soft_deleted ? 'info' : 'success');
      if (form.id_plato === plato.id_plato) {
        setForm(EMPTY_FORM);
      }
      await loadPlatos();
    } catch (err) {
      addToast(err.message || 'Error al eliminar el plato.', 'error');
    }
  };

  const categoriasDisponibles = useMemo(() => {
    const set = new Set(['Todas', ...platos.map((p) => p.categoria)]);
    return Array.from(set);
  }, [platos]);

  const platosFiltrados = useMemo(() => {
    return platos.filter((p) => {
      const matchCat = categoriaFiltro === 'Todas' || p.categoria === categoriaFiltro;
      const matchSearch =
        !busqueda.trim() ||
        p.nombre_plato.toLowerCase().includes(busqueda.toLowerCase()) ||
        p.categoria.toLowerCase().includes(busqueda.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [platos, categoriaFiltro, busqueda]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] tracking-tight">
            Gestión de Carta / Platos
          </h2>
          <p className="text-sm text-stone-500">
            Administra los platos, precios en soles (S/), categorías y control de stock diario.
          </p>
        </div>
        <button
          type="button"
          onClick={loadPlatos}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E4] text-xs font-bold text-stone-700 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar Carta
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Formulario CRUD (4 cols) */}
        <section className="xl:col-span-4 bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden">
          <div className="bg-[#1C1917] text-white px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#D97706]" />
              <h3 className="text-sm font-bold">
                {isEditing ? `Editar Plato #${form.id_plato}` : 'Registrar Nuevo Plato'}
              </h3>
            </div>
            {isEditing && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_FORM)}
                className="text-xs text-stone-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancelar
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Nombre del Plato
              </label>
              <input
                type="text"
                value={form.nombre_plato}
                onChange={(e) => setForm((f) => ({ ...f, nombre_plato: e.target.value }))}
                placeholder="Ej. Seco de Res con Frejoles"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Categoría
              </label>
              <select
                value={form.categoria}
                onChange={(e) => setForm((f) => ({ ...f, categoria: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
              >
                {CATEGORIAS_SUGERIDAS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Precio (S/)
                </label>
                <input
                  type="number"
                  step="0.50"
                  min="0.50"
                  value={form.precio}
                  onChange={(e) => setForm((f) => ({ ...f, precio: e.target.value }))}
                  placeholder="22.00"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Stock Diario
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
                  placeholder="30"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-bold tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Estado en Carta
              </label>
              <select
                value={form.estado}
                onChange={(e) => setForm((f) => ({ ...f, estado: Number(e.target.value) }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
              >
                <option value={1}>Activo (Visible en POS)</option>
                <option value={0}>Inactivo (Oculto)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              {isEditing ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {saving
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar Cambios'
                  : 'Agregar Plato a la Carta'}
            </button>
          </form>
        </section>

        {/* Tabla de Platos (8 cols) */}
        <section className="xl:col-span-8 bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#E7E5E4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {categoriasDisponibles.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoriaFiltro(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    categoriaFiltro === cat
                      ? 'bg-[#1C1917] text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar plato..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-xs font-medium"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-stone-50 border-b border-[#E7E5E4] text-xs uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Plato</th>
                  <th className="px-4 py-3 font-bold">Categoría</th>
                  <th className="px-4 py-3 font-bold text-right">Precio (S/)</th>
                  <th className="px-4 py-3 font-bold text-center">Stock</th>
                  <th className="px-4 py-3 font-bold text-center">Estado</th>
                  <th className="px-4 py-3 font-bold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4]">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-stone-400">
                      Cargando carta...
                    </td>
                  </tr>
                ) : platosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-stone-400">
                      No se encontraron platos.
                    </td>
                  </tr>
                ) : (
                  platosFiltrados.map((plato) => {
                    const badgeClass =
                      CATEGORY_BADGES[plato.categoria] ||
                      'bg-stone-100 text-stone-700 border-stone-200';
                    return (
                      <tr
                        key={plato.id_plato}
                        className={`hover:bg-stone-50/70 ${
                          plato.estado === 0 ? 'opacity-60 bg-stone-50/40' : ''
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#1C1917]">{plato.nombre_plato}</div>
                          <div className="text-[11px] text-stone-400 font-mono">
                            ID #{plato.id_plato}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-bold ${badgeClass}`}
                          >
                            {plato.categoria}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-extrabold text-[#1C1917] tabular-nums whitespace-nowrap">
                          {formatCurrency(plato.precio)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums ${
                              plato.stock <= 5
                                ? 'bg-red-100 text-red-700'
                                : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {plato.stock}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {plato.estado === 1 ? (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full bg-green-100 text-[#15803D] text-xs font-bold">
                              Activo
                            </span>
                          ) : (
                            <span className="inline-flex px-2.5 py-0.5 rounded-full bg-stone-200 text-stone-600 text-xs font-bold">
                              Inactivo
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEdit(plato)}
                              className="p-2 rounded-lg bg-stone-100 hover:bg-amber-100 text-stone-700 hover:text-[#B45309] transition-colors cursor-pointer"
                              title="Editar plato"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(plato)}
                              className="p-2 rounded-lg bg-stone-100 hover:bg-red-100 text-stone-700 hover:text-red-700 transition-colors cursor-pointer"
                              title="Eliminar o desactivar plato"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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
      </div>
    </div>
  );
}
