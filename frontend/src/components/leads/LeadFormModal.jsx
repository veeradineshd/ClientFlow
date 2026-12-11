import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '../common/Modal';

const leadSchema = z.object({
  name: z.string().trim().min(2, 'Lead name must be at least 2 characters'),
  email: z.string().trim().email('Valid email is required'),
  phone: z.string().trim().optional().default(''),
  company: z.string().trim().optional().default(''),
  source: z.enum(['website', 'referral', 'social media', 'advertisement', 'other']).default('website'),
  status: z.enum(['new', 'contacted', 'qualified', 'lost', 'disqualified']).default('new'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  assignedTo: z.string().optional().default(''),
  notes: z.string().trim().optional().default(''),
});

export default function LeadFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  employees = [],
  canAssign = false,
}) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      company: '',
      source: 'website',
      status: 'new',
      priority: 'medium',
      assignedTo: '',
      notes: '',
    },
  });

  const isConverted = initialData?.status === 'converted';

  useEffect(() => {
    if (isOpen) {
      reset({
        name: initialData?.name || '',
        email: initialData?.email || '',
        phone: initialData?.phone || '',
        company: initialData?.company || '',
        source: initialData?.source || 'website',
        status: isConverted ? 'qualified' : initialData?.status || 'new',
        priority: initialData?.priority || 'medium',
        assignedTo: initialData?.assignedTo?._id || initialData?.assignedTo || '',
        notes: initialData?.notes || '',
      });
    }
  }, [isOpen, initialData, isConverted, reset]);

  const handleFormSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = { ...values };
      if (isConverted) {
        delete payload.status;
      }
      if (!canAssign || !payload.assignedTo) {
        delete payload.assignedTo;
      }
      await onSubmit(payload);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Lead' : 'Add New Lead'}
      subtitle={
        initialData
          ? 'Update lead qualification details and assignment'
          : 'Capture a prospective customer in the sales funnel'
      }
      size="lg"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Lead Name *</label>
            <input
              type="text"
              placeholder="Noah Takahashi"
              {...register('name')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
            <input
              type="email"
              placeholder="noah@company.com"
              {...register('email')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              type="text"
              placeholder="+1-555-0301"
              {...register('phone')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Company</label>
            <input
              type="text"
              placeholder="Kinetic Robotics"
              {...register('company')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Source</label>
            <select
              {...register('source')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="website">Website</option>
              <option value="referral">Referral</option>
              <option value="social media">Social Media</option>
              <option value="advertisement">Advertisement</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
            <select
              {...register('priority')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          {!isConverted && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                {...register('status')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="lost">Lost</option>
                <option value="disqualified">Disqualified</option>
              </select>
            </div>
          )}

          {canAssign && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Employee
              </label>
              <select
                {...register('assignedTo')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="">Assign to me</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.name} ({emp.role})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
          <textarea
            rows={3}
            placeholder="Qualification notes, budget, timeline..."
            {...register('notes')}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg disabled:opacity-60"
          >
            {submitting ? 'Saving...' : initialData ? 'Save Changes' : 'Create Lead'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
