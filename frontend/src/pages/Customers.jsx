import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { customerService } from '../services/customerService';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatDate } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Pagination from '../components/common/Pagination';
import { SkeletonTable } from '../components/common/Loader';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import CustomerFormModal from '../components/customers/CustomerFormModal';

export default function Customers() {
  const { isAdminOrManager } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('');
  const [assignedFilter, setAssignedFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await customerService.getCustomers({
        page,
        limit: 10,
        search: debouncedSearch,
        status: statusFilter,
        assignedTo: assignedFilter,
      });
      setCustomers(data.customers || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, assignedFilter]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  useEffect(() => {
    if (!isAdminOrManager) return;
    userService
      .getUsers({ limit: 100, isActive: 'true' })
      .then((data) => setEmployees(data.users || []))
      .catch(() => {});
  }, [isAdminOrManager]);

  const handleSaveCustomer = async (payload) => {
    try {
      if (editingCustomer) {
        await customerService.updateCustomer(editingCustomer._id, payload);
        toast.success('Customer updated successfully');
      } else {
        await customerService.createCustomer(payload);
        toast.success('Customer created successfully');
      }
      fetchCustomers();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to save customer');
      throw err;
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await customerService.deleteCustomer(deleteTarget._id);
      toast.success('Customer deleted');
      setDeleteTarget(null);
      fetchCustomers();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete customer');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">Customers</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage customer accounts, assigned owners, and interaction history
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingCustomer(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {/* Filters Bar */}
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
            placeholder="Search by customer name, email, or company..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>

        {isAdminOrManager && (
          <select
            value={assignedFilter}
            onChange={(e) => {
              setAssignedFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
          >
            <option value="">All Employees</option>
            {employees.map((emp) => (
              <option key={emp._id} value={emp._id}>
                {emp.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <SkeletonTable rows={6} cols={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchCustomers} />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description="Add your first customer or clear active filters to view accounts."
          actionLabel="Add Customer"
          onAction={() => {
            setEditingCustomer(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Customer Name</th>
                  <th className="px-5 py-3.5">Company</th>
                  <th className="px-5 py-3.5">Email</th>
                  <th className="px-5 py-3.5">Phone</th>
                  <th className="px-5 py-3.5">Assigned Employee</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Created Date</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {customers.map((customer) => (
                  <tr key={customer._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#1E293B]">
                      <Link
                        to={`/customers/${customer._id}`}
                        className="hover:text-[#2563EB] transition-colors"
                      >
                        {customer.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{customer.company || '—'}</td>
                    <td className="px-5 py-3.5 text-slate-600">{customer.email}</td>
                    <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                      {customer.phone || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {customer.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge value={customer.status} />
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                      {formatDate(customer.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/customers/${customer._id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                          title="View profile"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomer(customer);
                            setFormOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#14213D] hover:bg-slate-100"
                          title="Edit customer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(customer)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                          title="Delete customer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <CustomerFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveCustomer}
        initialData={editingCustomer}
        employees={employees}
        canAssign={isAdminOrManager}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Customer"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete Customer"
        loading={deleting}
      />
    </div>
  );
}
