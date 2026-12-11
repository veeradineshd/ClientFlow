import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRightLeft,
  ExternalLink,
  History,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { leadService } from '../services/leadService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatDate, formatDateTime } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import { SkeletonTable } from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Modal from '../components/common/Modal';
import LeadFormModal from '../components/leads/LeadFormModal';

export default function Leads() {
  const { isAdminOrManager } = useAuth();
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [convertTarget, setConvertTarget] = useState(null);
  const [historyLead, setHistoryLead] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await leadService.getLeads({
        page,
        limit: 10,
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
      });
      setLeads(data.leads || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, priorityFilter]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  useEffect(() => {
    if (!isAdminOrManager) return;
    userService
      .getUsers({ limit: 100, isActive: 'true' })
      .then((data) => setEmployees(data.users || []))
      .catch(() => {});
  }, [isAdminOrManager]);

  const handleSaveLead = async (payload) => {
    try {
      if (editingLead) {
        await leadService.updateLead(editingLead._id, payload);
        toast.success('Lead updated successfully');
      } else {
        await leadService.createLead(payload);
        toast.success('Lead created successfully');
      }
      fetchLeads();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to save lead');
      throw err;
    }
  };

  const handleStatusChange = async (leadId, newStatus) => {
    try {
      await leadService.updateLeadStatus(leadId, newStatus);
      toast.success(`Status updated to ${newStatus}`);
      fetchLeads();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update lead status');
    }
  };

  const handleConvert = async () => {
    if (!convertTarget) return;
    setActionLoading(true);
    try {
      const res = await leadService.convertLead(convertTarget._id);
      toast.success(`Converted "${res.customer.name}" to a Customer!`);
      setConvertTarget(null);
      fetchLeads();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to convert lead');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setActionLoading(true);
    try {
      await leadService.deleteLead(deleteTarget._id);
      toast.success('Lead deleted');
      setDeleteTarget(null);
      fetchLeads();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete lead');
    } finally {
      setActionLoading(false);
    }
  };

  const openHistory = async (leadId) => {
    try {
      const data = await leadService.getLeadById(leadId);
      setHistoryLead(data.lead);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to load lead history');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">Leads</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track inbound prospects, qualification stages, and convert qualified leads into customers
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingLead(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Lead
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search leads by name, email, or company..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="converted">Converted</option>
          <option value="lost">Lost</option>
          <option value="disqualified">Disqualified</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Priorities</option>
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>
      </div>

      {loading ? (
        <SkeletonTable rows={6} cols={7} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchLeads} />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={UserPlus}
          title="No leads found"
          description="Capture new sales leads or adjust your status/priority filters."
          actionLabel="Add Lead"
          onAction={() => {
            setEditingLead(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Lead</th>
                  <th className="px-5 py-3.5">Company &amp; Source</th>
                  <th className="px-5 py-3.5">Priority</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Owner</th>
                  <th className="px-5 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {leads.map((lead) => {
                  const isConverted = lead.status === 'converted';
                  const canConvert = ['new', 'contacted', 'qualified'].includes(lead.status);
                  return (
                    <tr key={lead._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#1E293B]">{lead.name}</p>
                        <p className="text-xs text-slate-500">{lead.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="text-slate-700">{lead.company || '—'}</p>
                        <p className="text-xs text-slate-400 capitalize">{lead.source}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge value={lead.priority} />
                      </td>
                      <td className="px-5 py-3.5">
                        {isConverted ? (
                          <div className="flex items-center gap-2">
                            <Badge value="converted" />
                            {lead.convertedCustomer && (
                              <Link
                                to={`/customers/${lead.convertedCustomer._id || lead.convertedCustomer}`}
                                className="text-xs text-[#2563EB] hover:underline inline-flex items-center gap-1"
                              >
                                Customer <ExternalLink className="w-3 h-3" />
                              </Link>
                            )}
                          </div>
                        ) : (
                          <select
                            value={lead.status}
                            onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                            className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-[#2563EB]"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="qualified">Qualified</option>
                            <option value="lost">Lost</option>
                            <option value="disqualified">Disqualified</option>
                          </select>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {lead.assignedTo?.name || 'Unassigned'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                        {formatDate(lead.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {canConvert && (
                            <button
                              type="button"
                              onClick={() => setConvertTarget(lead)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 mr-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                              title="Convert lead to customer"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              Convert
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openHistory(lead._id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                            title="Status history"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLead(lead);
                              setFormOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#14213D] hover:bg-slate-100"
                            title="Edit lead"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(lead)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                            title="Delete lead"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <LeadFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveLead}
        initialData={editingLead}
        employees={employees}
        canAssign={isAdminOrManager}
      />

      <ConfirmDialog
        isOpen={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        onConfirm={handleConvert}
        title="Convert Lead to Customer"
        message={`Convert "${convertTarget?.name}" (${convertTarget?.company || convertTarget?.email}) into an active Customer record?`}
        confirmText="Convert to Customer"
        variant="primary"
        loading={actionLoading}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Lead"
        message={`Are you sure you want to delete lead "${deleteTarget?.name}"?`}
        confirmText="Delete Lead"
        loading={actionLoading}
      />

      <Modal
        isOpen={Boolean(historyLead)}
        onClose={() => setHistoryLead(null)}
        title="Lead Status History"
        subtitle={historyLead ? `${historyLead.name} · ${historyLead.company || historyLead.email}` : ''}
      >
        {historyLead?.statusHistory?.length ? (
          <div className="space-y-3">
            {historyLead.statusHistory.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200"
              >
                <div className="flex items-center gap-2.5">
                  <Badge value={item.status} />
                  <span className="text-xs text-slate-600">
                    by {item.changedBy?.name || 'System'}
                  </span>
                </div>
                <span className="text-xs text-slate-400">{formatDateTime(item.changedAt)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No status transitions recorded.</p>
        )}
      </Modal>
    </div>
  );
}
