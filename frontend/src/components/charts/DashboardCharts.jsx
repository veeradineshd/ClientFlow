import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency } from '../../utils/formatters';

const PIE_COLORS = ['#2563EB', '#6366F1', '#F59E0B', '#10B981', '#EF4444', '#94A3B8'];

function ChartCard({ title, subtitle, children, isEmpty, emptyText = 'No chart data available yet' }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#1E293B]">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {isEmpty ? (
        <div className="h-64 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
          {emptyText}
        </div>
      ) : (
        <div className="h-64 w-full">{children}</div>
      )}
    </div>
  );
}

export function MonthlyRevenueChart({ data = [] }) {
  const hasData = data.length > 0;
  return (
    <ChartCard
      title="Monthly Won Revenue"
      subtitle="Realized revenue from closed-won deals over the last 6 months"
      isEmpty={!hasData}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
          />
          <Tooltip
            formatter={(value) => [formatCurrency(value), 'Won Revenue']}
            contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Bar dataKey="revenue" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function LeadConversionPieChart({ data = [] }) {
  const nonZero = data.filter((d) => d.value > 0);
  return (
    <ChartCard
      title="Lead Status Distribution"
      subtitle="Breakdown of leads across funnel stages"
      isEmpty={nonZero.length === 0}
      emptyText="No leads recorded yet"
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={nonZero}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="46%"
            innerRadius={52}
            outerRadius={82}
            paddingAngle={3}
          >
            {nonZero.map((entry, idx) => (
              <Cell key={entry.status || idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
        </PieChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function SalesPipelineChart({ data = [] }) {
  const hasData = data.some((d) => d.count > 0 || d.value > 0);
  return (
    <ChartCard
      title="Sales Pipeline by Stage"
      subtitle="Total deal value and count across pipeline stages"
      isEmpty={!hasData}
      emptyText="No deals in pipeline yet"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
          />
          <Tooltip
            formatter={(value) => [formatCurrency(value), 'Pipeline Value']}
            contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Bar dataKey="value" fill="#14213D" radius={[6, 6, 0, 0]} maxBarSize={42} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function CustomerGrowthChart({ data = [] }) {
  return (
    <ChartCard
      title="Monthly Customer Growth"
      subtitle="New customer accounts acquired over the last 6 months"
      isEmpty={data.length === 0}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="custGrowthGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }} />
          <Area
            type="monotone"
            dataKey="customers"
            stroke="#10B981"
            strokeWidth={2.5}
            fill="url(#custGrowthGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

export function EmployeePerformanceChart({ data = [] }) {
  return (
    <ChartCard
      title="Employee Revenue Performance"
      subtitle="Closed-won deal revenue by team member"
      isEmpty={data.length === 0}
      emptyText="No deal performance data available yet"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 16, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={95}
            tick={{ fontSize: 11, fill: '#1E293B' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value) => [formatCurrency(value), 'Won Revenue']}
            contentStyle={{ borderRadius: '8px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Bar dataKey="wonRevenue" fill="#6366F1" radius={[0, 6, 6, 0]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
