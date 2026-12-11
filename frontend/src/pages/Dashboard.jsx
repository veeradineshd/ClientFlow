import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  Clock,
  DollarSign,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { dashboardService } from '../services/dashboardService';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, formatRelativeTime } from '../utils/formatters';
import { SkeletonCards } from '../components/common/Loader';
import ErrorState from '../components/common/ErrorState';
import Badge from '../components/common/Badge';
import KpiCard from '../components/dashboard/KpiCard';
import {
  CustomerGrowthChart,
  EmployeePerformanceChart,
  LeadConversionPieChart,
  MonthlyRevenueChart,
  SalesPipelineChart,
} from '../components/charts/DashboardCharts';

export default function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [revenueData, setRevenueData] = useState({ monthlyRevenue: [], salesPipeline: [] });
  const [leadData, setLeadData] = useState({ leadDistribution: [] });
  const [customerData, setCustomerData] = useState({ customerGrowth: [], employeePerformance: [] });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, revRes, leadRes, custRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getRevenueAnalytics(),
        dashboardService.getLeadAnalytics(),
        dashboardService.getCustomerAnalytics(),
      ]);
      setStats(statsRes);
      setRevenueData(revRes);
      setLeadData(leadRes);
      setCustomerData(custRes);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load dashboard analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B]">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Loading live CRM performance metrics...</p>
        </div>
        <SkeletonCards count={4} />
        <SkeletonCards count={3} />
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Dashboard Unavailable" message={error} onRetry={loadDashboard} />;
  }

  const kpis = stats?.kpis || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time overview of your CRM pipeline, customers, leads, and follow-ups
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/leads"
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Manage Leads
          </Link>
          <Link
            to="/deals"
            className="px-3.5 py-2 text-xs font-medium bg-[#2563EB] hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            View Pipeline
          </Link>
        </div>
      </div>

      {/* KPI Grid (All 7 required metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Won Deal Revenue"
          value={formatCurrency(kpis.wonRevenue)}
          subtitle="Realized closed-won value"
          icon={DollarSign}
          accent="green"
        />
        <KpiCard
          title="Total Customers"
          value={kpis.totalCustomers ?? 0}
          subtitle="Permitted active & inactive"
          icon={Users}
          accent="navy"
        />
        <KpiCard
          title="Total Leads"
          value={kpis.totalLeads ?? 0}
          subtitle={`${kpis.convertedLeads ?? 0} converted to customers`}
          icon={UserPlus}
          accent="blue"
        />
        <KpiCard
          title="Active Deals"
          value={kpis.activeDeals ?? 0}
          subtitle="Open opportunities in pipeline"
          icon={Briefcase}
          accent="indigo"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Converted Leads"
          value={kpis.convertedLeads ?? 0}
          subtitle={
            kpis.totalLeads
              ? `${Math.round((kpis.convertedLeads / kpis.totalLeads) * 100)}% conversion rate`
              : '0% conversion rate'
          }
          icon={TrendingUp}
          accent="green"
        />
        <KpiCard
          title="Pending Tasks"
          value={kpis.pendingTasks ?? 0}
          subtitle="Open & in-progress follow-ups"
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          title="Overdue Tasks"
          value={kpis.overdueTasks ?? 0}
          subtitle="Requires immediate attention"
          icon={AlertTriangle}
          accent="red"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MonthlyRevenueChart data={revenueData.monthlyRevenue} />
        <LeadConversionPieChart data={leadData.leadDistribution} />
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SalesPipelineChart data={revenueData.salesPipeline} />
        <CustomerGrowthChart data={customerData.customerGrowth} />
        <EmployeePerformanceChart data={customerData.employeePerformance} />
      </div>

      {/* Recent lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Customers */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Recent Customers</h3>
            <Link to="/customers" className="text-xs font-medium text-[#2563EB] hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(stats?.recentCustomers || []).length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No customers added yet.</p>
            ) : (
              stats.recentCustomers.map((c) => (
                <Link
                  key={c._id}
                  to={`/customers/${c._id}`}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1E293B] truncate">{c.name}</p>
                    <p className="text-xs text-slate-500 truncate">{c.company || c.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge value={c.status} />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Leads */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Recent Leads</h3>
            <Link to="/leads" className="text-xs font-medium text-[#2563EB] hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(stats?.recentLeads || []).length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No leads created yet.</p>
            ) : (
              stats.recentLeads.map((l) => (
                <div key={l._id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1E293B] truncate">{l.name}</p>
                    <p className="text-xs text-slate-500 truncate">{l.company || l.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge value={l.priority} />
                    <Badge value={l.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Upcoming &amp; Open Tasks</h3>
            <Link to="/tasks" className="text-xs font-medium text-[#2563EB] hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(stats?.upcomingTasks || []).length === 0 ? (
              <div className="p-5 flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                No open tasks right now.
              </div>
            ) : (
              stats.upcomingTasks.map((t) => {
                const isOverdue = new Date(t.dueDate) < new Date();
                return (
                  <div key={t._id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1E293B] truncate">{t.title}</p>
                      <p className={`text-xs mt-0.5 ${isOverdue ? 'text-red-600 font-medium' : 'text-slate-500'}`}>
                        Due {formatDate(t.dueDate)} {isOverdue ? '(Overdue)' : ''}
                      </p>
                    </div>
                    <Badge value={t.priority} />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1E293B]">Recent Interaction History</h3>
            <Link to="/activities" className="text-xs font-medium text-[#2563EB] hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(stats?.recentActivities || []).length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No activities logged yet.</p>
            ) : (
              stats.recentActivities.map((a) => (
                <div key={a._id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1E293B] truncate">{a.subject}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {a.customer?.name || a.lead?.name || 'General'} · by {a.createdBy?.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge value={a.type} />
                    <span className="text-[11px] text-slate-400">
                      {formatRelativeTime(a.activityDate)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
