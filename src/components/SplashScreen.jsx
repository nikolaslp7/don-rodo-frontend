import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

function ChefFallbackSvg() {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-24 h-24"
      aria-label="Restaurante Don Rodo"
    >
      {/* Gorro de chef estilizado */}
      <path
        d="M22 36C15.5 36 12 31.5 12 26.5C12 21.5 16 18 20.8 18C22.4 12.6 28 9 35 9C37.1 9 39.1 9.4 40.9 10.2C42.9 9.4 45.1 9 47.5 9C54 9 59.3 12.8 60.8 18.1C65.2 18.6 68.5 22 68.5 26.5C68.5 31.5 64.5 36 58.5 36H22Z"
        fill="#D97706"
        fillOpacity="0.18"
        stroke="#D97706"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect
        x="22"
        y="36"
        width="36"
        height="13"
        rx="2"
        fill="#1C1917"
        stroke="#D97706"
        strokeWidth="3"
      />
      {/* Bigote / emblema chef */}
      <path
        d="M26 60C30.5 55.5 36 55.5 40 59.5C44 55.5 49.5 55.5 54 60C50.5 63.5 44.5 64 40 61.5C35.5 64 29.5 63.5 26 60Z"
        fill="#D97706"
      />
      <path
        d="M28 69H52"
        stroke="#F59E0B"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

export default function SplashScreen({ onComplete }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete?.();
    }, 2200);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      key="donrodo-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeInOut' } }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1C1917] text-white overflow-hidden select-none"
    >
      {/* Resplandor cálido de fondo */}
      <motion.div
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 0.35, scale: 1.15 }}
        transition={{ duration: 1.6, ease: 'easeOut' }}
        className="pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-[#D97706] blur-[120px]"
        aria-hidden="true"
      />

      {/* Contenedor central con anillo dorado animado + logo */}
      <motion.div
        initial={{ opacity: 0, scale: 0.72 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col items-center"
      >
        <div className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center">
          {/* Anillo exterior pulsante */}
          <motion.div
            animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.75, 0.35] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 rounded-full border border-[#D97706]/40"
          />

          {/* Anillo dorado giratorio (#D97706) */}
          <motion.svg
            viewBox="0 0 220 220"
            className="absolute inset-0 w-full h-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
            aria-hidden="true"
          >
            <circle
              cx="110"
              cy="110"
              r="102"
              fill="none"
              stroke="rgba(217, 119, 6, 0.18)"
              strokeWidth="3.5"
            />
            <circle
              cx="110"
              cy="110"
              r="102"
              fill="none"
              stroke="#D97706"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray="190 460"
            />
          </motion.svg>

          {/* Medallón del Logo */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.12, ease: 'easeOut' }}
            className={`relative z-10 w-40 h-40 sm:w-44 sm:h-44 rounded-full flex items-center justify-center shadow-2xl border-2 border-[#D97706]/60 overflow-hidden ${
              imgError ? 'bg-stone-900' : 'bg-white p-3.5'
            }`}
          >
            {!imgError ? (
              <img
                src="/logo-donrodo.png"
                alt="Restaurante Don Rodo"
                onError={() => setImgError(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <ChefFallbackSvg />
            )}
          </motion.div>
        </div>

        {/* Texto de marca animado */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.35 }}
          className="mt-7 text-center"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#D97706]">
            Sabor Criollo &amp; Brasas
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            RESTAURANTE DON RODO
          </h1>
          <p className="mt-1 text-xs text-stone-400">
            Sistema POS · Salón, Comandas y Cierre de Caja
          </p>
        </motion.div>

        {/* Barra de carga sutil de 2.2s */}
        <div className="mt-6 w-44 h-1 rounded-full bg-stone-800 overflow-hidden">
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 2.05, ease: 'easeInOut' }}
            className="h-full bg-gradient-to-r from-[#B45309] via-[#D97706] to-amber-400 rounded-full"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
