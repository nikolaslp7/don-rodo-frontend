export function formatCurrency(value) {
  const num = Number(value) || 0;
  return `S/ ${num.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getLimaDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function getLimaMonthString(date = new Date()) {
  return getLimaDateString(date).slice(0, 7);
}

export function formatFechaDisplay(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export function formatHoraDisplay(timeStr) {
  if (!timeStr) return '—';
  return timeStr.slice(0, 5);
}

export function formatMesNombre(mesStr) {
  if (!mesStr || !mesStr.includes('-')) return mesStr || '';
  const [year, month] = mesStr.split('-').map(Number);
  const date = new Date(year, month - 1, 1);
  const formatted = new Intl.DateTimeFormat('es-PE', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export const MESAS_LISTA = Array.from({ length: 10 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return `Mesa ${num}`;
});

export const TIPOS_INCIDENCIA = [
  'Plato devuelto por cliente',
  'Error de digitación',
  'Demora en cocina',
  'Cambio de mesa',
  'Cortesía autorizada',
];
