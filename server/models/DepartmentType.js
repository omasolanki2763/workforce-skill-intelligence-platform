const mongoose = require('mongoose');

const departmentTypeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '', trim: true },
  status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

departmentTypeSchema.index({ is_deleted: 1, name: 1 });

module.exports = mongoose.model('DepartmentType', departmentTypeSchema);
