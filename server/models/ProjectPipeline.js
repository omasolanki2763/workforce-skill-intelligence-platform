const mongoose = require('mongoose');

const projectPipelineSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  status: {
    type: String,
    enum: ['Planned', 'Active', 'On Hold', 'Completed'],
    default: 'Planned'
  },
  priority: {
    type: String,
    enum: ['Low', 'Medium', 'High', 'Critical'],
    default: 'Medium'
  },
  startDate: { type: Date },
  endDate: { type: Date },
  description: { type: String, trim: true, default: '' },
  requiredSkills: [{
    skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill' },
    minProficiency: { type: Number, min: 1, max: 10, default: 5 }
  }],
  assignedEmployees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Employee' }],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  is_deleted: { type: Boolean, default: false }
}, { timestamps: true });

projectPipelineSchema.index({ department: 1, status: 1, is_deleted: 1 });

module.exports = mongoose.model('ProjectPipeline', projectPipelineSchema);
