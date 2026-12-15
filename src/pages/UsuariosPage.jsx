import { useEffect, useState, useCallback } from 'react';
import {
  UserPlus,
  Pencil,
  Trash2,
  DatabaseBackup,
  ShieldAlert,
  ShieldCheck,
  Utensils,
  Save,
  X,
  RefreshCw,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EMPTY_FORM = {
  id_usuario: null,
  nombre_completo: '',
  usuario: '',
  password: '',
  id_rol: 2,
  estado: 1,
};

export default function UsuariosPage() {
  const { user: currentUser, isAdmin } = useAuth();
  const { addToast } = useToast();

  const [usuarios, setUsuarios] = useState([]);
  const [roles, setRoles] = useState([
    { id_rol: 1, nombre_rol: 'Administrador' },
    { id_rol: 2, nombre_rol: 'Mesero' },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const loadUsuarios = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const res = await api.getUsuarios();
      setUsuarios(res.data || []);
      if (Array.isArray(res.roles) && res.roles.length > 0) {
        setRoles(res.roles);
      }
    } catch (err) {
      addToast(err.message || 'Error al cargar usuarios.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, addToast]);

  useEffect(() => {
    loadUsuarios();
  }, [loadUsuarios]);

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#E7E5E4] shadow-sm p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-extrabold text-[#1C1917]">Acceso Restringido</h2>
        <p className="text-sm text-stone-500 mt-2">
          El módulo de Gestión de Usuarios, Meseros y Respaldo SQL está habilitado exclusivamente
          para cuentas con rol de <strong>Administrador</strong>.
        </p>
      </div>
    );
  }

  const isEditing = form.id_usuario !== null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nombre_completo.trim() || !form.usuario.trim()) {
      addToast('Completa el nombre completo y el nombre de usuario.', 'error');
      return;
    }
    if (!isEditing && !form.password.trim()) {
      addToast('Debes asignar una contraseña para el nuevo usuario.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nombre_completo: form.nombre_completo.trim(),
        usuario: form.usuario.trim(),
        password: form.password,
        id_rol: Number(form.id_rol),
        estado: Number(form.estado),
      };

      if (isEditing) {
        await api.updateUsuario({ ...payload, id_usuario: form.id_usuario });
        addToast('Usuario actualizado correctamente.', 'success');
      } else {
        await api.createUsuario(payload);
        addToast('Nuevo usuario/mesero registrado.', 'success');
      }

      setForm(EMPTY_FORM);
      await loadUsuarios();
    } catch (err) {
      addToast(err.message || 'No se pudo guardar el usuario.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (u) => {
    setForm({
      id_usuario: u.id_usuario,
      nombre_completo: u.nombre_completo,
      usuario: u.usuario,
      password: '',
      id_rol: u.id_rol,
      estado: u.estado,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (u) => {
    const confirmed = window.confirm(
      `¿Deseas eliminar al usuario "${u.nombre_completo}" (@${u.usuario})?\n(Si tiene pedidos registrados, será desactivado para conservar el historial).`
    );
    if (!confirmed) return;

    try {
      const res = await api.deleteUsuario(u.id_usuario);
      addToast(res.message || 'Usuario eliminado.', res.soft_deleted ? 'info' : 'success');
      if (form.id_usuario === u.id_usuario) {
        setForm(EMPTY_FORM);
      }
      await loadUsuarios();
    } catch (err) {
      addToast(err.message || 'Error al eliminar el usuario.', 'error');
    }
  };

  const handleBackupSql = async () => {
    setDownloadingBackup(true);
    try {
      const filename = await api.downloadBackupSql();
      addToast(`Respaldo SQL descargado: ${filename}`, 'success');
    } catch (err) {
      addToast(err.message || 'Error al exportar respaldo SQL.', 'error');
    } finally {
      setDownloadingBackup(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado + Botón de Backup SQL */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917] tracking-tight">
            Gestión de Usuarios / Meseros &amp; Backup
          </h2>
          <p className="text-sm text-stone-500">
            Administra accesos del personal del salón y genera copias de seguridad de{' '}
            <code className="font-mono text-xs bg-stone-200/70 px-1.5 py-0.5 rounded">
              bd_donrodo
            </code>
            .
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadUsuarios}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-stone-50 border border-[#E7E5E4] text-xs font-bold text-stone-700 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </button>
          <button
            type="button"
            onClick={handleBackupSql}
            disabled={downloadingBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C1917] hover:bg-stone-800 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <DatabaseBackup className="w-4 h-4 text-[#D97706]" />
            {downloadingBackup ? 'Generando respaldo...' : 'Exportar Backup SQL (.sql)'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Formulario CRUD de Usuarios (4 cols) */}
        <section className="xl:col-span-4 bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden">
          <div className="bg-[#1C1917] text-white px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#D97706]" />
              <h3 className="text-sm font-bold">
                {isEditing ? `Editar Usuario #${form.id_usuario}` : 'Nuevo Usuario / Mesero'}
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
                Nombre Completo
              </label>
              <input
                type="text"
                value={form.nombre_completo}
                onChange={(e) => setForm((f) => ({ ...f, nombre_completo: e.target.value }))}
                placeholder="Ej. Carlos Pérez (Mesero 3)"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Usuario de Acceso
              </label>
              <input
                type="text"
                value={form.usuario}
                onChange={(e) => setForm((f) => ({ ...f, usuario: e.target.value }))}
                placeholder="Ej. mesero3"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                Contraseña {isEditing && <span className="font-normal text-stone-400">(opcional)</span>}
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder={isEditing ? 'Dejar vacío para mantener la actual' : 'Ej. 1234'}
                required={!isEditing}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Rol
                </label>
                <select
                  value={form.id_rol}
                  onChange={(e) => setForm((f) => ({ ...f, id_rol: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
                >
                  {roles.map((r) => (
                    <option key={r.id_rol} value={r.id_rol}>
                      {r.nombre_rol}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5">
                  Estado
                </label>
                <select
                  value={form.estado}
                  onChange={(e) => setForm((f) => ({ ...f, estado: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] outline-none text-sm font-semibold"
                >
                  <option value={1}>Activo</option>
                  <option value={0}>Inactivo</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition-colors cursor-pointer"
            >
              {isEditing ? <Save className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {saving
                ? 'Guardando...'
                : isEditing
                  ? 'Actualizar Usuario'
                  : 'Crear Usuario / Mesero'}
            </button>
          </form>
        </section>

        {/* Tabla de Usuarios (8 cols) */}
        <section className="xl:col-span-8 bg-white rounded-2xl border border-[#E7E5E4] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E7E5E4] flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1C1917]">
              Personal Registrado ({usuarios.length})
            </h3>
            <span className="text-xs text-stone-500">Solo visible para Administradores</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-stone-50 border-b border-[#E7E5E4] text-xs uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Nombre Completo</th>
                  <th className="px-4 py-3 font-bold">Usuario</th>
                  <th className="px-4 py-3 font-bold">Rol</th>
                  <th className="px-4 py-3 font-bold text-center">Estado</th>
                  <th className="px-4 py-3 font-bold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5E4]">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-stone-400">
                      Cargando usuarios...
                    </td>
                  </tr>
                ) : usuarios.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-stone-400">
                      No hay usuarios registrados.
                    </td>
                  </tr>
                ) : (
                  usuarios.map((u) => {
                    const isSelf = Number(u.id_usuario) === Number(currentUser?.id_usuario);
                    const isRoleAdmin = Number(u.id_rol) === 1;
                    return (
                      <tr
                        key={u.id_usuario}
                        className={`hover:bg-stone-50/70 ${u.estado === 0 ? 'opacity-60' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold text-[#1C1917] flex items-center gap-2">
                            <span>{u.nombre_completo}</span>
                            {isSelf && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-[#B45309] text-[10px] font-extrabold uppercase">
                                Tú
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-400 font-mono">
                            ID #{u.id_usuario}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-stone-700">
                          @{u.usuario}
                        </td>
                        <td className="px-4 py-3">
                          {isRoleAdmin ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-900 text-amber-400 text-xs font-bold">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              {u.rol}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[#B45309] text-xs font-bold">
                              <Utensils className="w-3.5 h-3.5" />
                              {u.rol}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {u.estado === 1 ? (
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
                              onClick={() => handleEdit(u)}
                              className="p-2 rounded-lg bg-stone-100 hover:bg-amber-100 text-stone-700 hover:text-[#B45309] transition-colors cursor-pointer"
                              title="Editar usuario"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleDelete(u)}
                              className="p-2 rounded-lg bg-stone-100 hover:bg-red-100 text-stone-700 hover:text-red-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              title={isSelf ? 'No puedes eliminar tu cuenta activa' : 'Eliminar usuario'}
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
