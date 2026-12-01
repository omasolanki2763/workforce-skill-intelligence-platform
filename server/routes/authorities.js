const express = require('express');
const router = express.Router();
const Authority = require('../models/Authority');
const AuthorityCategory = require('../models/AuthorityCategory');
const { adminMiddleware } = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLog');

router.use(adminMiddleware);

const DEFAULT_CATEGORIES = ['Administrative', 'Financial', 'Operational', 'Strategic', 'HR', 'Project', 'Goal Approval'];

router.get('/categories', async (req, res) => {
  try {
    let cats = await AuthorityCategory.find({ is_deleted: { $ne: true } }).sort({ name: 1 });
    if (cats.length === 0) {
      await AuthorityCategory.insertMany(DEFAULT_CATEGORIES.map(n => ({ name: n })));
      cats = await AuthorityCategory.find().sort({ name: 1 });
    }
    res.json({ success: true, data: cats });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const q = { is_deleted: { $ne: true } };
    if (status) q.status = status;
    const authorities = await Authority.find(q)
      .populate('category', 'name')
      .populate('linkedDepartment', 'name code')
      .populate('linkedRole', 'title code')
      .sort({ code: 1 });
    res.json({ success: true, data: authorities });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const body = req.body;
    if (!body.name?.trim()) return res.status(400).json({ success: false, message: 'Authority name is required' });
    const code = body.code?.trim() || ('AUTH_' + body.name.replace(/\s+/g, '_').toUpperCase().substring(0, 20));
    const existing = await Authority.findOne({ $or: [{ code }, { name: body.name.trim() }], is_deleted: { $ne: true } });
    if (existing) return res.status(400).json({ success: false, message: 'Authority with this code or name already exists' });
    const auth = await Authority.create({
      name: body.name.trim(),
      code,
      category: body.category || undefined,
      description: body.description || '',
      applicableScope: body.applicableScope || 'Department Level',
      status: body.status || 'Active',
      linkedDepartment: body.linkedDepartment || undefined,
      linkedRole: body.linkedRole || undefined,
      linkedGoalType: body.linkedGoalType || undefined,
      financialApprovalLimit: body.financialApprovalLimit,
      maxDelegationLevel: body.maxDelegationLevel || 1,
      canDelegate: !!body.canDelegate
    });
    await logAudit(req, 'Authority', auth._id, 'CREATE', { name: auth.name });
    res.status(201).json({ success: true, data: await auth.populate(['category', 'linkedDepartment', 'linkedRole']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const auth = await Authority.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!auth) return res.status(404).json({ success: false, message: 'Not found' });
    const body = req.body;
    const updates = ['name', 'code', 'category', 'description', 'applicableScope', 'status', 'linkedDepartment', 'linkedRole', 'linkedGoalType',
      'financialApprovalLimit', 'maxDelegationLevel', 'canDelegate'];
    updates.forEach(f => { if (body[f] !== undefined) auth[f] = body[f]; });
    await auth.save();
    await logAudit(req, 'Authority', auth._id, 'UPDATE', body);
    res.json({ success: true, data: await auth.populate(['category', 'linkedDepartment', 'linkedRole']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const auth = await Authority.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!auth) return res.status(404).json({ success: false, message: 'Not found' });
    auth.is_deleted = true;
    auth.deletedAt = new Date();
    auth.deletedBy = req.userId;
    await auth.save();
    await logAudit(req, 'Authority', auth._id, 'SOFT_DELETE', { name: auth.name });
    res.json({ success: true, message: 'Soft deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
