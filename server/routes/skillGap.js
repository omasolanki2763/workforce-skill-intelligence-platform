const express = require('express');
const router = express.Router();
const path = require('path');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const pythonBridge = require('../services/pythonBridge');
const Employee = require('../models/Employee');
const Skill = require('../models/Skill');

const SKILL_GAP_DIR = process.env.PYTHON_SKILL_GAP_DIR || path.join(__dirname, '../../python/skill-gap');
const PREDICTION_DIR = process.env.PYTHON_PREDICTION_DIR || path.join(__dirname, '../../python/job-prediction');

// POST /api/skill-gap/normalize-resume-skills
// Fitness → Gap bridge: resume skills → taxonomy normalization → Employee.skills update
router.post('/normalize-resume-skills', authMiddleware, async (req, res) => {
  try {
    const { resumeSkills, employeeId } = req.body;
    if (!resumeSkills || !Array.isArray(resumeSkills)) {
      return res.status(400).json({ success: false, message: 'resumeSkills array is required' });
    }

    const gatewayScript = path.join(SKILL_GAP_DIR, 'skill_gateway.py');
    const result = await pythonBridge.run(gatewayScript, {
      action: 'normalize',
      skills: resumeSkills
    });

    if (!result.success) {
      return res.status(500).json({ success: false, message: result.error || 'Normalization failed' });
    }

    // Map normalized skill names to MongoDB Skill documents
    const normalizedSkills = result.data?.normalizedSkills || [];
    const matched = [];

    for (const ns of normalizedSkills) {
      const skillDoc = await Skill.findOne({
        $or: [
          { name: { $regex: `^${ns.normalizedName}$`, $options: 'i' } },
          { synonyms: { $regex: `^${ns.normalizedName}$`, $options: 'i' } }
        ],
        is_deleted: false
      });

      if (skillDoc) {
        matched.push({
          skillId: skillDoc._id,
          skillName: skillDoc.name,
          proficiency: ns.proficiency || 5
        });
      }
    }

    // If employeeId provided, upsert into Employee.skills
    if (employeeId && matched.length > 0) {
      const employee = await Employee.findById(employeeId);
      if (employee) {
        for (const m of matched) {
          const existing = employee.skills.find(s => s.skill?.toString() === m.skillId.toString());
          if (existing) {
            existing.proficiencyLevel = m.proficiency;
            existing.selfAssessed = true;
          } else {
            employee.skills.push({
              skill: m.skillId,
              proficiencyLevel: m.proficiency,
              selfAssessed: true
            });
          }
        }
        await employee.save();
      }
    }

    res.json({ success: true, normalizedSkills: matched, total: matched.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/skill-gap/compute
// On-demand gap computation for one employee vs their role framework
router.post('/compute', authMiddleware, async (req, res) => {
  try {
    const { employeeId, roleId } = req.body;
    if (!employeeId || !roleId) {
      return res.status(400).json({ success: false, message: 'employeeId and roleId are required' });
    }

    const employee = await Employee.findById(employeeId).populate('skills.skill', 'name skillType');
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    // Fetch role's required skills from SkillFramework
    const SkillFramework = require('../models/SkillFramework');
    const framework = await SkillFramework.findOne({ role: roleId, isActive: true })
      .populate('skills.skill', 'name');

    const requiredSkills = (framework?.skills || []).map(s => ({
      skillName: s.skill?.name || '',
      requiredProficiency: s.requiredProficiency,
      weight: s.weight
    }));

    const gatewayScript = path.join(SKILL_GAP_DIR, 'skill_gateway.py');
    const result = await pythonBridge.run(gatewayScript, {
      action: 'compute',
      employeeSkills: employee.skills.map(s => ({
        skillName: s.skill?.name || '',
        proficiencyLevel: s.proficiencyLevel
      })),
      requiredSkills
    });

    res.json({ success: true, data: result.data || result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/skill-gap/predict-recommendation
// Gap → Prediction bridge: hire vs upskill recommendation
router.post('/predict-recommendation', authMiddleware, async (req, res) => {
  try {
    const { employeeId, targetRoleId } = req.body;
    if (!employeeId || !targetRoleId) {
      return res.status(400).json({ success: false, message: 'employeeId and targetRoleId are required' });
    }

    const employee = await Employee.findById(employeeId).populate('skills.skill', 'name skillType');
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    const SkillFramework = require('../models/SkillFramework');
    const framework = await SkillFramework.findOne({ role: targetRoleId, isActive: true })
      .populate('skills.skill', 'name');

    const requiredSkills = (framework?.skills || []).map(s => ({
      skillName: s.skill?.name || '',
      requiredProficiency: s.requiredProficiency,
      weight: s.weight
    }));

    const gatewayScript = path.join(PREDICTION_DIR, 'prediction_gateway.py');
    const result = await pythonBridge.run(gatewayScript, {
      employeeSkills: employee.skills.map(s => ({
        skillName: s.skill?.name || '',
        proficiencyLevel: s.proficiencyLevel
      })),
      requiredSkills
    });

    res.json({ success: true, data: result.data || result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/skill-gap/matrix
// Full gap matrix summary for dashboard heatmap
router.get('/matrix', adminMiddleware, async (req, res) => {
  try {
    const { department } = req.query;
    const query = { is_deleted: false };
    if (department) query.department = department;

    const employees = await Employee.find(query)
      .populate('department', 'name')
      .populate('role', 'title')
      .populate('skills.skill', 'name skillType');

    const matrixData = employees.map(emp => ({
      employee: { name: emp.fullName, _id: emp._id },
      employeeCode: emp.employeeCode,
      department: emp.department?.name,
      role: emp.role?.name,
      skills: emp.skills.map(s => ({
        skillName: s.skill?.name,
        type: s.skill?.skillType,
        proficiencyLevel: s.proficiencyLevel,
        selfAssessed: s.selfAssessed
      }))
    }));

    res.json({ success: true, data: matrixData, total: matrixData.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/skill-gap/self-assessment/:employeeId
// Employee updates their own skill assessment
router.put('/self-assessment/:employeeId', authMiddleware, async (req, res) => {
  try {
    const { skills } = req.body; // [{skillId, proficiencyLevel, context}]
    const employee = await Employee.findById(req.params.employeeId);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee not found' });

    for (const s of skills) {
      const skillRef = s.skill || s.skillId;
      const existing = employee.skills.find(es => es.skill?.toString() === skillRef?.toString());
      if (existing) {
        existing.proficiencyLevel = s.proficiencyLevel;
        existing.context = s.context || existing.context;
        existing.selfAssessed = true;
      } else {
        employee.skills.push({
          skill: skillRef,
          proficiencyLevel: s.proficiencyLevel,
          context: s.context || '',
          selfAssessed: true
        });
      }
    }

    await employee.save();
    res.json({ success: true, data: employee });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
