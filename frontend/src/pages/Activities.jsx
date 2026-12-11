import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Activity as ActivityIcon,
  Calendar,
  FileText,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { activityService } from '../services/activityService';
import { customerService } from '../services/customerService';
import { leadService } from '../services/leadService';
import { useDebounce } from '../hooks/useDebounce';
import { formatDateTime } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import { SkeletonTable } from '../components/common/Loader';

const typeIcons = {
  call: Phone,
  email: Mail,
  meeting: Users,
  note: FileText,
};

export default function Activities() {
  const [activities, setActivities] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    type: 'call',
    subject: '',
    description: '',
    customer: '',
    lead: '',
    activityDate: '',
  });
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await activityService.getActivities({
        page,
        limit: 15,
        type: typeFilter,
        search: debouncedSearch,
      });
      setActivities(data.activities || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load activities');
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter, debouncedSearch]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  useEffect(() => {
    customerService
      .getCustomers({ limit: 100 })
      .then((d) => setCustomers(d.customers || []))
      .catch(() => {});
    leadService
      .getLeads({ limit: 100 })
      .then((d) => setLeads(d.leads || []))
      .catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) {
      toast.error('Please enter an activity subject');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        subject: form.subject,
        description: form.description,
        customer: form.customer || null,
        lead: form.lead || null,
        ...(form.activityDate ? { activityDate: form.activityDate } : {}),
      };
      await activityService.createActivity(payload);
      toast.success('Interaction history recorded');
      setModalOpen(false);
      setForm({
        type: 'call',
        subject: '',
        description: '',
        customer: '',
        lead: '',
        activityDate: '',
      });
      fetchActivities();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to record activity');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await activityService.deleteActivity(deleteTarget._id);
      toast.success('Activity deleted');
      setDeleteTarget(null);
      fetchActivities();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete activity');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">
            Customer &amp; Lead Activities
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Chronological log of manually recorded phone calls, emails, meetings, and notes
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Log Activity
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search subject or notes..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Activity Types</option>
          <option value="call">Calls</option>
          <option value="email">Emails</option>
          <option value="meeting">Meetings</option>
          <option value="note">Notes</option>
        </select>
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchActivities} />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activities recorded"
          description="Log phone calls, emails, meetings, or internal notes to maintain complete interaction history."
          actionLabel="Log Activity"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="divide-y divide-slate-100">
            {activities.map((act) => {
              const Icon = typeIcons[act.type] || ActivityIcon;
              return (
                <div key={act._id} className="p-5 flex items-start justify-between gap-4 hover:bg-slate-50/70">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="p-2.5 rounded-lg bg-slate-100 text-[#14213D] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge value={act.type} />
                        <h3 className="text-sm font-semibold text-[#1E293B]">{act.subject}</h3>
                      </div>
                      {act.description && (
                        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                          {act.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateTime(act.activityDate)}
                        </span>
                        <span>Logged by {act.createdBy?.name}</span>
                        {act.customer && <span>Customer: {act.customer.name}</span>}
                        {act.lead && <span>Lead: {act.lead.name}</span>}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(act)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                    title="Delete activity"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Interaction Activity"
        subtitle="Record manually entered interaction details (no external email/call is sent)"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Type *</label>
              <select
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="call">Phone Call</option>
                <option value="email">Email</option>
                <option value="meeting">Meeting</option>
                <option value="note">Note</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Activity Date
              </label>
              <input
                type="datetime-local"
                value={form.activityDate}
                onChange={(e) => setForm((p) => ({ ...p, activityDate: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
              placeholder="Pricing negotiation call"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Customer (Optional)
              </label>
              <select
                value={form.customer}
                onChange={(e) => setForm((p) => ({ ...p, customer: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">None</option>
                {customers.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lead (Optional)
              </label>
              <select
                value={form.lead}
                onChange={(e) => setForm((p) => ({ ...p, lead: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">None</option>
                {leads.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Discussion highlights and follow-up actions..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg disabled:opacity-60"
            >
              {saving ? 'Recording...' : 'Record Activity'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Activity"
        message={`Delete activity "${deleteTarget?.subject}"?`}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  );
}
