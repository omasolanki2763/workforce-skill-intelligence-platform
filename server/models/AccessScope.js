const mongoose = require('mongoose');

const accessScopeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  level: { type: Number, required: true }, // High number = higher priority/level
  is_deleted: { type: Boolean, default: false },
  deletedAt: { type: Date },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('AccessScope', accessScopeSchema);
