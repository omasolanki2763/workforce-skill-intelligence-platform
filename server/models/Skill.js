const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  skillId: { type: String, unique: true, trim: true },
  name: { type: String, required: true, unique: true, trim: true },
  skillType: {
    type: String,
    enum: ['Technical', 'Soft', 'Management', 'Analytical', 'Domain/Tool-based'],
    required: true
  },
  category: { type: String, trim: true, default: '' },
  parentSkill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', default: null },
  synonyms: [{ type: String, trim: true }],
  proficiencyScale: { type: Number, default: 10 }, // max proficiency level
  isVerified: { type: Boolean, default: false },
  is_deleted: { type: Boolean, default: false }
}, { timestamps: true });

skillSchema.index({ is_deleted: 1, skillType: 1, category: 1 });
skillSchema.index({ name: 'text', synonyms: 'text' }); // text search

skillSchema.pre('save', async function (next) {
  if (this.isNew && !this.skillId) {
    const count = await mongoose.model('Skill').countDocuments();
    this.skillId = 'SKILL-' + String(count + 1).padStart(4, '0');
  }
  next();
});

module.exports = mongoose.model('Skill', skillSchema);
