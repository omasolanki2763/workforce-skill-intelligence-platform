/**
 * Run all seed scripts in dependency order:
 *   Skills → Departments → Roles → Frameworks → Employees
 *
 * Usage: node server/seeds/index.js
 *        npm run seed  (from server/)
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bisagn';

const seedSkills = require('./seedSkills');
const seedDepartments = require('./seedDepartments');
const seedRoles = require('./seedRoles');
const seedFrameworks = require('./seedFrameworks');
const seedEmployees = require('./seedEmployees');

async function run() {
  console.log('Connecting to MongoDB…');
  await mongoose.connect(MONGO_URI);
  console.log(`Connected → ${MONGO_URI}\n`);

  try {
    console.log('[1/5] Seeding Skills…');
    await seedSkills();

    console.log('[2/5] Seeding Departments…');
    await seedDepartments();

    console.log('[3/5] Seeding Roles…');
    await seedRoles();

    console.log('[4/5] Seeding SkillFrameworks…');
    await seedFrameworks();

    console.log('[5/5] Seeding Employees…');
    await seedEmployees();

    console.log('\nAll seeds complete.');
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected.');
  }
}

run();
