export const formatInr = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export const formatInrCompact = (amount) => {
  const inr = Number(amount) || 0;
  if (inr >= 1e7) {
    return `₹${(inr / 1e7).toFixed(2)} Cr`;
  }
  if (inr >= 1e5) {
    return `₹${(inr / 1e5).toFixed(2)} L`;
  }
  return formatInr(inr);
};

export const formatNumber = (num) =>
  new Intl.NumberFormat('en-IN').format(Number(num) || 0);

export const formatDate = (dateStr) => {
  if (!dateStr) return 'Pending';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getStatusBadgeClass = (status = '') => {
  const slug = status.toLowerCase().replace(/\s+/g, '-');
  if (['available', 'cleared', 'accepted', 'completed'].includes(slug)) return 'badge badge-available';
  if (['under-negotiation', 'countered', 'processing', 'in-progress', 'active'].includes(slug))
    return 'badge badge-negotiation';
  if (['pending', 'draft', 'contracted'].includes(slug)) return 'badge badge-pending';
  if (['beached'].includes(slug)) return 'badge badge-beached';
  if (['rejected', 'withdrawn', 'disputed', 'cancelled'].includes(slug)) return 'badge badge-rejected';
  return 'badge badge-copper';
};
