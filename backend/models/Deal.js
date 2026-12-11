import mongoose from 'mongoose';

const dealSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Deal title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required'],
    },
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
    value: {
      type: Number,
      required: [true, 'Deal value is required'],
      min: [0, 'Deal value cannot be negative'],
    },
    stage: {
      type: String,
      enum: ['prospecting', 'contact', 'proposal', 'negotiation', 'won', 'lost'],
      default: 'prospecting',
    },
    expectedCloseDate: {
      type: Date,
      required: [true, 'Expected close date is required'],
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Assigned employee is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    wonAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

dealSchema.index({ stage: 1, assignedTo: 1 });
dealSchema.index({ customer: 1 });
dealSchema.index({ expectedCloseDate: 1 });
dealSchema.index({ createdAt: -1 });

const Deal = mongoose.model('Deal', dealSchema);
export default Deal;
