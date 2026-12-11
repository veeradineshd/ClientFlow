import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Circle,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { taskService } from '../services/taskService';
import { customerService } from '../services/customerService';
import { leadService } from '../services/leadService';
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
import TaskFormModal from '../components/tasks/TaskFormModal';

const TABS = [
  { key: '', label: 'All Tasks' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'today', label: "Today's Tasks" },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'pending', label: 'Pending / Open' },
  { key: 'completed', label: 'Completed' },
];

export default function Tasks() {
  const { isAdminOrManager } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, overdue: 0, today: 0, completed: 0 });
  const [pagination, setPagination] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assignedFilter, setAssignedFilter] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await taskService.getTasks({
        page,
        limit: 15,
        filter: activeTab,
        search: debouncedSearch,
        priority: priorityFilter,
        assignedTo: assignedFilter,
      });
      setTasks(data.tasks || []);
      setCounts(data.counts || { pending: 0, overdue: 0, today: 0, completed: 0 });
      setPagination(data.pagination);
    } catch (err) {
      setError(err.friendlyMessage || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [page, activeTab, debouncedSearch, priorityFilter, assignedFilter]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  useEffect(() => {
    customerService
      .getCustomers({ limit: 100 })
      .then((d) => setCustomers(d.customers || []))
      .catch(() => {});
    leadService
      .getLeads({ limit: 100 })
      .then((d) => setLeads(d.leads || []))
      .catch(() => {});
    if (isAdminOrManager) {
      userService
        .getUsers({ limit: 100, isActive: 'true' })
        .then((d) => setEmployees(d.users || []))
        .catch(() => {});
    }
  }, [isAdminOrManager]);

  const handleSaveTask = async (payload) => {
    try {
      if (editingTask) {
        await taskService.updateTask(editingTask._id, payload);
        toast.success('Task updated');
      } else {
        await taskService.createTask(payload);
        toast.success('Task created');
      }
      fetchTasks();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to save task');
      throw err;
    }
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    try {
      await taskService.updateTaskStatus(task._id, nextStatus);
      toast.success(nextStatus === 'completed' ? 'Task marked completed' : 'Task reopened');
      fetchTasks();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to update task status');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await taskService.deleteTask(deleteTarget._id);
      toast.success('Task deleted');
      setDeleteTarget(null);
      fetchTasks();
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to delete task');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">Tasks &amp; Follow-ups</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track upcoming follow-ups, today&apos;s priorities, and overdue commitments
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium rounded-lg"
        >
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      {/* Summary pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Overdue</p>
            <p className="text-xl font-bold text-red-600 mt-0.5">{counts.overdue}</p>
          </div>
          <AlertTriangle className="w-5 h-5 text-red-500" />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Due Today</p>
            <p className="text-xl font-bold text-[#2563EB] mt-0.5">{counts.today}</p>
          </div>
          <CalendarClock className="w-5 h-5 text-[#2563EB]" />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Open Pending</p>
            <p className="text-xl font-bold text-amber-600 mt-0.5">{counts.pending}</p>
          </div>
          <CheckSquare className="w-5 h-5 text-amber-500" />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Completed</p>
            <p className="text-xl font-bold text-emerald-600 mt-0.5">{counts.completed}</p>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
        </div>
      </div>

      {/* Tabs + Search/Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => (
            <button
              key={tab.key || 'all'}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-[#14213D] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search task title or description..."
              className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {isAdminOrManager && (
            <select
              value={assignedFilter}
              onChange={(e) => {
                setAssignedFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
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
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchTasks} />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks in this view"
          description="Create a follow-up task or switch tabs to see other scheduled tasks."
          actionLabel="Create Task"
          onAction={() => {
            setEditingTask(null);
            setFormOpen(true);
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="divide-y divide-slate-100">
            {tasks.map((task) => {
              const isCompleted = task.status === 'completed';
              const isOverdue = !isCompleted && new Date(task.dueDate) < new Date();
              return (
                <div
                  key={task._id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(task)}
                      className={`mt-0.5 shrink-0 ${
                        isCompleted ? 'text-emerald-600' : 'text-slate-400 hover:text-[#2563EB]'
                      }`}
                      title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          isCompleted ? 'line-through text-slate-400' : 'text-[#1E293B]'
                        }`}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {task.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-500">
                        <span className={isOverdue ? 'text-red-600 font-semibold' : ''}>
                          Due {formatDate(task.dueDate)} {isOverdue ? '· Overdue' : ''}
                        </span>
                        <span>Owner: {task.assignedTo?.name}</span>
                        {task.relatedCustomer && (
                          <span>Customer: {task.relatedCustomer.name}</span>
                        )}
                        {task.relatedLead && <span>Lead: {task.relatedLead.name}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <Badge value={task.priority} />
                    <Badge value={task.status} />
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setFormOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-[#14213D] hover:bg-slate-100"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(task)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      )}

      <TaskFormModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSaveTask}
        initialData={editingTask}
        customers={customers}
        leads={leads}
        employees={employees}
        canAssign={isAdminOrManager}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Delete task "${deleteTarget?.title}"?`}
        confirmText="Delete Task"
        loading={deleting}
      />
    </div>
  );
}
