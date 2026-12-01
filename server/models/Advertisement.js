const mongoose = require('mongoose');

// Merged: mainBody (dept/role/job refs) + loginRegistration (lastDateToApply)
const advertisementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Advertisement title is required'],
    trim: true
  },
  detail: {
    type: String, // PDF URL
    required: [true, 'Advertisement PDF is required'],
    unique: true,
    get: (v) => (v && !v.startsWith('http') ? `/${v}` : v)
  },
  lastDateToApply: { type: Date },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // Refs required by fitness pipeline (mainBody)
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', index: true },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', index: true },
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', index: true }
}, {
  timestamps: true,
  toJSON: { getters: true },
  toObject: { getters: true }
});

module.exports = mongoose.model('Advertisement', advertisementSchema);
