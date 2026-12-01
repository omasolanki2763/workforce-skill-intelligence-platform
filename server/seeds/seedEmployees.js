const fs = require('fs');
const path = require('path');

const seedEmployees = async () => {
  const Employee = require('../models/Employee');
  const Skill = require('../models/Skill');
  const Department = require('../models/Department');

  const csvPath = path.join(__dirname, '../../data/employees_dataset.csv');
  if (!fs.existsSync(csvPath)) {
    console.warn('employees_dataset.csv not found — skipping employee seed');
    return;
  }

  // Pre-build skill name → ObjectId map
  const allSkills = await Skill.find({}).select('_id name').lean();
  const skillIndex = {};
  for (const s of allSkills) skillIndex[s.name.toLowerCase()] = s._id;

  const depts = await Department.find({}).select('_id code').lean();
  const deptIds = depts.map((d) => d._id);

  const lines = fs.readFileSync(csvPath, 'utf-8').split('\n').slice(1);
  const ops = [];
  let seeded = 0;

  for (const line of lines) {
    if (!line.trim()) continue;
    // CSV format: employee_id,employee_name,skillset,status
    const idx = line.indexOf(',');
    const afterId = line.slice(idx + 1);
    const idx2 = afterId.indexOf(',');
    const employeeId = line.slice(0, idx).trim();
    const employeeName = afterId.slice(0, idx2).trim();
    const rest = afterId.slice(idx2 + 1);
    const lastComma = rest.lastIndexOf(',');
    const skillsetStr = rest.slice(0, lastComma).trim();
    const status = rest.slice(lastComma + 1).trim() || 'active';

    // Parse skillset: "Python:7; Docker:5; ..."
    const skills = [];
    for (const pair of skillsetStr.split(';')) {
      const [rawName, rawLevel] = pair.split(':');
      if (!rawName) continue;
      const name = rawName.trim();
      const proficiencyLevel = parseInt(rawLevel?.trim()) || 5;
      const skillObjId = skillIndex[name.toLowerCase()];
      if (skillObjId) {
        skills.push({ skill: skillObjId, proficiencyLevel, selfAssessed: true });
      }
    }

    // Assign random department for demo
    const department = deptIds[seeded % deptIds.length];

    ops.push({
      updateOne: {
        filter: { employeeCode: employeeId },
        update: {
          $setOnInsert: {
            employeeCode: employeeId,
            fullName: employeeName,
            department,
            skills,
            is_deleted: false,
          },
        },
        upsert: true,
      },
    });

    seeded++;

    // Only seed first 200 for performance
    if (seeded >= 200) break;

    if (ops.length >= 50) {
      await Employee.bulkWrite(ops);
      ops.length = 0;
    }
  }

  if (ops.length) await Employee.bulkWrite(ops);

  const count = await Employee.countDocuments({ is_deleted: { $ne: true } });
  console.log(`  Employees: ${count} documents (seeded ${seeded} from CSV)`);
};

module.exports = seedEmployees;
