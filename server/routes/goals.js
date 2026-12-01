const express = require('express');
const router = express.Router();
const Goal = require('../models/Goal');
const { adminMiddleware } = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLog');

router.use(adminMiddleware);

router.get('/', async (req, res) => {
  try {
    const { financialYear, quarter, department, role, approvalStatus } = req.query;
    const q = { is_deleted: { $ne: true } };
    if (financialYear) q.financialYear = financialYear;
    if (quarter) q.quarter = quarter;
    if (department) q.linkedDepartment = department;
    if (role) q.linkedRole = role;
    if (approvalStatus) q.approvalStatus = approvalStatus;
    const goals = await Goal.find(q)
      .populate('linkedDepartment', 'name code')
      .populate('linkedRole', 'title code')
      .populate('assignedTo', 'fullName employeeCode')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: goals });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const body = req.body;
    if (!body.title?.trim()) return res.status(400).json({ success: false, message: 'Goal title is required' });
    if (!body.goalType) return res.status(400).json({ success: false, message: 'Goal type is required' });
    if (!body.financialYear) return res.status(400).json({ success: false, message: 'Financial year is required' });
    if (!body.quarter) return res.status(400).json({ success: false, message: 'Quarter is required' });
    const goal = await Goal.create({
      title: body.title.trim(),
      goalType: body.goalType,
      linkedDepartment: body.linkedDepartment || undefined,
      linkedRole: body.linkedRole || undefined,
      assignedTo: body.assignedTo || undefined,
      financialYear: body.financialYear,
      quarter: body.quarter,
      description: body.description || '',
      measurementType: body.measurementType || 'Milestone Based',
      baselineValue: body.baselineValue || 0,
      targetValue: body.targetValue || 0,
      startDate: body.startDate ? new Date(body.startDate) : undefined,
      endDate: body.endDate ? new Date(body.endDate) : undefined,
      priorityLevel: body.priorityLevel || 'Medium',
      milestones: Array.isArray(body.milestones) ? body.milestones.map(m => ({
        name: m.name,
        dueDate: new Date(m.dueDate),
        weightage: m.weightage || 0,
        status: m.status || 'Not Started',
        currentProgress: m.currentProgress || 0
      })) : [],
      proposedBy: req.userId,
      approvalStatus: body.approvalStatus || 'Draft'
    });
    await logAudit(req, 'Goal', goal._id, 'CREATE', { title: goal.title });
    res.status(201).json({ success: true, data: await goal.populate(['linkedDepartment', 'linkedRole', 'assignedTo']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!goal) return res.status(404).json({ success: false, message: 'Not found' });
    const body = req.body;
    const updates = ['title', 'goalType', 'linkedDepartment', 'linkedRole', 'assignedTo', 'financialYear', 'quarter', 'description',
      'measurementType', 'baselineValue', 'targetValue', 'priorityLevel', 'approvalStatus', 'reviewComments', 'completionRemarks'];
    updates.forEach(f => { if (body[f] !== undefined) goal[f] = body[f]; });
    if (body.startDate) goal.startDate = new Date(body.startDate);
    if (body.endDate) goal.endDate = new Date(body.endDate);
    if (body.reviewedBy) goal.reviewedBy = body.reviewedBy;
    if (body.approvedBy) goal.approvedBy = body.approvedBy;
    if (body.milestones) {
      goal.milestones = body.milestones.map(m => ({
        name: m.name,
        dueDate: new Date(m.dueDate),
        weightage: m.weightage || 0,
        status: m.status || 'Not Started',
        currentProgress: m.currentProgress || 0,
        completedAt: m.completedAt ? new Date(m.completedAt) : undefined
      }));
    }
    await goal.save();
    await logAudit(req, 'Goal', goal._id, 'UPDATE', body);
    res.json({ success: true, data: await goal.populate(['linkedDepartment', 'linkedRole', 'assignedTo']) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!goal) return res.status(404).json({ success: false, message: 'Not found' });
    goal.is_deleted = true;
    goal.deletedAt = new Date();
    goal.deletedBy = req.userId;
    await goal.save();
    await logAudit(req, 'Goal', goal._id, 'SOFT_DELETE', { title: goal.title });
    res.json({ success: true, message: 'Soft deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
