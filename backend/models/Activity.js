import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['call', 'email', 'meeting', 'note'],
      required: [true, 'Activity type is required'],
    },
    subject: {
      type: String,
      required: [true, 'Activity subject is required'],
      trim: true,
      maxlength: [160, 'Subject cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
    activityDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

activitySchema.index({ customer: 1, activityDate: -1 });
activitySchema.index({ lead: 1, activityDate: -1 });
activitySchema.index({ createdBy: 1, activityDate: -1 });

const Activity = mongoose.model('Activity', activitySchema);
export default Activity;
