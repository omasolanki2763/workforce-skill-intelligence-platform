const seedFrameworks = async () => {
  const SkillFramework = require('../models/SkillFramework');
  const Role = require('../models/Role');
  const Department = require('../models/Department');
  const Skill = require('../models/Skill');

  const roles = await Role.find({});
  const roleMap = {};
  for (const r of roles) roleMap[r.code] = r._id;

  const depts = await Department.find({});
  const deptMap = {};
  for (const d of depts) deptMap[d.code] = d._id;

  // Helper: resolve skill ObjectId by name (case-insensitive), or skip if not found
  const resolveSkill = async (name) => {
    const s = await Skill.findOne({ name: new RegExp(`^${name}$`, 'i') }).select('_id').lean();
    return s?._id || null;
  };

  const frameworks = [
    {
      name: 'GIS Analyst Framework',
      version: '1.0',
      roleCode: 'GIS-AN',
      deptCode: 'GIS',
      skillDefs: [
        { name: 'ArcGIS', requiredProficiency: 7, importance: 'Critical', weight: 0.3 },
        { name: 'QGIS', requiredProficiency: 6, importance: 'High', weight: 0.25 },
        { name: 'Remote Sensing', requiredProficiency: 5, importance: 'High', weight: 0.2 },
        { name: 'Spatial Analysis', requiredProficiency: 6, importance: 'Critical', weight: 0.25 },
      ],
    },
    {
      name: 'Data Scientist Framework',
      version: '1.0',
      roleCode: 'DA-DS',
      deptCode: 'DA',
      skillDefs: [
        { name: 'Python', requiredProficiency: 7, importance: 'Critical', weight: 0.3 },
        { name: 'Machine Learning', requiredProficiency: 7, importance: 'Critical', weight: 0.3 },
        { name: 'Deep Learning', requiredProficiency: 5, importance: 'High', weight: 0.2 },
        { name: 'SQL', requiredProficiency: 5, importance: 'Medium', weight: 0.1 },
        { name: 'Data Visualization', requiredProficiency: 5, importance: 'Medium', weight: 0.1 },
      ],
    },
    {
      name: 'DevOps Engineer Framework',
      version: '1.0',
      roleCode: 'IT-DEVOPS',
      deptCode: 'IT',
      skillDefs: [
        { name: 'Docker', requiredProficiency: 7, importance: 'Critical', weight: 0.2 },
        { name: 'Kubernetes', requiredProficiency: 6, importance: 'Critical', weight: 0.2 },
        { name: 'CI/CD', requiredProficiency: 7, importance: 'Critical', weight: 0.25 },
        { name: 'Linux', requiredProficiency: 7, importance: 'High', weight: 0.2 },
        { name: 'Azure', requiredProficiency: 5, importance: 'Medium', weight: 0.15 },
      ],
    },
  ];

  for (const fw of frameworks) {
    const { skillDefs, roleCode, deptCode, ...rest } = fw;

    // Resolve skill ObjectIds
    const skills = [];
    for (const sd of skillDefs) {
      const skillId = await resolveSkill(sd.name);
      if (skillId) {
        skills.push({
          skill: skillId,
          requiredProficiency: sd.requiredProficiency,
          importance: sd.importance,
          weight: sd.weight,
        });
      }
    }

    await SkillFramework.updateOne(
      { name: rest.name, version: rest.version },
      {
        $setOnInsert: {
          ...rest,
          role: roleMap[roleCode],
          department: deptMap[deptCode],
          skills,
          isActive: true,
        },
      },
      { upsert: true }
    );
  }

  const count = await SkillFramework.countDocuments();
  console.log(`  SkillFrameworks: ${count} documents`);
};

module.exports = seedFrameworks;
