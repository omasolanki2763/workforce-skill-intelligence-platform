const mongoose = require('mongoose');

const departmentHeadSchema = new mongoose.Schema({
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  reportingTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },
  effectiveFrom: { type: Date, required: true },
  tenureEnd: { type: Date },
  isActingHead: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

departmentHeadSchema.index({ department: 1, isActive: 1, is_deleted: 1 });

module.exports = mongoose.model('DepartmentHead', departmentHeadSchema);
