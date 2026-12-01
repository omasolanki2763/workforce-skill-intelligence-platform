const mongoose = require('mongoose');

const authorityAssignmentSchema = new mongoose.Schema({
  authority: { type: mongoose.Schema.Types.ObjectId, ref: 'Authority', required: true },
  assigneeType: {
    type: String,
    enum: ['Role', 'Employee', 'Department Head', 'Acting Head'],
    required: true
  },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role' },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  departmentHead: { type: mongoose.Schema.Types.ObjectId, ref: 'DepartmentHead' },
  effectiveFrom: { type: Date, required: true },
  expiryDate: { type: Date },
  delegatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  justificationNote: { type: String, default: '' },
  isActive: { type: Boolean, default: true },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

authorityAssignmentSchema.index({ authority: 1, assigneeType: 1, isActive: 1, is_deleted: 1 });

module.exports = mongoose.model('AuthorityAssignment', authorityAssignmentSchema);
