import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Mail,
  MapPin,
  Phone,
  Plus,
  UserCheck,
} from 'lucide-react';
import { customerService } from '../services/customerService';
import { activityService } from '../services/activityService';
import { formatCurrency, formatDate, formatDateTime } from '../utils/formatters';
import { PageLoader } from '../components/common/Loader';
import ErrorState from '../components/common/ErrorState';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';

export default function CustomerDetails() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activityOpen, setActivityOpen] = useState(false);
  const [actForm, setActForm] = useState({ type: 'call', subject: '', description: '' });
  const [savingAct, setSavingAct] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await customerService.getCustomerById(id);
      setData(res);
    } catch (err) {
      setError(err.friendlyMessage || 'Unable to load customer profile');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleLogActivity = async (e) => {
    e.preventDefault();
    if (!actForm.subject.trim()) {
      toast.error('Please enter an activity subject');
      return;
    }
    setSavingAct(true);
    try {
      await activityService.createActivity({
        ...actForm,
        customer: id,
      });
      toast.success('Activity recorded');
      setActivityOpen(false);
      setActForm({ type: 'call', subject: '', description: '' });
      loadProfile();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to record activity');
    } finally {
      setSavingAct(false);
    }
  };

  if (loading) return <PageLoader label="Loading customer profile..." />;
  if (error) return <ErrorState message={error} onRetry={loadProfile} />;
  if (!data?.customer) return null;

  const { customer, deals = [], tasks = [], activities = [] } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/customers"
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-[#1E293B]">{customer.name}</h1>
              <Badge value={customer.status} />
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              {customer.company || 'Individual Account'} · Added {formatDate(customer.createdAt)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActivityOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <Plus className="w-4 h-4" />
          Log Interaction
        </button>
      </div>

      {/* Customer Info + Deals/Tasks/Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit">
          <h2 className="text-sm font-semibold text-[#1E293B] border-b border-slate-100 pb-3">
            Account Details
          </h2>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2.5 text-slate-600">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{customer.email}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{customer.phone || 'Not provided'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                {customer.company || '—'} {customer.industry ? `(${customer.industry})` : ''}
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-slate-600">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>{customer.address || 'No address recorded'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-600">
              <UserCheck className="w-4 h-4 text-slate-400 shrink-0" />
              <span>Owner: {customer.assignedTo?.name || 'Unassigned'}</span>
            </div>
          </div>

          {customer.notes && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Notes
              </p>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                {customer.notes}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          {/* Associated Deals */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-sm font-semibold text-[#1E293B]">
                  Associated Deals ({deals.length})
                </h2>
              </div>
              <Link to="/deals" className="text-xs font-medium text-[#2563EB] hover:underline">
                Open Pipeline
              </Link>
            </div>
            {deals.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No deals linked to this customer yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {deals.map((d) => (
                  <div key={d._id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[#1E293B]">{d.title}</p>
                      <p className="text-xs text-slate-500">
                        Close target: {formatDate(d.expectedCloseDate)} · Owner: {d.assignedTo?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold text-[#1E293B]">
                        {formatCurrency(d.value)}
                      </span>
                      <Badge value={d.stage} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Related Tasks */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1E293B]">
                Related Tasks ({tasks.length})
              </h2>
              <Link to="/tasks" className="text-xs font-medium text-[#2563EB] hover:underline">
                Manage Tasks
              </Link>
            </div>
            {tasks.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">No tasks associated with this customer.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <div key={t._id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#1E293B]">{t.title}</p>
                      <p className="text-xs text-slate-500">
                        Due {formatDate(t.dueDate)} · {t.assignedTo?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge value={t.priority} />
                      <Badge value={t.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity History */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-semibold text-[#1E293B]">
                Interaction History ({activities.length})
              </h2>
            </div>
            {activities.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No calls, emails, meetings, or notes recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activities.map((a) => (
                  <div key={a._id} className="px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge value={a.type} />
                        <span className="text-sm font-medium text-[#1E293B]">{a.subject}</span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {formatDateTime(a.activityDate)}
                      </span>
                    </div>
                    {a.description && (
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {a.description}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-400 mt-1">
                      Logged by {a.createdBy?.name}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={activityOpen}
        onClose={() => setActivityOpen(false)}
        title="Log Customer Interaction"
        subtitle={`Record a manually entered interaction for ${customer.name}`}
      >
        <form onSubmit={handleLogActivity} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
            <select
              value={actForm.type}
              onChange={(e) => setActForm((prev) => ({ ...prev, type: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="call">Phone Call</option>
              <option value="email">Email</option>
              <option value="meeting">Meeting</option>
              <option value="note">Note</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
            <input
              type="text"
              value={actForm.subject}
              onChange={(e) => setActForm((prev) => ({ ...prev, subject: e.target.value }))}
              placeholder="Q3 renewal discussion"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Details</label>
            <textarea
              rows={3}
              value={actForm.description}
              onChange={(e) => setActForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Summary of conversation and next steps..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActivityOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAct}
              className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg disabled:opacity-60"
            >
              {savingAct ? 'Saving...' : 'Save Activity'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
