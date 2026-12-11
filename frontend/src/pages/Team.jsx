import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, Plus, Search, Shield, UserCheck, UserX, UsersRound } from 'lucide-react';
import { userService } from '../services/userService';
import { useAuth } from '../context/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatCurrency, formatDate } from '../utils/formatters';
import Badge from '../components/common/Badge';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import { SkeletonTable } from '../components/common/Loader';

export default function Team() {
  const { user: currentUser, isAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'sales',
  });
  const [creating, setCreating] = useState(false);

  const [profileData, setProfileData] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await userService.getUsers({
        page,
        limit: 12,
        search: debouncedSearch,
        role: roleFilter,
      });
      setUsers(data.users || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load team directory');
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUser.name.trim() || !newUser.email.trim() || newUser.password.length < 6) {
      toast.error('Please fill name, valid email, and password (min 6 chars)');
      return;
    }
    setCreating(true);
    try {
      await userService.createUser(newUser);
      toast.success('Team member added');
      setCreateOpen(false);
      setNewUser({ name: '', email: '', phone: '', password: '', role: 'sales' });
      fetchUsers();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to create team member');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (member) => {
    try {
      await userService.updateUserStatus(member._id, !member.isActive);
      toast.success(
        `${member.name} has been ${!member.isActive ? 'activated' : 'deactivated'}`
      );
      fetchUsers();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to update account status');
    }
  };

  const handleRoleChange = async (memberId, nextRole) => {
    try {
      await userService.updateUserRole(memberId, nextRole);
      toast.success(`Role updated to ${nextRole}`);
      fetchUsers();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to update role');
    }
  };

  const openProfile = async (memberId) => {
    try {
      const data = await userService.getUserById(memberId);
      setProfileData(data);
      setProfileOpen(true);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load employee profile');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">Team Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor employee workloads, performance stats, account status, and roles
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
          >
            <Plus className="w-4 h-4" />
            Add Team Member
          </button>
        )}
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
            placeholder="Search team member by name or email..."
            className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="manager">Manager</option>
          <option value="sales">Sales Employee</option>
        </select>
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={7} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchUsers} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          title="No team members match your filters"
          description="Try clearing the search query or role filter."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Employee</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">Assigned Leads</th>
                  <th className="px-5 py-3.5">Open Tasks</th>
                  <th className="px-5 py-3.5">Won Revenue</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((member) => {
                  const isSelf = member._id === currentUser?._id;
                  const canToggleStatus =
                    !isSelf && (isAdmin || member.role === 'sales');
                  return (
                    <tr key={member._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#1E293B]">
                          {member.name} {isSelf ? '(You)' : ''}
                        </p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {isAdmin && !isSelf ? (
                          <select
                            value={member.role}
                            onChange={(e) => handleRoleChange(member._id, e.target.value)}
                            className="px-2.5 py-1 text-xs font-medium border border-slate-200 rounded-lg bg-white capitalize"
                          >
                            <option value="sales">Sales</option>
                            <option value="manager">Manager</option>
                            <option value="admin">Admin</option>
                          </select>
                        ) : (
                          <Badge value={member.role} />
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {member.stats?.assignedLeads ?? 0}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {member.stats?.openTasks ?? 0}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-emerald-600">
                        {formatCurrency(member.stats?.wonRevenue || 0)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge value={member.isActive ? 'active' : 'inactive'} />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openProfile(member._id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#2563EB] hover:bg-blue-50"
                            title="View employee overview"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canToggleStatus && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(member)}
                              className={`p-1.5 rounded-lg ${
                                member.isActive
                                  ? 'text-slate-500 hover:text-red-600 hover:bg-red-50'
                                  : 'text-emerald-600 hover:bg-emerald-50'
                              }`}
                              title={member.isActive ? 'Deactivate user' : 'Activate user'}
                            >
                              {member.isActive ? (
                                <UserX className="w-4 h-4" />
                              ) : (
                                <UserCheck className="w-4 h-4" />
                              )}
                            </button>
                          )}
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

      {/* Admin Create User Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Team Member"
        subtitle="Create an employee, manager, or administrator account"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={newUser.name}
              onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
            <input
              type="email"
              value={newUser.email}
              onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={newUser.phone}
                onChange={(e) => setNewUser((p) => ({ ...p, phone: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role *</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="sales">Sales Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Initial Password *
            </label>
            <input
              type="password"
              value={newUser.password}
              onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Employee Overview Modal */}
      <Modal
        isOpen={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={profileData?.user?.name || 'Employee Profile'}
        subtitle={profileData?.user?.email}
        size="lg"
      >
        {profileData && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Badge value={profileData.user.role} />
              <Badge value={profileData.user.isActive ? 'active' : 'inactive'} />
              <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" /> Joined {formatDate(profileData.user.createdAt)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[11px] text-slate-500 uppercase">Customers</p>
                <p className="text-lg font-bold text-[#1E293B]">
                  {profileData.overview.customersCount}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[11px] text-slate-500 uppercase">Leads</p>
                <p className="text-lg font-bold text-[#1E293B]">
                  {profileData.overview.leadsCount}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[11px] text-slate-500 uppercase">Won Deals</p>
                <p className="text-lg font-bold text-[#1E293B]">
                  {profileData.overview.wonDealsCount}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-[11px] text-slate-500 uppercase">Won Revenue</p>
                <p className="text-lg font-bold text-emerald-600">
                  {formatCurrency(profileData.overview.wonRevenue)}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Assigned Tasks ({profileData.tasks?.length || 0})
              </h4>
              {profileData.tasks?.length ? (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {profileData.tasks.slice(0, 5).map((t) => (
                    <div key={t._id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-[#1E293B]">{t.title}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500">{formatDate(t.dueDate)}</span>
                        <Badge value={t.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No tasks assigned.</p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
