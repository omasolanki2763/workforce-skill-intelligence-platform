const seedRoles = async () => {
  const Role = require('../models/Role');
  const Department = require('../models/Department');

  const depts = await Department.find({});
  const deptMap = {};
  for (const d of depts) deptMap[d.code] = d._id;

  const roles = [
    {
      name: 'GIS Analyst',
      code: 'GIS-AN',
      deptCode: 'GIS',
      level: 'Mid-Level',
      requiredSkills: [
        { name: 'ArcGIS', weight: 0.3 },
        { name: 'QGIS', weight: 0.25 },
        { name: 'Remote Sensing', weight: 0.2 },
        { name: 'Spatial Analysis', weight: 0.25 },
      ],
    },
    {
      name: 'Senior GIS Developer',
      code: 'GIS-DEV-SR',
      deptCode: 'GIS',
      level: 'Senior',
      requiredSkills: [
        { name: 'ArcGIS', weight: 0.2 },
        { name: 'Python', weight: 0.25 },
        { name: 'PostGIS', weight: 0.2 },
        { name: 'REST APIs', weight: 0.15 },
        { name: 'JavaScript', weight: 0.2 },
      ],
    },
    {
      name: 'Remote Sensing Specialist',
      code: 'RS-SPEC',
      deptCode: 'RS',
      level: 'Mid-Level',
      requiredSkills: [
        { name: 'ERDAS IMAGINE', weight: 0.3 },
        { name: 'Remote Sensing', weight: 0.35 },
        { name: 'Python', weight: 0.2 },
        { name: 'Image Processing', weight: 0.15 },
      ],
    },
    {
      name: 'Data Scientist',
      code: 'DA-DS',
      deptCode: 'DA',
      level: 'Mid-Level',
      requiredSkills: [
        { name: 'Python', weight: 0.3 },
        { name: 'Machine Learning', weight: 0.3 },
        { name: 'Deep Learning', weight: 0.2 },
        { name: 'SQL', weight: 0.1 },
        { name: 'Data Visualization', weight: 0.1 },
      ],
    },
    {
      name: 'ML Engineer',
      code: 'DA-MLE',
      deptCode: 'DA',
      level: 'Senior',
      requiredSkills: [
        { name: 'Python', weight: 0.25 },
        { name: 'Machine Learning', weight: 0.25 },
        { name: 'TensorFlow', weight: 0.2 },
        { name: 'MLOps', weight: 0.15 },
        { name: 'Docker', weight: 0.15 },
      ],
    },
    {
      name: 'System Administrator',
      code: 'IT-SA',
      deptCode: 'IT',
      level: 'Mid-Level',
      requiredSkills: [
        { name: 'Linux', weight: 0.3 },
        { name: 'Networking', weight: 0.25 },
        { name: 'Cloud Computing', weight: 0.25 },
        { name: 'Security Best Practices', weight: 0.2 },
      ],
    },
    {
      name: 'DevOps Engineer',
      code: 'IT-DEVOPS',
      deptCode: 'IT',
      level: 'Senior',
      requiredSkills: [
        { name: 'Docker', weight: 0.2 },
        { name: 'Kubernetes', weight: 0.2 },
        { name: 'CI/CD', weight: 0.25 },
        { name: 'Linux', weight: 0.2 },
        { name: 'Azure', weight: 0.15 },
      ],
    },
    {
      name: 'HR Manager',
      code: 'HR-MGR',
      deptCode: 'HR',
      level: 'Senior',
      requiredSkills: [
        { name: 'Talent Acquisition', weight: 0.25 },
        { name: 'Employee Relations', weight: 0.25 },
        { name: 'Performance Management', weight: 0.25 },
        { name: 'Communication', weight: 0.25 },
      ],
    },
    {
      name: 'Research Scientist',
      code: 'RD-RS',
      deptCode: 'RD',
      level: 'Senior',
      requiredSkills: [
        { name: 'Python', weight: 0.25 },
        { name: 'Remote Sensing', weight: 0.3 },
        { name: 'Research Skills', weight: 0.25 },
        { name: 'Data Analysis', weight: 0.2 },
      ],
    },
    {
      name: 'Junior Software Engineer',
      code: 'IT-JSE',
      deptCode: 'IT',
      level: 'Entry-Level',
      requiredSkills: [
        { name: 'JavaScript', weight: 0.3 },
        { name: 'Python', weight: 0.3 },
        { name: 'REST APIs', weight: 0.2 },
        { name: 'Git', weight: 0.2 },
      ],
    },
  ];

  const ops = roles.map(({ deptCode, ...r }) => ({
    updateOne: {
      filter: { code: r.code },
      update: { $setOnInsert: { ...r, department: deptMap[deptCode] } },
      upsert: true,
    },
  }));

  await Role.bulkWrite(ops);
  const count = await Role.countDocuments({ is_deleted: { $ne: true } });
  console.log(`  Roles: ${count} documents`);
};

module.exports = seedRoles;
