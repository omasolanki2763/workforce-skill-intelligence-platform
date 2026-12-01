import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { FaPlus, FaTrash, FaSave, FaDownload } from 'react-icons/fa';
import { skillFrameworkAPI, roleAPI, departmentAPI, skillAPI } from '../../services/api';

const IMPORTANCE = ['Critical', 'High', 'Medium', 'Low'];

export default function SkillFrameworkEditor() {
  const [frameworks, setFrameworks] = useState([]);
  const [roles, setRoles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [skillSuggestions, setSkillSuggestions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ name: '', version: '1.0', role: '', department: '', skills: [] });
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [skillSearch, setSkillSearch] = useState('');

  useEffect(() => {
    Promise.all([
      skillFrameworkAPI.getAll(),
      roleAPI.getAll(),
      departmentAPI.getAll(),
    ])
      .then(([fw, r, d]) => {
        setFrameworks(fw.data.data || fw.data || []);
        setRoles(r.data.data || r.data || []);
        setDepartments(d.data.data || d.data || []);
      })
      .catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!skillSearch.trim()) { setSkillSuggestions([]); return; }
    const t = setTimeout(async () => {
      try {
        const { data } = await skillAPI.getAll({ search: skillSearch, limit: 10 });
        setSkillSuggestions(data.data || data || []);
      } catch { /* ignore */ }
    }, 300);
    return () => clearTimeout(t);
  }, [skillSearch]);

  const openFramework = (fw) => {
    setSelected(fw);
    setForm({
      name: fw.name,
      version: fw.version || '1.0',
      role: fw.role?._id || fw.role || '',
      department: fw.department?._id || fw.department || '',
      skills: (fw.skills || []).map((s) => ({
        skill: s.skill?._id || s.skill,
        skillName: s.skill?.name || s.skillName || '',
        requiredProficiency: s.requiredProficiency || 5,
        importance: s.importance || 'Medium',
        weight: s.weight || 0.2,
      })),
    });
  };

  const newFramework = () => {
    setSelected(null);
    setForm({ name: '', version: '1.0', role: '', department: '', skills: [] });
  };

  const addSkill = (skill) => {
    if (form.skills.find((s) => s.skill === skill._id)) {
      toast.error('Skill already added');
      return;
    }
    setForm((prev) => ({
      ...prev,
      skills: [
        ...prev.skills,
        { skill: skill._id, skillName: skill.name, requiredProficiency: 5, importance: 'Medium', weight: 0.2 },
      ],
    }));
    setSkillSearch('');
    setSkillSuggestions([]);
  };

  const updateSkillRow = (idx, field, value) => {
    setForm((prev) => {
      const skills = [...prev.skills];
      skills[idx] = { ...skills[idx], [field]: value };
      return { ...prev, skills };
    });
  };

  const removeSkill = (idx) => {
    setForm((prev) => ({ ...prev, skills: prev.skills.filter((_, i) => i !== idx) }));
  };

  const handleSave = async () => {
    if (!form.name.trim()) return toast.error('Framework name is required');
    if (!form.role) return toast.error('Role is required');
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        version: form.version,
        role: form.role,
        department: form.department || undefined,
        skills: form.skills.map(({ skillName, ...s }) => ({ ...s, weight: Number(s.weight) })),
        isActive: true,
      };
      if (selected) {
        await skillFrameworkAPI.update(selected._id, payload);
        toast.success('Framework updated');
      } else {
        await skillFrameworkAPI.create(payload);
        toast.success('Framework created');
      }
      const { data } = await skillFrameworkAPI.getAll();
      setFrameworks(data.data || data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async (fw) => {
    try {
      const { data } = await skillFrameworkAPI.exportCsv(fw._id);
      const url = URL.createObjectURL(new Blob([data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fw.name.replace(/\s+/g, '_')}_framework.csv`;
      a.click();
    } catch {
      toast.error('Export failed');
    }
  };

  if (loading) return <div className="p-12 text-center text-gray-400">Loading…</div>;

  return (
    <div className="p-6 flex gap-6">
      {/* Left: Framework list */}
      <div className="w-72 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-800">Frameworks</h2>
          <button
            onClick={newFramework}
            className="flex items-center gap-1 text-sm px-3 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <FaPlus size={11} /> New
          </button>
        </div>
        <div className="space-y-2">
          {frameworks.map((fw) => (
            <div
              key={fw._id}
              className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                selected?._id === fw._id
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
              onClick={() => openFramework(fw)}
            >
              <p className="font-medium text-sm text-gray-800 truncate">{fw.name}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                v{fw.version} · {fw.skills?.length || 0} skills
              </p>
              <button
                onClick={(e) => { e.stopPropagation(); handleExport(fw); }}
                className="mt-1.5 flex items-center gap-1 text-xs text-primary-600 hover:underline"
              >
                <FaDownload size={10} /> Export CSV
              </button>
            </div>
          ))}
          {frameworks.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-6">No frameworks yet</p>
          )}
        </div>
      </div>

      {/* Right: Editor */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-gray-900">
            {selected ? 'Edit Framework' : 'New Framework'}
          </h1>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50"
          >
            <FaSave size={14} />
            {saving ? 'Saving…' : 'Save Framework'}
          </button>
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Framework Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              placeholder="e.g. GIS Analyst v2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Version</label>
            <input
              type="text"
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Select role…</option>
              {roles.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Any department</option>
              {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
            </select>
          </div>
        </div>

        {/* Skill search */}
        <div className="mb-4 relative">
          <label className="block text-sm font-medium text-gray-700 mb-1">Add Skills</label>
          <input
            type="text"
            value={skillSearch}
            onChange={(e) => setSkillSearch(e.target.value)}
            placeholder="Search and add skills…"
            className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {skillSuggestions.length > 0 && (
            <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden">
              {skillSuggestions.map((s) => (
                <button
                  key={s._id}
                  onClick={() => addSkill(s)}
                  className="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex justify-between"
                >
                  <span>{s.name}</span>
                  <span className="text-xs text-gray-400">{s.skillType}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Skills table */}
        {form.skills.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">
            No skills added — search above to add skills to this framework
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left pb-2 font-semibold text-gray-600">Skill</th>
                <th className="text-left pb-2 font-semibold text-gray-600 w-32">Min. Proficiency</th>
                <th className="text-left pb-2 font-semibold text-gray-600 w-28">Importance</th>
                <th className="text-left pb-2 font-semibold text-gray-600 w-24">Weight</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {form.skills.map((s, idx) => (
                <tr key={idx}>
                  <td className="py-2 pr-4 font-medium text-gray-800">{s.skillName}</td>
                  <td className="py-2 pr-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={s.requiredProficiency}
                        onChange={(e) => updateSkillRow(idx, 'requiredProficiency', Number(e.target.value))}
                        className="w-20"
                      />
                      <span className="text-xs text-gray-600 w-4">{s.requiredProficiency}</span>
                    </div>
                  </td>
                  <td className="py-2 pr-4">
                    <select
                      value={s.importance}
                      onChange={(e) => updateSkillRow(idx, 'importance', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-200 rounded-lg text-xs"
                    >
                      {IMPORTANCE.map((i) => <option key={i}>{i}</option>)}
                    </select>
                  </td>
                  <td className="py-2 pr-4">
                    <input
                      type="number"
                      step={0.05}
                      min={0}
                      max={1}
                      value={s.weight}
                      onChange={(e) => updateSkillRow(idx, 'weight', e.target.value)}
                      className="w-full px-2 py-1 border border-gray-200 rounded-lg text-xs"
                    />
                  </td>
                  <td className="py-2">
                    <button
                      onClick={() => removeSkill(idx)}
                      className="text-red-400 hover:text-red-600"
                    >
                      <FaTrash size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
