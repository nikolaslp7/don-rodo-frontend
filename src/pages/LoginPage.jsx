import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  MapPin,
  UtensilsCrossed,
  Printer,
  Wallet,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import LogoDonRodo from '../components/LogoDonRodo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const QUICK_ACCOUNTS = [
  {
    label: 'Admin',
    usuario: 'admin',
    password: '1234',
    icon: ShieldCheck,
  },
  {
    label: 'Mesero 1',
    usuario: 'mesero1',
    password: '1234',
    icon: Utensils,
  },
  {
    label: 'Mesero 2',
    usuario: 'mesero2',
    password: '1234',
    icon: Utensils,
  },
];

const FEATURE_CARDS = [
  {
    title: 'Salón & Mesas',
    subtitle: 'Control por mesa',
    icon: UtensilsCrossed,
    iconColor: 'text-[#D97706]',
  },
  {
    title: 'Comanda 80mm',
    subtitle: 'Impresión directa',
    icon: Printer,
    iconColor: 'text-[#D97706]',
  },
  {
    title: 'Cierre de Caja',
    subtitle: 'Reporte diario/mensual',
    icon: Wallet,
    iconColor: 'text-[#15803D]',
  },
];

export default function LoginPage() {
  const [usuario, setUsuario] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedQuick, setSelectedQuick] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!usuario.trim() || !password) {
      setError('Ingresa tu usuario y contraseña para continuar.');
      return;
    }

    setLoading(true);
    try {
      const loggedUser = await login(usuario.trim(), password);
      addToast(`Bienvenido, ${loggedUser.nombre_completo}`, 'success');
      navigate('/pedidos', { replace: true });
    } catch (err) {
      setError(err.message || 'Usuario o contraseña incorrectos.');
    } finally {
      setLoading(false);
    }
  };

  const handleAutocomplete = (acc) => {
    setUsuario(acc.usuario);
    setPassword(acc.password);
    setSelectedQuick(acc.usuario);
    setError('');
    addToast(`Credenciales de ${acc.label} autocompletadas (${acc.usuario} / ${acc.password})`, 'info');
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#F5F5F4]">
      {/* Columna Izquierda 50%: Branding Oscuro (#1C1917) */}
      <motion.section
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative bg-[#1C1917] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-14 xl:p-16 overflow-hidden"
      >
        {/* Resplandores cálidos sutiles */}
        <div
          className="pointer-events-none absolute -top-28 -right-24 w-96 h-96 rounded-full bg-[#D97706]/18 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 w-80 h-80 rounded-full bg-[#B45309]/12 blur-3xl"
          aria-hidden="true"
        />

        {/* Header con LogoDonRodo y badge de ubicación */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <LogoDonRodo variant="dark" size="lg" />
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-900/90 border border-stone-800 text-amber-400 text-xs font-semibold">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>San Juan de Miraflores, Lima</span>
          </div>
        </div>

        {/* Bloque central: etiqueta dorada, título grande y 3 tarjetas horizontales */}
        <div className="relative z-10 my-12 lg:my-0 space-y-8">
          <div>
            <span className="inline-block text-xs font-extrabold uppercase tracking-[0.22em] text-[#D97706] mb-3">
              SABOR CRIOLLO &amp; BRASAS
            </span>
            <h1 className="text-3xl sm:text-4xl xl:text-[2.75rem] font-extrabold tracking-tight leading-[1.12] text-white">
              Gestión de Salón, Cocina y Caja en Tiempo Real
            </h1>
            <p className="mt-4 text-stone-400 text-sm sm:text-base max-w-lg leading-relaxed">
              Plataforma POS de escritorio diseñada para agilizar pedidos por mesa, emitir comandas
              térmicas al instante y auditar el cierre de caja diario y mensual.
            </p>
          </div>

          {/* 3 Tarjetas horizontales con borde sutil */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {FEATURE_CARDS.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.15 + idx * 0.08 }}
                  className="flex items-center gap-3 p-3.5 rounded-xl border border-stone-800 bg-stone-900/60 backdrop-blur-xs"
                >
                  <div className="w-9 h-9 rounded-lg bg-stone-800/90 border border-stone-700/80 flex items-center justify-center shrink-0">
                    <Icon className={`w-4 h-4 ${card.iconColor}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white leading-tight truncate">
                      {card.title}
                    </div>
                    <div className="text-[11px] text-stone-400 leading-tight mt-0.5 truncate">
                      {card.subtitle}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Footer izquierdo */}
        <div className="relative z-10 text-xs text-stone-500 flex items-center justify-between border-t border-stone-800/90 pt-5">
          <span>Restaurante Don Rodo · Tradición y Calidad</span>
          <span>POS 3 Capas · PHP 8 &amp; MySQL</span>
        </div>
      </motion.section>

      {/* Columna Derecha 50%: Formulario de Login sobre bg-[#F5F5F4] */}
      <section className="bg-[#F5F5F4] flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="bg-white rounded-2xl shadow-xl border border-[#E7E5E4] p-8 w-full max-w-md"
        >
          <div className="mb-7">
            <h2 className="text-2xl font-extrabold text-[#1C1917] tracking-tight">
              Iniciar Sesión
            </h2>
            <p className="text-sm text-stone-500 mt-1">
              Ingresa tus credenciales para acceder al sistema POS de Don Rodo.
            </p>
          </div>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="usuario"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Usuario
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="usuario"
                  type="text"
                  autoComplete="username"
                  value={usuario}
                  onChange={(e) => {
                    setUsuario(e.target.value);
                    setSelectedQuick('');
                  }}
                  placeholder="Ej. admin, mesero1, mesero2"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] focus:ring-2 focus:ring-amber-500/20 outline-none text-sm font-medium transition-all"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-bold uppercase tracking-wider text-stone-600 mb-1.5"
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-[#E7E5E4] bg-stone-50 focus:bg-white focus:border-[#D97706] focus:ring-2 focus:ring-amber-500/20 outline-none text-sm font-medium transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 p-1 cursor-pointer"
                  aria-label="Mostrar u ocultar contraseña"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition-colors cursor-pointer"
            >
              {loading ? 'Validando credenciales...' : 'Ingresar al Sistema POS →'}
            </button>
          </form>

          {/* Divisor Acceso Rápido de Prueba */}
          <div className="relative my-7">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-[#E7E5E4]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-[11px] font-bold uppercase tracking-widest text-stone-400">
                ACCESO RÁPIDO DE PRUEBA
              </span>
            </div>
          </div>

          {/* 3 Botones Pill que autocompletan credenciales */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {QUICK_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              const isSelected = selectedQuick === acc.usuario;
              return (
                <button
                  key={acc.usuario}
                  type="button"
                  onClick={() => handleAutocomplete(acc)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50 border-[#D97706] text-[#B45309] shadow-xs'
                      : 'bg-stone-50 border-[#E7E5E4] text-stone-700 hover:bg-amber-50/70 hover:border-amber-300 hover:text-[#B45309]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>{acc.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-center text-[11px] text-stone-400">
            Haz clic en un perfil para autocompletar usuario y clave (<span className="font-mono">1234</span>)
          </p>
        </motion.div>
      </section>
    </div>
  );
}
