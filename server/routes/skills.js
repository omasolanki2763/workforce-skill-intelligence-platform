const express = require('express');
const router = express.Router();
const Skill = require('../models/Skill');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// GET /api/skills - list all (with search/filter)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { search, type, category, page = 1, limit = 100 } = req.query;
    const query = { is_deleted: false };
    if (type) query.skillType = type;
    if (category) query.category = { $regex: category, $options: 'i' };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { synonyms: { $regex: search, $options: 'i' } }
      ];
    }
    const skills = await Skill.find(query)
      .populate('parentSkill', 'name skillType')
      .sort({ skillType: 1, name: 1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    const total = await Skill.countDocuments(query);
    res.json({ success: true, data: skills, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/skills/taxonomy - full tree for graph visualization
router.get('/taxonomy', authMiddleware, async (req, res) => {
  try {
    const skills = await Skill.find({ is_deleted: false }).populate('parentSkill', 'name');
    const map = {};
    skills.forEach(s => { map[s._id] = { ...s.toObject(), children: [] }; });
    const roots = [];
    skills.forEach(s => {
      if (s.parentSkill) {
        const parent = map[s.parentSkill._id];
        if (parent) parent.children.push(map[s._id]);
      } else {
        roots.push(map[s._id]);
      }
    });
    res.json({ success: true, data: roots });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/skills/:id
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const skill = await Skill.findById(req.params.id).populate('parentSkill', 'name skillType');
    if (!skill || skill.is_deleted) return res.status(404).json({ success: false, message: 'Skill not found' });
    res.json({ success: true, data: skill });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/skills - create (admin)
router.post('/', adminMiddleware, async (req, res) => {
  try {
    const skill = new Skill(req.body);
    await skill.save();
    res.status(201).json({ success: true, data: skill });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/skills/:id - update (admin)
router.put('/:id', adminMiddleware, async (req, res) => {
  try {
    const skill = await Skill.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!skill) return res.status(404).json({ success: false, message: 'Skill not found' });
    res.json({ success: true, data: skill });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/skills/:id - soft delete (admin)
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const skill = await Skill.findByIdAndUpdate(req.params.id, { is_deleted: true }, { new: true });
    if (!skill) return res.status(404).json({ success: false, message: 'Skill not found' });
    res.json({ success: true, message: 'Skill deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
