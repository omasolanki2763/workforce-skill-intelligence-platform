const express = require('express');
const router = express.Router();
const Department = require('../models/Department');
const DepartmentType = require('../models/DepartmentType');
const JobDescription = require('../models/JobDescription');
const DepartmentHead = require('../models/DepartmentHead');
const { adminMiddleware } = require('../middleware/auth');
const { logAudit } = require('../middleware/auditLog');

router.use(adminMiddleware);

router.get('/', async (req, res) => {
  try {
    const { financialYear, quarter, departmentType } = req.query;
    const q = { is_deleted: { $ne: true } };
    if (departmentType) q.departmentType = departmentType;
    let depts = await Department.find(q)
      .populate('parent', 'name code')
      .populate('departmentType', 'name')
      .sort({ code: 1 });
    res.json({ success: true, data: depts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/tree', async (req, res) => {
  try {
    const depts = await Department.find({ is_deleted: { $ne: true } })
      .populate('parent', 'name code')
      .populate('departmentType', 'name')
      .sort({ code: 1 });
    const buildTree = (parentId = null) =>
      depts
        .filter(d => (d.parent ? d.parent._id.toString() : null) === (parentId ? parentId.toString() : null))
        .map(d => ({ ...d.toObject(), children: buildTree(d._id) }));
    res.json({ success: true, data: buildTree() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/dashboard', async (req, res) => {
  try {
    const { financialYear, quarter, departmentType } = req.query;
    const q = { is_deleted: { $ne: true } };
    if (departmentType) q.departmentType = departmentType;
    const depts = await Department.find(q)
      .populate('departmentType', 'name')
      .lean();
    const headIds = await DepartmentHead.find({ department: { $in: depts.map(d => d._id) }, isActive: true, is_deleted: { $ne: true } })
      .select('department employee')
      .populate('employee', 'fullName');
    const headMap = {};
    headIds.forEach(h => { headMap[h.department.toString()] = h.employee; });
    const data = depts.map(d => {
      const total = d.totalAssignedProjects + d.totalAssignedTasks || 1;
      const completed = d.totalCompletedProjects + d.totalCompletedTasks || 0;
      const achievement = total > 0 ? Math.round((completed / total) * 100) : 0;
      let status = 'Needs Attention';
      if (achievement >= 80) status = 'On Track';
      else if (achievement >= 50) status = 'Moderate';
      return {
        ...d,
        departmentHead: headMap[d._id.toString()] || null,
        achievementPercent: achievement,
        statusIndicator: status
      };
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, shortName, parent, departmentType, description, officeLocation, status, goalTrackingEnabled, kpiMeasurementType } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: 'Department name is required' });
    const existing = await Department.findOne({ name: name.trim(), is_deleted: { $ne: true } });
    if (existing) return res.status(400).json({ success: false, message: 'Department with this name already exists' });
    const dept = await Department.create({
      name: name.trim(),
      shortName: shortName?.trim(),
      parent: parent || null,
      departmentType: departmentType || null,
      description: description || '',
      officeLocation: officeLocation || '',
      status: status || 'Active',
      goalTrackingEnabled: goalTrackingEnabled !== false,
      kpiMeasurementType: kpiMeasurementType || 'Mixed'
    });
    await logAudit(req, 'Department', dept._id, 'CREATE', { name: dept.name });
    res.status(201).json({ success: true, data: await dept.populate(['parent', 'departmentType']) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const dept = await Department.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!dept) return res.status(404).json({ success: false, message: 'Department not found' });
    const prev = dept.toObject();
    const updates = ['name', 'shortName', 'parent', 'departmentType', 'description', 'officeLocation', 'status', 'goalTrackingEnabled', 'kpiMeasurementType',
      'totalAssignedProjects', 'totalCompletedProjects', 'totalAssignedTasks', 'totalCompletedTasks'];
    updates.forEach(f => { if (req.body[f] !== undefined) dept[f] = req.body[f]; });
    if (req.body.parent === '') dept.parent = null;
    if (req.body.departmentType === '') dept.departmentType = null;
    await dept.save();
    await logAudit(req, 'Department', dept._id, 'UPDATE', { prev, current: req.body });
    res.json({ success: true, data: await dept.populate(['parent', 'departmentType']) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const dept = await Department.findOne({ _id: req.params.id, is_deleted: { $ne: true } });
    if (!dept) return res.status(404).json({ success: false, message: 'Department not found' });
    dept.is_deleted = true;
    dept.deletedAt = new Date();
    dept.deletedBy = req.userId;
    await dept.save();
    await logAudit(req, 'Department', dept._id, 'SOFT_DELETE', { name: dept.name });
    res.json({ success: true, message: 'Department soft deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
