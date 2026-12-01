const seedDepartments = async () => {
  const Department = require('../models/Department');

  const departments = [
    {
      code: 'GIS',
      name: 'GIS & Geospatial Technology',
      description: 'Geographic Information Systems, remote sensing, and spatial analysis',
    },
    {
      code: 'RS',
      name: 'Remote Sensing',
      description: 'Satellite imagery processing, photogrammetry, and earth observation',
    },
    {
      code: 'IT',
      name: 'IT Infrastructure',
      description: 'Systems, networking, cloud, and enterprise IT operations',
    },
    {
      code: 'DA',
      name: 'Data Analytics',
      description: 'Data science, machine learning, and business intelligence',
    },
    {
      code: 'HR',
      name: 'Human Resources',
      description: 'Recruitment, talent management, and employee relations',
    },
    {
      code: 'RD',
      name: 'Research & Development',
      description: 'Applied research in geospatial and earth observation technologies',
    },
  ];

  const ops = departments.map((d) => ({
    updateOne: {
      filter: { code: d.code },
      update: { $setOnInsert: d },
      upsert: true,
    },
  }));

  await Department.bulkWrite(ops);
  const count = await Department.countDocuments({ is_deleted: { $ne: true } });
  console.log(`  Departments: ${count} documents`);
};

module.exports = seedDepartments;
