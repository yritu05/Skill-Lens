import React, { useState } from 'react';
import type { ResumeData, WorkExperience, Education, SkillCategory, Project, Certification } from '~/../types/builder';
import { generateUUID } from '~/lib/utils';
import { useOllamaStore } from '~/lib/ollamaStore';
import { runOllamaPrompt } from '~/lib/ollama';

interface ResumeFormProps {
    data: ResumeData;
    onChange: (updated: ResumeData) => void;
}

export const ResumeForm: React.FC<ResumeFormProps> = ({ data, onChange }) => {
    const [activeSection, setActiveSection] = useState<string>('profile');
    const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
    const [summaryPrompt, setSummaryPrompt] = useState('');
    const [showSummaryAiBox, setShowSummaryAiBox] = useState(false);
    const [newSkillInput, setNewSkillInput] = useState<{ [categoryId: string]: string }>({});

    // Profile updates
    const handleProfileChange = (field: keyof ResumeData['profile'], value: string) => {
        onChange({
            ...data,
            profile: {
                ...data.profile,
                [field]: value,
            },
        });
    };

    // AI Summary Generator
    const handleGenerateSummary = async () => {
        setIsGeneratingSummary(true);
        try {
            const role = data.profile.jobTitle || 'Software Professional';
            const experiencesSummary = data.experiences
                .filter(e => e.role || e.company)
                .map(e => `${e.role} at ${e.company}`)
                .join(', ');
            const skillsSummary = data.skillCategories
                .flatMap(c => c.skills)
                .slice(0, 8)
                .join(', ');

            const prompt = `Write a compelling, high-impact, professional 2-3 sentence ATS resume summary for a ${role}. 
Experience highlights: ${experiencesSummary || 'Experienced specialist'}. 
Core skills: ${skillsSummary || 'Industry best practices'}.
${summaryPrompt ? `Additional instructions/focus: ${summaryPrompt}` : ''}
Return ONLY the summary paragraph without quotes or extra text.`;

            const { endpoint, selectedModel } = useOllamaStore.getState();
            const text = await runOllamaPrompt({ endpoint, model: selectedModel, prompt, temperature: 0.6 });
            if (text.trim()) {
                handleProfileChange('summary', text.trim());
                setShowSummaryAiBox(false);
                setSummaryPrompt('');
            }
        } catch (err) {
            console.error('Failed to generate summary with AI:', err);
        } finally {
            setIsGeneratingSummary(false);
        }
    };

    // Work Experience helpers
    const addExperience = () => {
        const newExp: WorkExperience = {
            id: generateUUID(),
            company: '',
            role: '',
            location: '',
            startDate: '',
            endDate: '',
            current: false,
            description: '',
            highlights: [''],
        };
        onChange({
            ...data,
            experiences: [...data.experiences, newExp],
        });
    };

    const updateExperience = (id: string, updates: Partial<WorkExperience>) => {
        onChange({
            ...data,
            experiences: data.experiences.map((exp) =>
                exp.id === id ? { ...exp, ...updates } : exp
            ),
        });
    };

    const removeExperience = (id: string) => {
        onChange({
            ...data,
            experiences: data.experiences.filter((exp) => exp.id !== id),
        });
    };

    const addExpHighlight = (expId: string) => {
        const exp = data.experiences.find((e) => e.id === expId);
        if (!exp) return;
        updateExperience(expId, {
            highlights: [...exp.highlights, ''],
        });
    };

    const updateExpHighlight = (expId: string, index: number, value: string) => {
        const exp = data.experiences.find((e) => e.id === expId);
        if (!exp) return;
        const newHighlights = [...exp.highlights];
        newHighlights[index] = value;
        updateExperience(expId, { highlights: newHighlights });
    };

    const removeExpHighlight = (expId: string, index: number) => {
        const exp = data.experiences.find((e) => e.id === expId);
        if (!exp) return;
        const newHighlights = exp.highlights.filter((_, i) => i !== index);
        updateExperience(expId, { highlights: newHighlights });
    };

    // Education helpers
    const addEducation = () => {
        const newEdu: Education = {
            id: generateUUID(),
            institution: '',
            degree: '',
            field: '',
            location: '',
            startDate: '',
            endDate: '',
            gpa: '',
            highlights: [],
        };
        onChange({
            ...data,
            education: [...data.education, newEdu],
        });
    };

    const updateEducation = (id: string, updates: Partial<Education>) => {
        onChange({
            ...data,
            education: data.education.map((edu) =>
                edu.id === id ? { ...edu, ...updates } : edu
            ),
        });
    };

    const removeEducation = (id: string) => {
        onChange({
            ...data,
            education: data.education.filter((edu) => edu.id !== id),
        });
    };

    // Skills helpers
    const addSkillCategory = () => {
        const newCat: SkillCategory = {
            id: generateUUID(),
            category: 'New Category',
            skills: [],
        };
        onChange({
            ...data,
            skillCategories: [...data.skillCategories, newCat],
        });
    };

    const updateSkillCategory = (id: string, category: string) => {
        onChange({
            ...data,
            skillCategories: data.skillCategories.map((c) =>
                c.id === id ? { ...c, category } : c
            ),
        });
    };

    const removeSkillCategory = (id: string) => {
        onChange({
            ...data,
            skillCategories: data.skillCategories.filter((c) => c.id !== id),
        });
    };

    const addSkillToCategory = (categoryId: string, skill: string) => {
        if (!skill.trim()) return;
        const cat = data.skillCategories.find((c) => c.id === categoryId);
        if (!cat) return;
        if (cat.skills.includes(skill.trim())) return;
        onChange({
            ...data,
            skillCategories: data.skillCategories.map((c) =>
                c.id === categoryId ? { ...c, skills: [...c.skills, skill.trim()] } : c
            ),
        });
        setNewSkillInput({ ...newSkillInput, [categoryId]: '' });
    };

    const removeSkillFromCategory = (categoryId: string, skillIndex: number) => {
        const cat = data.skillCategories.find((c) => c.id === categoryId);
        if (!cat) return;
        const newSkills = cat.skills.filter((_, i) => i !== skillIndex);
        onChange({
            ...data,
            skillCategories: data.skillCategories.map((c) =>
                c.id === categoryId ? { ...c, skills: newSkills } : c
            ),
        });
    };

    // Projects helpers
    const addProject = () => {
        const newProj: Project = {
            id: generateUUID(),
            name: '',
            technologies: '',
            link: '',
            description: '',
            highlights: [''],
        };
        onChange({
            ...data,
            projects: [...data.projects, newProj],
        });
    };

    const updateProject = (id: string, updates: Partial<Project>) => {
        onChange({
            ...data,
            projects: data.projects.map((p) =>
                p.id === id ? { ...p, ...updates } : p
            ),
        });
    };

    const removeProject = (id: string) => {
        onChange({
            ...data,
            projects: data.projects.filter((p) => p.id !== id),
        });
    };

    const addProjHighlight = (projId: string) => {
        const proj = data.projects.find((p) => p.id === projId);
        if (!proj) return;
        updateProject(projId, {
            highlights: [...proj.highlights, ''],
        });
    };

    const updateProjHighlight = (projId: string, index: number, value: string) => {
        const proj = data.projects.find((p) => p.id === projId);
        if (!proj) return;
        const newHighlights = [...proj.highlights];
        newHighlights[index] = value;
        updateProject(projId, { highlights: newHighlights });
    };

    const removeProjHighlight = (projId: string, index: number) => {
        const proj = data.projects.find((p) => p.id === projId);
        if (!proj) return;
        const newHighlights = proj.highlights.filter((_, i) => i !== index);
        updateProject(projId, { highlights: newHighlights });
    };

    // Certifications helpers
    const addCertification = () => {
        const newCert: Certification = {
            id: generateUUID(),
            name: '',
            issuer: '',
            date: '',
            link: '',
        };
        onChange({
            ...data,
            certifications: [...data.certifications, newCert],
        });
    };

    const updateCertification = (id: string, updates: Partial<Certification>) => {
        onChange({
            ...data,
            certifications: data.certifications.map((c) =>
                c.id === id ? { ...c, ...updates } : c
            ),
        });
    };

    const removeCertification = (id: string) => {
        onChange({
            ...data,
            certifications: data.certifications.filter((c) => c.id !== id),
        });
    };

    const sections = [
        { id: 'profile', label: 'Personal Info', icon: '👤' },
        { id: 'summary', label: 'Summary', icon: '📝' },
        { id: 'experience', label: `Experience (${data.experiences.length})`, icon: '💼' },
        { id: 'education', label: `Education (${data.education.length})`, icon: '🎓' },
        { id: 'skills', label: `Skills (${data.skillCategories.flatMap(c => c.skills).length})`, icon: '⚡' },
        { id: 'projects', label: `Projects (${data.projects.length})`, icon: '🚀' },
        { id: 'certifications', label: `Certifications (${data.certifications.length})`, icon: '🏆' },
    ];

    return (
        <div className="flex flex-col bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden h-full">
            {/* Section Tabs Navigation */}
            <div className="flex overflow-x-auto border-b border-gray-200 bg-gray-50/70 p-2 gap-1.5 scrollbar-thin">
                {sections.map((section) => (
                    <button
                        key={section.id}
                        onClick={() => setActiveSection(section.id)}
                        className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap transition-all cursor-pointer ${
                            activeSection === section.id
                                ? 'bg-white text-indigo-600 shadow-sm border border-gray-200'
                                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                    >
                        <span>{section.icon}</span>
                        <span>{section.label}</span>
                    </button>
                ))}
            </div>

            {/* Form Content Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6 max-h-[calc(100vh-280px)] scrollbar-thin">
                {/* 1. PERSONAL INFO SECTION */}
                {activeSection === 'profile' && (
                    <div className="space-y-4 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">Personal & Contact Information</h3>
                                <p className="text-xs text-gray-500">Provide basic contact information for recruiters.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Full Name *</label>
                                <input
                                    type="text"
                                    value={data.profile.fullName}
                                    onChange={(e) => handleProfileChange('fullName', e.target.value)}
                                    placeholder="e.g. Alex Chen"
                                    className="w-full text-sm p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Professional Job Title *</label>
                                <input
                                    type="text"
                                    value={data.profile.jobTitle}
                                    onChange={(e) => handleProfileChange('jobTitle', e.target.value)}
                                    placeholder="e.g. Senior Full-Stack Engineer"
                                    className="w-full text-sm p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Email Address *</label>
                                <input
                                    type="email"
                                    value={data.profile.email}
                                    onChange={(e) => handleProfileChange('email', e.target.value)}
                                    placeholder="e.g. alex.chen@example.com"
                                    className="w-full text-sm p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Phone Number</label>
                                <input
                                    type="tel"
                                    value={data.profile.phone}
                                    onChange={(e) => handleProfileChange('phone', e.target.value)}
                                    placeholder="e.g. +1 (555) 349-2810"
                                    className="w-full text-sm p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Location / City, Country</label>
                                <input
                                    type="text"
                                    value={data.profile.location}
                                    onChange={(e) => handleProfileChange('location', e.target.value)}
                                    placeholder="e.g. San Francisco, CA (Open to Remote)"
                                    className="w-full text-sm p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Portfolio / Personal Website</label>
                                <input
                                    type="url"
                                    value={data.profile.website}
                                    onChange={(e) => handleProfileChange('website', e.target.value)}
                                    placeholder="e.g. https://alexchen.dev"
                                    className="w-full text-sm p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">LinkedIn Profile</label>
                                <input
                                    type="text"
                                    value={data.profile.linkedin}
                                    onChange={(e) => handleProfileChange('linkedin', e.target.value)}
                                    placeholder="e.g. linkedin.com/in/alexchen"
                                    className="w-full text-sm p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">GitHub / Code Profile</label>
                                <input
                                    type="text"
                                    value={data.profile.github}
                                    onChange={(e) => handleProfileChange('github', e.target.value)}
                                    placeholder="e.g. github.com/alexchen"
                                    className="w-full text-sm p-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* 2. SUMMARY SECTION */}
                {activeSection === 'summary' && (
                    <div className="space-y-4 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">Professional Summary</h3>
                                <p className="text-xs text-gray-500">A concise 2-4 sentence overview highlighting your core value and achievements.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowSummaryAiBox(!showSummaryAiBox)}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg transition-all cursor-pointer border border-indigo-200"
                            >
                                <span>✨ AI Assistant</span>
                            </button>
                        </div>

                        {showSummaryAiBox && (
                            <div className="p-4 bg-indigo-50/80 rounded-xl border border-indigo-200 space-y-3">
                                <div className="flex justify-between items-center">
                                    <h4 className="text-xs font-bold text-indigo-900">✨ AI Summary Generator</h4>
                                    <span className="text-[10px] text-indigo-600 bg-indigo-100 px-2 py-0.5 rounded-full font-semibold">Puter AI</span>
                                </div>
                                <input
                                    type="text"
                                    value={summaryPrompt}
                                    onChange={(e) => setSummaryPrompt(e.target.value)}
                                    placeholder="Optional: Enter focus areas, years of exp, or key achievements..."
                                    className="w-full text-xs p-2.5 rounded-lg border border-indigo-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                />
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setShowSummaryAiBox(false)}
                                        className="text-xs px-3 py-1.5 text-gray-600 hover:text-gray-800 font-medium"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleGenerateSummary}
                                        disabled={isGeneratingSummary}
                                        className="text-xs px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                                    >
                                        {isGeneratingSummary ? 'Generating...' : 'Generate with AI'}
                                    </button>
                                </div>
                            </div>
                        )}

                        <div>
                            <textarea
                                rows={6}
                                value={data.profile.summary}
                                onChange={(e) => handleProfileChange('summary', e.target.value)}
                                placeholder="Results-driven professional with 5+ years of experience in..."
                                className="w-full text-sm p-4 rounded-xl border border-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 leading-relaxed"
                            />
                            <p className="text-[11px] text-gray-400 mt-1 text-right">
                                {data.profile.summary.length} characters • Recommended: 200 - 450 characters
                            </p>
                        </div>
                    </div>
                )}

                {/* 3. WORK EXPERIENCE SECTION */}
                {activeSection === 'experience' && (
                    <div className="space-y-6 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">Work Experience</h3>
                                <p className="text-xs text-gray-500">List relevant work history with quantified achievements.</p>
                            </div>
                            <button
                                type="button"
                                onClick={addExperience}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                            >
                                <span>+ Add Position</span>
                            </button>
                        </div>

                        {data.experiences.length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                                <p className="text-sm font-semibold text-gray-600">No work experience added yet</p>
                                <button
                                    type="button"
                                    onClick={addExperience}
                                    className="mt-2 text-xs text-indigo-600 hover:underline font-bold"
                                >
                                    + Add your first work experience
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {data.experiences.map((exp, index) => (
                                    <div key={exp.id} className="p-4 bg-gray-50/70 rounded-2xl border border-gray-200 relative group space-y-4">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                                                Position #{index + 1}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeExperience(exp.id)}
                                                className="text-xs text-rose-500 hover:text-rose-700 font-semibold p-1 hover:bg-rose-50 rounded-md transition-colors"
                                                title="Delete Position"
                                            >
                                                ✕ Remove
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Company / Organization *</label>
                                                <input
                                                    type="text"
                                                    value={exp.company}
                                                    onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                                                    placeholder="e.g. Google, TechFlow Systems"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Role / Job Title *</label>
                                                <input
                                                    type="text"
                                                    value={exp.role}
                                                    onChange={(e) => updateExperience(exp.id, { role: e.target.value })}
                                                    placeholder="e.g. Senior Frontend Engineer"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Location</label>
                                                <input
                                                    type="text"
                                                    value={exp.location}
                                                    onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                                                    placeholder="e.g. San Francisco, CA / Remote"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div className="flex gap-2 items-end">
                                                <div className="flex-1">
                                                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Start Date</label>
                                                    <input
                                                        type="text"
                                                        value={exp.startDate}
                                                        onChange={(e) => updateExperience(exp.id, { startDate: e.target.value })}
                                                        placeholder="e.g. 2022 or Jan 2022"
                                                        className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                    />
                                                </div>
                                                <div className="flex-1">
                                                    <label className="block text-[11px] font-bold text-gray-700 mb-1">End Date</label>
                                                    <input
                                                        type="text"
                                                        value={exp.current ? 'Present' : exp.endDate}
                                                        onChange={(e) => updateExperience(exp.id, { endDate: e.target.value, current: false })}
                                                        disabled={exp.current}
                                                        placeholder="e.g. 2024"
                                                        className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-500"
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                id={`current-${exp.id}`}
                                                checked={exp.current}
                                                onChange={(e) => updateExperience(exp.id, { current: e.target.checked, endDate: e.target.checked ? 'Present' : '' })}
                                                className="rounded text-indigo-600 focus:ring-indigo-500"
                                            />
                                            <label htmlFor={`current-${exp.id}`} className="text-xs font-semibold text-gray-700 cursor-pointer">
                                                I currently work here
                                            </label>
                                        </div>

                                        {/* Highlights / Bullet Points */}
                                        <div className="space-y-2 pt-2 border-t border-gray-200">
                                            <div className="flex justify-between items-center">
                                                <label className="text-[11px] font-bold text-gray-700">
                                                    Key Accomplishments & Bullet Points
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() => addExpHighlight(exp.id)}
                                                    className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold"
                                                >
                                                    + Add Bullet Point
                                                </button>
                                            </div>

                                            {exp.highlights.map((highlight, hIndex) => (
                                                <div key={hIndex} className="flex items-start gap-2">
                                                    <span className="text-gray-400 mt-2 text-xs">•</span>
                                                    <textarea
                                                        rows={2}
                                                        value={highlight}
                                                        onChange={(e) => updateExpHighlight(exp.id, hIndex, e.target.value)}
                                                        placeholder="e.g. Increased system performance by 40% through code splitting and database query caching..."
                                                        className="flex-1 text-xs p-2 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeExpHighlight(exp.id, hIndex)}
                                                        className="text-gray-400 hover:text-rose-500 mt-2 text-xs px-1"
                                                        title="Delete Bullet"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* 4. EDUCATION SECTION */}
                {activeSection === 'education' && (
                    <div className="space-y-6 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">Education & Degrees</h3>
                                <p className="text-xs text-gray-500">List universities, colleges, degrees, and relevant honors.</p>
                            </div>
                            <button
                                type="button"
                                onClick={addEducation}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                            >
                                <span>+ Add Education</span>
                            </button>
                        </div>

                        {data.education.length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                                <p className="text-sm font-semibold text-gray-600">No education entries added yet</p>
                                <button
                                    type="button"
                                    onClick={addEducation}
                                    className="mt-2 text-xs text-indigo-600 hover:underline font-bold"
                                >
                                    + Add your degree or school
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {data.education.map((edu, index) => (
                                    <div key={edu.id} className="p-4 bg-gray-50/70 rounded-2xl border border-gray-200 space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                                                Education #{index + 1}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeEducation(edu.id)}
                                                className="text-xs text-rose-500 hover:text-rose-700 font-semibold p-1 hover:bg-rose-50 rounded-md"
                                            >
                                                ✕ Remove
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Institution / University *</label>
                                                <input
                                                    type="text"
                                                    value={edu.institution}
                                                    onChange={(e) => updateEducation(edu.id, { institution: e.target.value })}
                                                    placeholder="e.g. University of California, Berkeley"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Degree *</label>
                                                <input
                                                    type="text"
                                                    value={edu.degree}
                                                    onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                                                    placeholder="e.g. Bachelor of Science, Master of Science"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Field of Study</label>
                                                <input
                                                    type="text"
                                                    value={edu.field}
                                                    onChange={(e) => updateEducation(edu.id, { field: e.target.value })}
                                                    placeholder="e.g. Computer Science & Engineering"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <label className="block text-[11px] font-bold text-gray-700 mb-1">Graduation Year</label>
                                                    <input
                                                        type="text"
                                                        value={edu.endDate}
                                                        onChange={(e) => updateEducation(edu.id, { endDate: e.target.value })}
                                                        placeholder="e.g. 2024"
                                                        className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-bold text-gray-700 mb-1">GPA / Honors</label>
                                                    <input
                                                        type="text"
                                                        value={edu.gpa || ''}
                                                        onChange={(e) => updateEducation(edu.id, { gpa: e.target.value })}
                                                        placeholder="e.g. 3.8 / 4.0"
                                                        className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* 5. SKILLS SECTION */}
                {activeSection === 'skills' && (
                    <div className="space-y-6 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">Skills & Categories</h3>
                                <p className="text-xs text-gray-500">Group skills logically (e.g. Languages, Frameworks, Cloud, Databases).</p>
                            </div>
                            <button
                                type="button"
                                onClick={addSkillCategory}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                            >
                                <span>+ Add Skill Category</span>
                            </button>
                        </div>

                        <div className="space-y-4">
                            {data.skillCategories.map((category) => (
                                <div key={category.id} className="p-4 bg-gray-50/70 rounded-2xl border border-gray-200 space-y-3">
                                    <div className="flex justify-between items-center gap-2">
                                        <input
                                            type="text"
                                            value={category.category}
                                            onChange={(e) => updateSkillCategory(category.id, e.target.value)}
                                            placeholder="e.g. Languages & Frameworks"
                                            className="font-bold text-xs p-2 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500 flex-1"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeSkillCategory(category.id)}
                                            className="text-xs text-rose-500 hover:text-rose-700 font-semibold p-1 hover:bg-rose-50 rounded-md"
                                        >
                                            ✕ Remove Group
                                        </button>
                                    </div>

                                    {/* Skills chips */}
                                    <div className="flex flex-wrap gap-2 min-h-[32px] items-center">
                                        {category.skills.map((skill, sIndex) => (
                                            <span
                                                key={sIndex}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-gray-800 text-xs font-semibold rounded-lg border border-gray-300 shadow-2xs"
                                            >
                                                <span>{skill}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeSkillFromCategory(category.id, sIndex)}
                                                    className="text-gray-400 hover:text-rose-600 ml-1 text-xs"
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                    </div>

                                    {/* Add skill tag input */}
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={newSkillInput[category.id] || ''}
                                            onChange={(e) => setNewSkillInput({ ...newSkillInput, [category.id]: e.target.value })}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addSkillToCategory(category.id, newSkillInput[category.id] || '');
                                                }
                                            }}
                                            placeholder="Type a skill (e.g. React, Docker, Python) and press Enter or Add..."
                                            className="flex-1 text-xs p-2 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => addSkillToCategory(category.id, newSkillInput[category.id] || '')}
                                            className="text-xs px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg border border-indigo-200 transition-colors"
                                        >
                                            + Add Tag
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 6. PROJECTS SECTION */}
                {activeSection === 'projects' && (
                    <div className="space-y-6 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">Key Projects</h3>
                                <p className="text-xs text-gray-500">Highlight portfolio apps, open-source work, or enterprise projects.</p>
                            </div>
                            <button
                                type="button"
                                onClick={addProject}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                            >
                                <span>+ Add Project</span>
                            </button>
                        </div>

                        {data.projects.length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                                <p className="text-sm font-semibold text-gray-600">No projects added yet</p>
                                <button
                                    type="button"
                                    onClick={addProject}
                                    className="mt-2 text-xs text-indigo-600 hover:underline font-bold"
                                >
                                    + Add your first project
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {data.projects.map((proj, index) => (
                                    <div key={proj.id} className="p-4 bg-gray-50/70 rounded-2xl border border-gray-200 space-y-3">
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                                                Project #{index + 1}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeProject(proj.id)}
                                                className="text-xs text-rose-500 hover:text-rose-700 font-semibold p-1 hover:bg-rose-50 rounded-md"
                                            >
                                                ✕ Remove
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Project Name *</label>
                                                <input
                                                    type="text"
                                                    value={proj.name}
                                                    onChange={(e) => updateProject(proj.id, { name: e.target.value })}
                                                    placeholder="e.g. SkillLens AI, DataCanvas"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Technologies Used</label>
                                                <input
                                                    type="text"
                                                    value={proj.technologies}
                                                    onChange={(e) => updateProject(proj.id, { technologies: e.target.value })}
                                                    placeholder="e.g. React 19, TypeScript, Tailwind, Python"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div className="md:col-span-2">
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Project Link / Repo URL</label>
                                                <input
                                                    type="url"
                                                    value={proj.link}
                                                    onChange={(e) => updateProject(proj.id, { link: e.target.value })}
                                                    placeholder="e.g. https://github.com/username/project"
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>

                                            <div className="md:col-span-2">
                                                <label className="block text-[11px] font-bold text-gray-700 mb-1">Short Description</label>
                                                <textarea
                                                    rows={2}
                                                    value={proj.description}
                                                    onChange={(e) => updateProject(proj.id, { description: e.target.value })}
                                                    placeholder="Brief overview of what problem this project solved..."
                                                    className="w-full text-xs p-2.5 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>
                                        </div>

                                        {/* Project Bullet Points */}
                                        <div className="space-y-2 pt-2 border-t border-gray-200">
                                            <div className="flex justify-between items-center">
                                                <label className="text-[11px] font-bold text-gray-700">
                                                    Project Highlights
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() => addProjHighlight(proj.id)}
                                                    className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold"
                                                >
                                                    + Add Bullet Point
                                                </button>
                                            </div>

                                            {proj.highlights.map((highlight, hIndex) => (
                                                <div key={hIndex} className="flex items-center gap-2">
                                                    <span className="text-gray-400 text-xs">•</span>
                                                    <input
                                                        type="text"
                                                        value={highlight}
                                                        onChange={(e) => updateProjHighlight(proj.id, hIndex, e.target.value)}
                                                        placeholder="e.g. Handled 100k+ daily queries, achieved 1.4k GitHub stars..."
                                                        className="flex-1 text-xs p-2 rounded-lg border border-gray-300 bg-white focus:ring-2 focus:ring-indigo-500"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => removeProjHighlight(proj.id, hIndex)}
                                                        className="text-gray-400 hover:text-rose-500 text-xs px-1"
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* 7. CERTIFICATIONS SECTION */}
                {activeSection === 'certifications' && (
                    <div className="space-y-6 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                            <div>
                                <h3 className="font-bold text-gray-900 text-base">Certifications & Awards</h3>
                                <p className="text-xs text-gray-500">Add industry licenses, cloud certifications, and honors.</p>
                            </div>
                            <button
                                type="button"
                                onClick={addCertification}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                            >
                                <span>+ Add Certification</span>
                            </button>
                        </div>

                        {data.certifications.length === 0 ? (
                            <div className="text-center py-8 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                                <p className="text-sm font-semibold text-gray-600">No certifications added yet</p>
                                <button
                                    type="button"
                                    onClick={addCertification}
                                    className="mt-2 text-xs text-indigo-600 hover:underline font-bold"
                                >
                                    + Add certification (e.g. AWS, Meta, CKA)
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {data.certifications.map((cert) => (
                                    <div key={cert.id} className="p-3 bg-gray-50/70 rounded-xl border border-gray-200 flex flex-wrap gap-2 items-center">
                                        <input
                                            type="text"
                                            value={cert.name}
                                            onChange={(e) => updateCertification(cert.id, { name: e.target.value })}
                                            placeholder="Certification Name (e.g. AWS Solutions Architect)"
                                            className="flex-2 min-w-[200px] text-xs p-2 rounded-lg border border-gray-300 bg-white"
                                        />
                                        <input
                                            type="text"
                                            value={cert.issuer}
                                            onChange={(e) => updateCertification(cert.id, { issuer: e.target.value })}
                                            placeholder="Issuer (e.g. Amazon Web Services)"
                                            className="flex-1 min-w-[140px] text-xs p-2 rounded-lg border border-gray-300 bg-white"
                                        />
                                        <input
                                            type="text"
                                            value={cert.date}
                                            onChange={(e) => updateCertification(cert.id, { date: e.target.value })}
                                            placeholder="Year (e.g. 2024)"
                                            className="w-24 text-xs p-2 rounded-lg border border-gray-300 bg-white"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => removeCertification(cert.id)}
                                            className="text-xs text-rose-500 hover:text-rose-700 font-bold px-2 py-1"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
