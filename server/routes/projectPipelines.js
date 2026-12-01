const express = require('express');
const router = express.Router();
const ProjectPipeline = require('../models/ProjectPipeline');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/project-pipelines
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { department, status } = req.query;
    const query = { is_deleted: false };
    if (department) query.department = department;
    if (status) query.status = status;
    const pipelines = await ProjectPipeline.find(query)
      .populate('department', 'name code')
      .populate('requiredSkills.skill', 'name skillType')
      .populate('assignedEmployees', 'fullName employeeCode')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: pipelines });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/project-pipelines/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const pipeline = await ProjectPipeline.findById(req.params.id)
      .populate('department', 'name code')
      .populate('requiredSkills.skill', 'name skillType category proficiencyScale')
      .populate('assignedEmployees', 'fullName employeeCode email skills');
    if (!pipeline || pipeline.is_deleted) {
      return res.status(404).json({ success: false, message: 'Pipeline not found' });
    }
    res.json({ success: true, data: pipeline });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/project-pipelines (admin)
router.post('/', adminMiddleware, async (req, res) => {
  try {
    const pipeline = new ProjectPipeline({ ...req.body, createdBy: req.user._id || req.userId });
    await pipeline.save();
    res.status(201).json({ success: true, data: pipeline });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/project-pipelines/:id (admin)
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const pipeline = await ProjectPipeline.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!pipeline) return res.status(404).json({ success: false, message: 'Pipeline not found' });
    res.json({ success: true, data: pipeline });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/project-pipelines/:id (admin)
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const pipeline = await ProjectPipeline.findByIdAndUpdate(req.params.id, { is_deleted: true }, { new: true });
    if (!pipeline) return res.status(404).json({ success: false, message: 'Pipeline not found' });
    res.json({ success: true, message: 'Pipeline deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
