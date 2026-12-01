const fs = require('fs');
const path = require('path');

// skillType normaliser
const normaliseType = (raw = '') => {
  const t = raw.trim();
  const map = {
    'Technical': 'Technical',
    'Soft': 'Soft',
    'Management': 'Management',
    'Analytical': 'Analytical',
    'Domain/Tool-based': 'Domain/Tool-based',
  };
  return map[t] || 'Domain/Tool-based';
};

const seedSkills = async () => {
  const Skill = require('../models/Skill');
  const csvPath = path.join(__dirname, '../../data/skills_dataset.csv');

  if (!fs.existsSync(csvPath)) {
    console.warn('skills_dataset.csv not found — skipping skill seed');
    return;
  }

  const lines = fs.readFileSync(csvPath, 'utf-8').split('\n').slice(1); // skip header
  const ops = [];

  for (const line of lines) {
    if (!line.trim()) continue;
    const parts = line.split(',');
    const skillId = parts[0]?.trim();
    const name = parts[1]?.trim();
    const skillType = normaliseType(parts[2]);

    if (!skillId || !name) continue;

    ops.push({
      updateOne: {
        filter: { skillId },
        update: { $setOnInsert: { skillId, name, skillType } },
        upsert: true,
      },
    });

    // batch write every 500
    if (ops.length >= 500) {
      await Skill.bulkWrite(ops);
      ops.length = 0;
    }
  }

  if (ops.length) await Skill.bulkWrite(ops);

  const count = await Skill.countDocuments();
  console.log(`  Skills: ${count} documents`);
};

module.exports = seedSkills;
