const express = require('express');
const router = express.Router();
const DepartmentType = require('../models/DepartmentType');
const { adminMiddleware } = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLog');

router.use(adminMiddleware);

router.get('/', async (req, res) => {
  try {
    const types = await DepartmentType.find({ is_deleted: { $ne: true } }).sort({ name: 1 });
    res.json({ success: true, data: types });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description, status } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Name is required' });
    const existing = await DepartmentType.findOne({ name: name.trim(), is_deleted: { $ne: true } });
    if (existing) return res.status(400).json({ success: false, message: 'Type already exists' });
    const type = await DepartmentType.create({ name: name.trim(), description: description || '', status: status || 'Active' });
    await logAudit(req, 'DepartmentType', type._id, 'CREATE', { name: type.name });
    res.status(201).json({ success: true, data: type });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const type = await DepartmentType.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!type) return res.status(404).json({ success: false, message: 'Not found' });
    const prev = { name: type.name, description: type.description, status: type.status };
    if (name) type.name = name.trim();
    if (description !== undefined) type.description = description;
    if (status) type.status = status;
    await type.save();
    await logAudit(req, 'DepartmentType', type._id, 'UPDATE', { prev, current: { name: type.name, description: type.description, status: type.status } });
    res.json({ success: true, data: type });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const type = await DepartmentType.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!type) return res.status(404).json({ success: false, message: 'Not found' });
    type.is_deleted = true;
    type.deletedAt = new Date();
    type.deletedBy = req.userId;
    await type.save();
    await logAudit(req, 'DepartmentType', type._id, 'SOFT_DELETE', { name: type.name });
    res.json({ success: true, message: 'Soft deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
