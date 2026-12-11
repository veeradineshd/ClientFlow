import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Filter } from 'lucide-react';
import { reportService } from '../services/reportService';
import { exportToCsv, formatCurrency, formatDate } from '../utils/formatters';
import Badge from '../components/common/Badge';
import { SkeletonCards } from '../components/common/Loader';
import ErrorState from '../components/common/ErrorState';

const PRESETS = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: 'month', label: 'This Month' },
  { key: 'custom', label: 'Custom Range' },
];

export default function Reports() {
  const [preset, setPreset] = useState('30d');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [activeTab, setActiveTab] = useState('sales');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [salesReport, setSalesReport] = useState(null);
  const [leadsReport, setLeadsReport] = useState(null);
  const [employeesReport, setEmployeesReport] = useState(null);

  const loadReports = useCallback(async () => {
    if (preset === 'custom' && (!startDate || !endDate)) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params =
        preset === 'custom' ? { preset, startDate, endDate } : { preset };
      const [sales, leads, employees] = await Promise.all([
        reportService.getSalesReport(params),
        reportService.getLeadsReport(params),
        reportService.getEmployeesReport(params),
      ]);
      setSalesReport(sales);
      setLeadsReport(leads);
      setEmployeesReport(employees);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to generate reports');
    } finally {
      setLoading(false);
    }
  }, [preset, startDate, endDate]);

  useEffect(() => {
    if (preset !== 'custom') {
      loadReports();
    }
  }, [preset, loadReports]);

  const handleExportCsv = () => {
    if (activeTab === 'sales' && salesReport?.deals) {
      exportToCsv(
        `clientflow-sales-report-${preset}.csv`,
        ['Deal Title', 'Customer', 'Value (USD)', 'Stage', 'Owner', 'Expected Close'],
        salesReport.deals.map((d) => [
          d.title,
          d.customer?.name || '',
          d.value,
          d.stage,
          d.assignedTo?.name || '',
          formatDate(d.expectedCloseDate),
        ])
      );
      toast.success('Sales report exported to CSV');
    } else if (activeTab === 'leads' && leadsReport?.leads) {
      exportToCsv(
        `clientflow-leads-report-${preset}.csv`,
        ['Lead Name', 'Email', 'Company', 'Source', 'Status', 'Priority', 'Owner', 'Created'],
        leadsReport.leads.map((l) => [
          l.name,
          l.email,
          l.company,
          l.source,
          l.status,
          l.priority,
          l.assignedTo?.name || '',
          formatDate(l.createdAt),
        ])
      );
      toast.success('Lead report exported to CSV');
    } else if (activeTab === 'employees' && employeesReport?.employees) {
      exportToCsv(
        `clientflow-employee-productivity-${preset}.csv`,
        [
          'Employee',
          'Email',
          'Role',
          'Customers Added',
          'Leads Assigned',
          'Leads Converted',
          'Won Deals',
          'Won Revenue (USD)',
          'Completed Tasks',
        ],
        employeesReport.employees.map((e) => [
          e.name,
          e.email,
          e.role,
          e.customersAdded,
          e.leadsAssigned,
          e.leadsConverted,
          e.wonDeals,
          e.wonRevenue,
          e.completedTasks,
        ])
      );
      toast.success('Employee productivity report exported to CSV');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">
            Business Reports &amp; Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Backend-validated sales, lead conversion, customer growth, and team productivity reports
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={loading || Boolean(error)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#14213D] hover:bg-slate-800 text-white text-sm font-medium rounded-lg disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Date Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 mr-1" />
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setPreset(p.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                preset === p.key
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              onClick={loadReports}
              className="px-3 py-1.5 bg-[#14213D] text-white text-xs font-medium rounded-lg"
            >
              Apply
            </button>
          </div>
        )}
      </div>

      {/* Report Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { key: 'sales', label: 'Sales & Deal Performance' },
          { key: 'leads', label: 'Lead Conversion & Growth' },
          { key: 'employees', label: 'Employee Productivity' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-[#2563EB] text-[#2563EB]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonCards count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadReports} />
      ) : activeTab === 'sales' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase">Won Revenue</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                {formatCurrency(salesReport?.summary?.wonRevenue)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase">Open Pipeline</p>
              <p className="text-2xl font-bold text-[#1E293B] mt-1">
                {formatCurrency(salesReport?.summary?.pipelineValue)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase">Deals Created</p>
              <p className="text-2xl font-bold text-[#1E293B] mt-1">
                {salesReport?.summary?.totalDeals ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase">Win Rate (Closed)</p>
              <p className="text-2xl font-bold text-[#2563EB] mt-1">
                {salesReport?.summary?.winRate ?? 0}%
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#1E293B] mb-4">
              Deal Value by Stage (Selected Period)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesReport?.stageBreakdown || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                  <Bar dataKey="value" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <th className="px-5 py-3">Deal</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Value</th>
                    <th className="px-5 py-3">Stage</th>
                    <th className="px-5 py-3">Owner</th>
                    <th className="px-5 py-3">Expected Close</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {(salesReport?.deals || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-xs text-slate-500">
                        No deals found in this date range.
                      </td>
                    </tr>
                  ) : (
                    salesReport.deals.map((d) => (
                      <tr key={d._id}>
                        <td className="px-5 py-3 font-medium text-[#1E293B]">{d.title}</td>
                        <td className="px-5 py-3 text-slate-600">{d.customer?.name || '—'}</td>
                        <td className="px-5 py-3 font-semibold">{formatCurrency(d.value)}</td>
                        <td className="px-5 py-3">
                          <Badge value={d.stage} />
                        </td>
                        <td className="px-5 py-3 text-slate-600">{d.assignedTo?.name}</td>
                        <td className="px-5 py-3 text-slate-500">
                          {formatDate(d.expectedCloseDate)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === 'leads' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase">Leads Captured</p>
              <p className="text-2xl font-bold text-[#1E293B] mt-1">
                {leadsReport?.summary?.totalLeads ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase">Converted Leads</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                {leadsReport?.summary?.convertedCount ?? 0}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase">Conversion Rate</p>
              <p className="text-2xl font-bold text-[#2563EB] mt-1">
                {leadsReport?.summary?.conversionRate ?? 0}%
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500 uppercase">New Customers Added</p>
              <p className="text-2xl font-bold text-[#14213D] mt-1">
                {leadsReport?.summary?.newCustomersCount ?? 0}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <th className="px-5 py-3">Lead</th>
                    <th className="px-5 py-3">Company</th>
                    <th className="px-5 py-3">Source</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Owner</th>
                    <th className="px-5 py-3">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {(leadsReport?.leads || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-xs text-slate-500">
                        No leads found in this date range.
                      </td>
                    </tr>
                  ) : (
                    leadsReport.leads.map((l) => (
                      <tr key={l._id}>
                        <td className="px-5 py-3 font-medium text-[#1E293B]">{l.name}</td>
                        <td className="px-5 py-3 text-slate-600">{l.company || '—'}</td>
                        <td className="px-5 py-3 text-slate-600 capitalize">{l.source}</td>
                        <td className="px-5 py-3">
                          <Badge value={l.status} />
                        </td>
                        <td className="px-5 py-3 text-slate-600">{l.assignedTo?.name}</td>
                        <td className="px-5 py-3 text-slate-500">{formatDate(l.createdAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Customers</th>
                  <th className="px-5 py-3">Leads (Conv.)</th>
                  <th className="px-5 py-3">Won Deals</th>
                  <th className="px-5 py-3">Won Revenue</th>
                  <th className="px-5 py-3">Tasks Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {(employeesReport?.employees || []).map((emp) => (
                  <tr key={emp._id}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-[#1E293B]">{emp.name}</p>
                      <p className="text-xs text-slate-500">{emp.email}</p>
                    </td>
                    <td className="px-5 py-3">
                      <Badge value={emp.role} />
                    </td>
                    <td className="px-5 py-3">{emp.customersAdded}</td>
                    <td className="px-5 py-3">
                      {emp.leadsAssigned} ({emp.leadsConverted})
                    </td>
                    <td className="px-5 py-3">{emp.wonDeals}</td>
                    <td className="px-5 py-3 font-semibold text-emerald-600">
                      {formatCurrency(emp.wonRevenue)}
                    </td>
                    <td className="px-5 py-3">
                      {emp.completedTasks} / {emp.totalTasks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
