import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

export const formatCurrency = (value = 0) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (dateValue, pattern = 'MMM dd, yyyy') => {
  if (!dateValue) return '—';
  const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
  if (!isValid(date)) return '—';
  return format(date, pattern);
};

export const formatDateTime = (dateValue) => {
  return formatDate(dateValue, 'MMM dd, yyyy · h:mm a');
};

export const formatRelativeTime = (dateValue) => {
  if (!dateValue) return '';
  const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
  if (!isValid(date)) return '';
  return formatDistanceToNow(date, { addSuffix: true });
};

export const toInputDate = (dateValue) => {
  if (!dateValue) return '';
  const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
  if (!isValid(date)) return '';
  return format(date, 'yyyy-MM-dd');
};

export const exportToCsv = (filename, headers, rows) => {
  const escapeCell = (cell) => {
    const str = cell === null || cell === undefined ? '' : String(cell);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
