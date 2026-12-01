const mongoose = require('mongoose');

const skillFrameworkSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  version: { type: String, default: '1.0' },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
  role: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
  skills: [{
    skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
    requiredProficiency: { type: Number, min: 1, max: 10, required: true },
    importance: { type: String, enum: ['Core', 'Secondary'], default: 'Core' },
    weight: { type: Number, default: 1.0, min: 0, max: 1 }
  }],
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

skillFrameworkSchema.index({ role: 1, department: 1, isActive: 1 });

module.exports = mongoose.model('SkillFramework', skillFrameworkSchema);
