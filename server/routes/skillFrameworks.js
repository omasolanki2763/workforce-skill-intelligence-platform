const express = require('express');
const router = express.Router();
const SkillFramework = require('../models/SkillFramework');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/skill-frameworks
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { role, department } = req.query;
    const query = { isActive: true };
    if (role) query.role = role;
    if (department) query.department = department;
    const frameworks = await SkillFramework.find(query)
      .populate('role', 'title code')
      .populate('department', 'name code')
      .populate('skills.skill', 'name skillType category');
    res.json({ success: true, data: frameworks });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/skill-frameworks/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const fw = await SkillFramework.findById(req.params.id)
      .populate('role', 'title code')
      .populate('department', 'name code')
      .populate('skills.skill', 'name skillType category proficiencyScale');
    if (!fw) return res.status(404).json({ success: false, message: 'Framework not found' });
    res.json({ success: true, data: fw });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/skill-frameworks/:id/export-csv - for Python engines
router.get('/:id/export-csv', authMiddleware, async (req, res) => {
  try {
    const fw = await SkillFramework.findById(req.params.id)
      .populate('role', 'title')
      .populate('department', 'name')
      .populate('skills.skill', 'name');
    if (!fw) return res.status(404).json({ success: false, message: 'Framework not found' });

    const rows = fw.skills.map(s =>
      `${fw.role?.title || ''},${fw.department?.name || ''},${s.skill?.name || ''},${s.requiredProficiency},${s.importance},${s.weight}`
    );
    const csv = ['Job_Title,Department,Skill,Required_Proficiency,Importance,Weight', ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=framework_${fw._id}.csv`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/skill-frameworks (admin)
router.post('/', adminMiddleware, async (req, res) => {
  try {
    const fw = new SkillFramework({ ...req.body, createdBy: req.user._id || req.userId });
    await fw.save();
    res.status(201).json({ success: true, data: fw });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/skill-frameworks/:id (admin)
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const fw = await SkillFramework.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!fw) return res.status(404).json({ success: false, message: 'Framework not found' });
    res.json({ success: true, data: fw });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/skill-frameworks/:id (admin)
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const fw = await SkillFramework.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!fw) return res.status(404).json({ success: false, message: 'Framework not found' });
    res.json({ success: true, message: 'Framework deactivated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
