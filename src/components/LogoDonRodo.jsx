import { useState } from 'react';

export default function LogoDonRodo({ variant = 'dark', size = 'md' }) {
  const [imgError, setImgError] = useState(false);
  const isDark = variant === 'dark';
  const iconSize = size === 'lg' ? 'w-12 h-12' : size === 'sm' ? 'w-8 h-8' : 'w-10 h-10';
  const titleClass =
    size === 'lg'
      ? 'text-2xl tracking-tight'
      : size === 'sm'
        ? 'text-base tracking-tight'
        : 'text-lg tracking-tight';
  const subClass = size === 'lg' ? 'text-xs' : 'text-[11px]';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${iconSize} rounded-xl border border-amber-500/45 flex items-center justify-center shrink-0 overflow-hidden ${
          imgError ? 'bg-amber-600/15' : 'bg-white p-1 shadow-xs'
        }`}
      >
        {!imgError ? (
          <img
            src="/logo-donrodo.png"
            alt="Logo Don Rodo"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain"
          />
        ) : (
          <svg
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-3/4 h-3/4"
            aria-hidden="true"
          >
            <path
              d="M24 6C24 6 28.8 10.6 28.8 14.3C28.8 16.9 26.7 19 24 19C21.3 19 19.2 16.9 19.2 14.3C19.2 12.6 20.1 10.9 21.3 9.7C21.2 11.4 22.4 12.4 23.4 11.6C24.2 10.9 24.4 8.5 24 6Z"
              fill="#D97706"
            />
            <path
              d="M9 34C9 25.7157 15.7157 19 24 19C32.2843 19 39 25.7157 39 34H9Z"
              fill="#D97706"
              fillOpacity="0.22"
              stroke="#D97706"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M15.5 28.5C17 25.5 19.8 23.5 23 23"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M6 38H42"
              stroke="#D97706"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>
      <div className="leading-none">
        <div
          className={`font-extrabold ${titleClass} ${
            isDark ? 'text-white' : 'text-[#1C1917]'
          }`}
        >
          DON RODO
        </div>
        <div
          className={`${subClass} font-semibold uppercase tracking-widest mt-1 ${
            isDark ? 'text-amber-400' : 'text-[#B45309]'
          }`}
        >
          POS &amp; Comandas
        </div>
      </div>
    </div>
  );
}
