import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Modal from '../common/Modal';
import { toInputDate } from '../../utils/formatters';

const dealSchema = z.object({
  title: z.string().trim().min(2, 'Deal title is required'),
  customer: z.string().min(1, 'Customer is required'),
  value: z.coerce.number().min(0, 'Value must be 0 or greater'),
  stage: z
    .enum(['prospecting', 'contact', 'proposal', 'negotiation', 'won', 'lost'])
    .default('prospecting'),
  expectedCloseDate: z.string().min(1, 'Expected close date is required'),
  assignedTo: z.string().optional().default(''),
  description: z.string().trim().optional().default(''),
});

export default function DealFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  customers = [],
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
    resolver: zodResolver(dealSchema),
    defaultValues: {
      title: '',
      customer: '',
      value: 0,
      stage: 'prospecting',
      expectedCloseDate: '',
      assignedTo: '',
      description: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      reset({
        title: initialData?.title || '',
        customer: initialData?.customer?._id || initialData?.customer || '',
        value: initialData?.value ?? 0,
        stage: initialData?.stage || 'prospecting',
        expectedCloseDate: toInputDate(initialData?.expectedCloseDate) || '',
        assignedTo: initialData?.assignedTo?._id || initialData?.assignedTo || '',
        description: initialData?.description || '',
      });
    }
  }, [isOpen, initialData, reset]);

  const handleFormSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = { ...values };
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
      title={initialData ? 'Edit Deal' : 'Create Sales Deal'}
      subtitle="Link a revenue opportunity to an active customer"
      size="lg"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Deal Title *</label>
            <input
              type="text"
              placeholder="Enterprise Annual License"
              {...register('title')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Customer *</label>
            <select
              {...register('customer')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Select customer...</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} {c.company ? `(${c.company})` : ''}
                </option>
              ))}
            </select>
            {errors.customer && (
              <p className="text-xs text-red-600 mt-1">{errors.customer.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deal Value (USD) *
            </label>
            <input
              type="number"
              min="0"
              step="100"
              {...register('value')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            {errors.value && <p className="text-xs text-red-600 mt-1">{errors.value.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Stage</label>
            <select
              {...register('stage')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="prospecting">Prospecting</option>
              <option value="contact">Contact</option>
              <option value="proposal">Proposal</option>
              <option value="negotiation">Negotiation</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Expected Close Date *
            </label>
            <input
              type="date"
              {...register('expectedCloseDate')}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            {errors.expectedCloseDate && (
              <p className="text-xs text-red-600 mt-1">{errors.expectedCloseDate.message}</p>
            )}
          </div>

          {canAssign && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Owner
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
          <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
          <textarea
            rows={3}
            placeholder="Scope, key stakeholders, pricing structure..."
            {...register('description')}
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
            {submitting ? 'Saving...' : initialData ? 'Save Changes' : 'Create Deal'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
