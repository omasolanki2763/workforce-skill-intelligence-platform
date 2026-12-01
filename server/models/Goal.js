const mongoose = require('mongoose');

const goalMilestoneSchema = new mongoose.Schema({
  name: { type: String, required: true },
  dueDate: { type: Date, required: true },
  weightage: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['Not Started', 'In Progress', 'On Hold', 'Completed', 'Delayed'],
    default: 'Not Started'
  },
  currentProgress: { type: Number, default: 0 },
  completedAt: { type: Date }
}, { _id: true });

const goalSchema = new mongoose.Schema({
  goalId: { type: String, unique: true, trim: true },
  title: { type: String, required: true, trim: true },
  goalType: {
    type: String,
    enum: ['Organizational', 'Departmental', 'Role-Based', 'Individual'],
    required: true
  },
  linkedDepartment: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  linkedRole: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  financialYear: { type: String, required: true },
  quarter: { type: String, enum: ['Q1', 'Q2', 'Q3', 'Q4'], required: true },
  description: { type: String, default: '' },
  measurementType: {
    type: String,
    enum: ['Project Count', 'Task Count', 'Percentage', 'Milestone Based'],
    default: 'Milestone Based'
  },
  baselineValue: { type: Number, default: 0 },
  targetValue: { type: Number, default: 0 },
  startDate: { type: Date },
  endDate: { type: Date },
  priorityLevel: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  milestones: [goalMilestoneSchema],
  proposedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvalStatus: {
    type: String,
    enum: ['Draft', 'Pending', 'Approved', 'Rejected'],
    default: 'Draft'
  },
  reviewComments: { type: String, default: '' },
  completionRemarks: { type: String, default: '' },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

goalSchema.index({ is_deleted: 1, financialYear: 1, quarter: 1, linkedDepartment: 1 });

goalSchema.pre('save', async function(next) {
  if (this.isNew && !this.goalId) {
    const count = await mongoose.model('Goal').countDocuments();
    this.goalId = 'GOAL-' + String(count + 1).padStart(5, '0');
  }
  next();
});

module.exports = mongoose.model('Goal', goalSchema);
