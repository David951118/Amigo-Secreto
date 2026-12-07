const money = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export const formatMoney = (n: number) => money.format(n);

export function formatBudget(min: number, max: number) {
  if (min === max) return formatMoney(max);
  if (min === 0) return `Hasta ${formatMoney(max)}`;
  return `${formatMoney(min)} a ${formatMoney(max)}`;
}

export function formatDate(date: string) {
  const text = new Date(`${date}T12:00:00`).toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatTime(time: string) {
  return new Date(`2000-01-01T${time}:00`).toLocaleTimeString('es-CO', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const today = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
