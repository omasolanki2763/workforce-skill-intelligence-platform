const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
  code: { type: String, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  shortName: { type: String, trim: true },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
  departmentType: { type: mongoose.Schema.Types.ObjectId, ref: 'DepartmentType' },
  description: { type: String, default: '', trim: true },
  officeLocation: { type: String, default: '', trim: true },
  status: { type: String, enum: ['Active', 'Inactive', 'Archived'], default: 'Active' },
  goalTrackingEnabled: { type: Boolean, default: true },
  kpiMeasurementType: { type: String, enum: ['Project Based', 'Task Based', 'Mixed'], default: 'Mixed' },
  totalAssignedProjects: { type: Number, default: 0 },
  totalCompletedProjects: { type: Number, default: 0 },
  totalAssignedTasks: { type: Number, default: 0 },
  totalCompletedTasks: { type: Number, default: 0 },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

departmentSchema.virtual('achievementPercent').get(function () {
  const total = this.totalAssignedProjects + this.totalAssignedTasks || 1;
  const completed = this.totalCompletedProjects + this.totalCompletedTasks || 0;
  return total > 0 ? Math.round((completed / total) * 100) : 0;
});

departmentSchema.set('toJSON', { virtuals: true });
departmentSchema.set('toObject', { virtuals: true });
departmentSchema.index({ is_deleted: 1, parent: 1, status: 1 });

departmentSchema.pre('save', async function (next) {
  if (this.isNew && !this.code) {
    const count = await mongoose.model('Department').countDocuments();
    this.code = 'DEPT-' + String(count + 1).padStart(4, '0');
  }
  next();
});

module.exports = mongoose.model('Department', departmentSchema);
