import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Briefcase,
  Calendar,
  DollarSign,
  GripVertical,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { dealService } from '../services/dealService';
import { customerService } from '../services/customerService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatCurrency, formatDate } from '../utils/formatters';
import Badge from '../components/common/Badge';
import { SkeletonCards } from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import DealFormModal from '../components/deals/DealFormModal';

const STAGES = [
  { key: 'prospecting', label: 'Prospecting', headerColor: 'border-t-slate-400' },
  { key: 'contact', label: 'Contact', headerColor: 'border-t-sky-500' },
  { key: 'proposal', label: 'Proposal', headerColor: 'border-t-indigo-500' },
  { key: 'negotiation', label: 'Negotiation', headerColor: 'border-t-amber-500' },
  { key: 'won', label: 'Won', headerColor: 'border-t-emerald-500' },
  { key: 'lost', label: 'Lost', headerColor: 'border-t-red-500' },
];

export default function Deals() {
  const { isAdminOrManager } = useAuth();
  const [deals, setDeals] = useState([]);
  const [summary, setSummary] = useState({
    wonRevenue: 0,
    activePipelineValue: 0,
    wonCount: 0,
    activeCount: 0,
  });
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewMode, setViewMode] = useState('kanban');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [stageFilter, setStageFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [draggingId, setDraggingId] = useState(null);

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dealService.getDeals({
        limit: 200,
        search: debouncedSearch,
        stage: stageFilter,
      });
      setDeals(data.deals || []);
      setSummary(
        data.summary || { wonRevenue: 0, activePipelineValue: 0, wonCount: 0, activeCount: 0 }
      );
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load deals');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, stageFilter]);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  useEffect(() => {
    customerService
      .getCustomers({ limit: 100 })
      .then((d) => setCustomers(d.customers || []))
      .catch(() => {});

    if (isAdminOrManager) {
      userService
        .getUsers({ limit: 100, isActive: 'true' })
        .then((d) => setEmployees(d.users || []))
        .catch(() => {});
    }
  }, [isAdminOrManager]);

  const dealsByStage = useMemo(() => {
    const map = {};
    STAGES.forEach((s) => {
      map[s.key] = [];
    });
    deals.forEach((deal) => {
      if (map[deal.stage]) {
        map[deal.stage].push(deal);
      }
    });
    return map;
  }, [deals]);

  const handleSaveDeal = async (payload) => {
    try {
      if (editingDeal) {
        await dealService.updateDeal(editingDeal._id, payload);
        toast.success('Deal updated successfully');
      } else {
        await dealService.createDeal(payload);
        toast.success('Deal created successfully');
      }
      fetchDeals();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to save deal');
      throw err;
    }
  };

  const handleStageChange = async (dealId, nextStage) => {
    try {
      await dealService.updateDealStage(dealId, nextStage);
      toast.success(`Deal moved to ${nextStage}`);
      fetchDeals();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update deal stage');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dealService.deleteDeal(deleteTarget._id);
      toast.success('Deal deleted');
      setDeleteTarget(null);
      fetchDeals();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete deal');
    } finally {
      setDeleting(false);
    }
  };

  const visibleStages = stageFilter ? STAGES.filter((s) => s.key === stageFilter) : STAGES;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">Sales Pipeline &amp; Deals</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Drag cards across stages or update stages directly; only Won deals count toward realized revenue
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingDeal(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <Plus className="w-4 h-4" />
          New Deal
        </button>
      </div>

      {/* Revenue summary strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Won Revenue (Realized)</p>
            <p className="text-xl font-bold text-emerald-600 mt-1">
              {formatCurrency(summary.wonRevenue)}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Active Pipeline Value</p>
            <p className="text-xl font-bold text-[#1E293B] mt-1">
              {formatCurrency(summary.activePipelineValue)}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-blue-50 text-[#2563EB]">
            <Briefcase className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Open / Won Deals</p>
            <p className="text-xl font-bold text-[#1E293B] mt-1">
              {summary.activeCount} open · {summary.wonCount} won
            </p>
          </div>
        </div>
      </div>

      {/* Filters & View Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search deal title..."
              className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="">All Stages</option>
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 p-1 bg-slate-50 self-start">
          <button
            type="button"
            onClick={() => setViewMode('kanban')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'kanban'
                ? 'bg-white text-[#14213D] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Kanban
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              viewMode === 'table'
                ? 'bg-white text-[#14213D] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            Table
          </button>
        </div>
      </div>

      {loading ? (
        <SkeletonCards count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDeals} />
      ) : deals.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No deals found"
          description="Create a deal linked to a customer to start tracking your sales pipeline."
          actionLabel="Create Deal"
          onAction={() => {
            setEditingDeal(null);
            setFormOpen(true);
          }}
        />
      ) : viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-flow-col auto-cols-[minmax(280px,1fr)] gap-4">
            {visibleStages.map((stage) => {
              const stageDeals = dealsByStage[stage.key] || [];
              const stageTotal = stageDeals.reduce((acc, d) => acc + (d.value || 0), 0);

              return (
                <div
                  key={stage.key}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggingId) {
                      const movedDeal = deals.find((d) => d._id === draggingId);
                      if (movedDeal && movedDeal.stage !== stage.key) {
                        handleStageChange(draggingId, stage.key);
                      }
                      setDraggingId(null);
                    }
                  }}
                  className={`bg-slate-100/80 border border-slate-200 border-t-4 ${stage.headerColor} rounded-xl p-3 flex flex-col min-h-[420px]`}
                >
                  <div className="flex items-center justify-between px-1 pb-3 border-b border-slate-200/80">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1E293B]">
                        {stage.label}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({stageDeals.length})
                        </span>
                      </h3>
                      <p className="text-xs font-medium text-slate-500">
                        {formatCurrency(stageTotal)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 mt-3 flex-1">
                    {stageDeals.map((deal) => (
                      <div
                        key={deal._id}
                        draggable
                        onDragStart={() => setDraggingId(deal._id)}
                        onDragEnd={() => setDraggingId(null)}
                        className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-xs hover:shadow-sm transition-shadow cursor-grab active:cursor-grabbing space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-1.5 min-w-0">
                            <GripVertical className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#1E293B] leading-snug">
                                {deal.title}
                              </p>
                              <p className="text-xs text-slate-500 truncate mt-0.5">
                                {deal.customer?.company || deal.customer?.name}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDeal(deal);
                                setFormOpen(true);
                              }}
                              className="p-1 rounded text-slate-400 hover:text-[#14213D] hover:bg-slate-100"
                              title="Edit deal"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(deal)}
                              className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                              title="Delete deal"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#14213D]">
                            {formatCurrency(deal.value)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Calendar className="w-3 h-3" />
                            {formatDate(deal.expectedCloseDate, 'MMM dd')}
                          </span>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <span className="text-[11px] text-slate-500 truncate">
                            {deal.assignedTo?.name}
                          </span>
                          <select
                            value={deal.stage}
                            onChange={(e) => handleStageChange(deal._id, e.target.value)}
                            aria-label={`Change stage for ${deal.title}`}
                            className="px-2 py-1 text-[11px] font-medium border border-slate-200 rounded bg-slate-50 text-slate-700"
                          >
                            {STAGES.map((s) => (
                              <option key={s.key} value={s.key}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Deal</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Value</th>
                  <th className="px-5 py-3.5">Stage</th>
                  <th className="px-5 py-3.5">Expected Close</th>
                  <th className="px-5 py-3.5">Owner</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {deals.map((deal) => (
                  <tr key={deal._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-medium text-[#1E293B]">{deal.title}</td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {deal.customer?.name} {deal.customer?.company ? `(${deal.customer.company})` : ''}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-[#14213D]">
                      {formatCurrency(deal.value)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge value={deal.stage} />
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {formatDate(deal.expectedCloseDate)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{deal.assignedTo?.name}</td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDeal(deal);
                          setFormOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#14213D] hover:bg-slate-100"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(deal)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <DealFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveDeal}
        initialData={editingDeal}
        customers={customers}
        employees={employees}
        canAssign={isAdminOrManager}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Deal"
        message={`Delete deal "${deleteTarget?.title}"?`}
        confirmText="Delete Deal"
        loading={deleting}
      />
    </div>
  );
}
