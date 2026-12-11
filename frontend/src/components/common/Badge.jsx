const VARIANT_MAP = {
  // General statuses
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',

  // Lead statuses
  new: 'bg-blue-50 text-blue-700 border-blue-200',
  contacted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  qualified: 'bg-amber-50 text-amber-700 border-amber-200',
  converted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  lost: 'bg-red-50 text-red-700 border-red-200',
  disqualified: 'bg-slate-100 text-slate-600 border-slate-200',

  // Deal stages
  prospecting: 'bg-slate-100 text-slate-700 border-slate-200',
  contact: 'bg-sky-50 text-sky-700 border-sky-200',
  proposal: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  negotiation: 'bg-amber-50 text-amber-700 border-amber-200',
  won: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Priorities
  low: 'bg-slate-100 text-slate-600 border-slate-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  high: 'bg-red-50 text-red-700 border-red-200',

  // Task statuses
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'in-progress': 'bg-blue-50 text-blue-700 border-blue-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Roles
  admin: 'bg-[#14213D]/10 text-[#14213D] border-[#14213D]/20',
  manager: 'bg-blue-50 text-blue-700 border-blue-200',
  sales: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // Activity types
  call: 'bg-blue-50 text-blue-700 border-blue-200',
  email: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  meeting: 'bg-amber-50 text-amber-700 border-amber-200',
  note: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function Badge({ value, label, className = '' }) {
  const key = String(value || '').toLowerCase();
  const style = VARIANT_MAP[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const text = label || String(value || '').replace(/-/g, ' ');

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize whitespace-nowrap ${style} ${className}`}
    >
      {text}
    </span>
  );
}
