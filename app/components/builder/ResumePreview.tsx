import React from 'react';
import type { ResumeData, TemplateStyle, FontFamily, SpacingDensity } from '~/../types/builder';

interface ResumePreviewProps {
    data: ResumeData;
    scale?: number;
    className?: string;
    isPrintOnly?: boolean;
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({
    data,
    scale = 1,
    className = "",
    isPrintOnly = false,
}) => {
    const { profile, experiences, education, skillCategories, projects, certifications, theme } = data;
    const { template = "modern", primaryColor = "#4f46e5", fontFamily = "inter", spacing = "normal" } = theme || {};

    const getFontFamilyClass = (font: FontFamily) => {
        switch (font) {
            case 'serif':
                return 'font-serif';
            case 'mona':
                return 'font-sans';
            case 'roboto':
                return 'font-sans';
            case 'inter':
            default:
                return 'font-sans';
        }
    };

    const getSpacingClasses = (density: SpacingDensity) => {
        switch (density) {
            case 'compact':
                return {
                    sectionGap: 'gap-3 mb-3',
                    itemGap: 'gap-2',
                    padding: 'p-8',
                    textBase: 'text-[13px]',
                    headingMargin: 'mb-1',
                };
            case 'spacious':
                return {
                    sectionGap: 'gap-6 mb-6',
                    itemGap: 'gap-4',
                    padding: 'p-12',
                    textBase: 'text-[15px]',
                    headingMargin: 'mb-3',
                };
            case 'normal':
            default:
                return {
                    sectionGap: 'gap-4.5 mb-4.5',
                    itemGap: 'gap-3',
                    padding: 'p-10',
                    textBase: 'text-[14px]',
                    headingMargin: 'mb-2',
                };
        }
    };

    const spacingStyles = getSpacingClasses(spacing);
    const fontClass = getFontFamilyClass(fontFamily);

    // ==========================================
    // 1. MODERN TEMPLATE
    // ==========================================
    const renderModernTemplate = () => (
        <div className={`flex flex-col text-slate-800 leading-relaxed ${spacingStyles.textBase}`}>
            {/* Header */}
            <header className="border-b pb-4 mb-4" style={{ borderColor: `${primaryColor}30` }}>
                <div className="flex flex-col md:flex-row print:flex-row md:items-baseline print:items-baseline md:justify-between print:justify-between gap-1">
                    <div>
                        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 leading-none mb-1" style={{ color: primaryColor }}>
                            {profile.fullName || "Your Full Name"}
                        </h1>
                        <p className="text-lg font-semibold text-slate-700">
                            {profile.jobTitle || "Your Professional Title"}
                        </p>
                    </div>
                    {/* Contact links */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        {profile.email && (
                            <a href={`mailto:${profile.email}`} className="hover:underline flex items-center gap-1">
                                <span>✉</span> {profile.email}
                            </a>
                        )}
                        {profile.phone && (
                            <span className="flex items-center gap-1">
                                <span>📞</span> {profile.phone}
                            </span>
                        )}
                        {profile.location && (
                            <span className="flex items-center gap-1">
                                <span>📍</span> {profile.location}
                            </span>
                        )}
                    </div>
                </div>

                {/* Secondary Links */}
                {(profile.website || profile.linkedin || profile.github) && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-2">
                        {profile.website && (
                            <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`} target="_blank" rel="noreferrer" className="hover:underline text-indigo-600 font-medium">
                                🌐 {profile.website.replace(/^https?:\/\//, '')}
                            </a>
                        )}
                        {profile.linkedin && (
                            <a href={profile.linkedin.startsWith('http') ? profile.linkedin : `https://${profile.linkedin}`} target="_blank" rel="noreferrer" className="hover:underline text-indigo-600 font-medium">
                                💼 {profile.linkedin.replace(/^https?:\/\/(www\.)?/, '')}
                            </a>
                        )}
                        {profile.github && (
                            <a href={profile.github.startsWith('http') ? profile.github : `https://${profile.github}`} target="_blank" rel="noreferrer" className="hover:underline text-indigo-600 font-medium">
                                🐙 {profile.github.replace(/^https?:\/\/(www\.)?/, '')}
                            </a>
                        )}
                    </div>
                )}
            </header>

            {/* Summary */}
            {profile.summary && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-widest text-slate-900 border-b pb-1 mb-2 flex items-center gap-2" style={{ borderColor: `${primaryColor}40` }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                        Professional Summary
                    </h2>
                    <p className="text-slate-700 leading-normal">{profile.summary}</p>
                </section>
            )}

            {/* Experience */}
            {experiences && experiences.length > 0 && experiences.some(e => e.company || e.role) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-widest text-slate-900 border-b pb-1 mb-2 flex items-center gap-2" style={{ borderColor: `${primaryColor}40` }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                        Work Experience
                    </h2>
                    <div className={`flex flex-col ${spacingStyles.itemGap}`}>
                        {experiences.map((exp) => (
                            (exp.company || exp.role) && (
                                <div key={exp.id} className="relative">
                                    <div className="flex flex-wrap justify-between items-baseline">
                                        <h3 className="font-bold text-slate-900">
                                            {exp.role || "Role"} <span className="font-medium text-slate-600">| {exp.company || "Company"}</span>
                                        </h3>
                                        <span className="text-xs font-semibold text-slate-500">
                                            {exp.startDate} – {exp.current ? "Present" : exp.endDate} {exp.location ? `• ${exp.location}` : ""}
                                        </span>
                                    </div>
                                    {exp.description && <p className="text-xs text-slate-600 mt-0.5">{exp.description}</p>}
                                    {exp.highlights && exp.highlights.filter(h => h.trim()).length > 0 && (
                                        <ul className="list-disc list-outside ml-4 mt-1.5 space-y-1 text-slate-700">
                                            {exp.highlights.filter(h => h.trim()).map((highlight, idx) => (
                                                <li key={idx} className="leading-snug">{highlight}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Projects */}
            {projects && projects.length > 0 && projects.some(p => p.name) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-widest text-slate-900 border-b pb-1 mb-2 flex items-center gap-2" style={{ borderColor: `${primaryColor}40` }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                        Key Projects
                    </h2>
                    <div className={`flex flex-col ${spacingStyles.itemGap}`}>
                        {projects.map((proj) => (
                            proj.name && (
                                <div key={proj.id}>
                                    <div className="flex flex-wrap justify-between items-baseline">
                                        <div className="flex items-center gap-2">
                                            <h3 className="font-bold text-slate-900">{proj.name}</h3>
                                            {proj.link && (
                                                <a href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 hover:underline">
                                                    🔗 View Project
                                                </a>
                                            )}
                                        </div>
                                        {proj.technologies && (
                                            <span className="text-xs italic text-slate-500 font-mono">
                                                [{proj.technologies}]
                                            </span>
                                        )}
                                    </div>
                                    {proj.description && <p className="text-xs text-slate-600 mt-0.5">{proj.description}</p>}
                                    {proj.highlights && proj.highlights.filter(h => h.trim()).length > 0 && (
                                        <ul className="list-disc list-outside ml-4 mt-1 space-y-1 text-slate-700">
                                            {proj.highlights.filter(h => h.trim()).map((h, i) => (
                                                <li key={i} className="leading-snug">{h}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Skills */}
            {skillCategories && skillCategories.length > 0 && skillCategories.some(c => c.skills.length > 0) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-widest text-slate-900 border-b pb-1 mb-2 flex items-center gap-2" style={{ borderColor: `${primaryColor}40` }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                        Technical & Professional Skills
                    </h2>
                    <div className="space-y-1.5">
                        {skillCategories.map((category) => (
                            category.skills.length > 0 && (
                                <div key={category.id} className="flex flex-wrap items-baseline gap-2">
                                    <span className="text-xs font-bold text-slate-900 min-w-[130px]">{category.category}:</span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {category.skills.map((skill, idx) => (
                                            <span key={idx} className="bg-slate-100 text-slate-800 text-xs px-2 py-0.5 rounded-md font-medium border border-slate-200">
                                                {skill}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Education */}
            {education && education.length > 0 && education.some(e => e.institution || e.degree) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-widest text-slate-900 border-b pb-1 mb-2 flex items-center gap-2" style={{ borderColor: `${primaryColor}40` }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                        Education
                    </h2>
                    <div className={`flex flex-col ${spacingStyles.itemGap}`}>
                        {education.map((edu) => (
                            (edu.institution || edu.degree) && (
                                <div key={edu.id}>
                                    <div className="flex flex-wrap justify-between items-baseline">
                                        <h3 className="font-bold text-slate-900">
                                            {edu.degree} {edu.field ? `in ${edu.field}` : ""} <span className="font-medium text-slate-600">| {edu.institution}</span>
                                        </h3>
                                        <span className="text-xs font-semibold text-slate-500">
                                            {edu.startDate ? `${edu.startDate} – ` : ""}{edu.endDate} {edu.location ? `• ${edu.location}` : ""}
                                        </span>
                                    </div>
                                    {edu.gpa && <p className="text-xs font-medium text-slate-600">GPA: {edu.gpa}</p>}
                                    {edu.highlights && edu.highlights.filter(h => h.trim()).length > 0 && (
                                        <ul className="list-disc list-outside ml-4 mt-1 space-y-0.5 text-slate-600 text-xs">
                                            {edu.highlights.filter(h => h.trim()).map((h, i) => (
                                                <li key={i}>{h}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Certifications */}
            {certifications && certifications.length > 0 && certifications.some(c => c.name) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-widest text-slate-900 border-b pb-1 mb-2 flex items-center gap-2" style={{ borderColor: `${primaryColor}40` }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                        Certifications & Honors
                    </h2>
                    <div className="flex flex-wrap gap-x-6 gap-y-1.5">
                        {certifications.map((cert) => (
                            cert.name && (
                                <div key={cert.id} className="text-xs">
                                    <span className="font-bold text-slate-900">{cert.name}</span>
                                    {cert.issuer && <span className="text-slate-600"> – {cert.issuer}</span>}
                                    {cert.date && <span className="text-slate-400 font-mono"> ({cert.date})</span>}
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}
        </div>
    );

    // ==========================================
    // 2. ATS CLASSIC (HARVARD / TRADITIONAL STYLE)
    // ==========================================
    const renderATSClassicTemplate = () => (
        <div className={`flex flex-col text-black leading-relaxed ${spacingStyles.textBase}`}>
            {/* Header */}
            <header className="text-center pb-3 border-b-2 border-black mb-3">
                <h1 className="text-2xl font-bold tracking-normal uppercase text-black mb-1 font-serif">
                    {profile.fullName || "YOUR FULL NAME"}
                </h1>
                <p className="text-sm font-semibold uppercase tracking-wider text-neutral-800 mb-1">
                    {profile.jobTitle || "PROFESSIONAL TITLE"}
                </p>
                <div className="flex flex-wrap justify-center items-center gap-x-2 text-xs text-neutral-700">
                    {profile.location && <span>{profile.location}</span>}
                    {profile.location && profile.phone && <span>•</span>}
                    {profile.phone && <span>{profile.phone}</span>}
                    {profile.phone && profile.email && <span>•</span>}
                    {profile.email && <span className="underline">{profile.email}</span>}
                    {profile.linkedin && <span>•</span>}
                    {profile.linkedin && <span>{profile.linkedin.replace(/^https?:\/\/(www\.)?/, '')}</span>}
                    {profile.github && <span>•</span>}
                    {profile.github && <span>{profile.github.replace(/^https?:\/\/(www\.)?/, '')}</span>}
                </div>
            </header>

            {/* Summary */}
            {profile.summary && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-wider border-b border-neutral-400 pb-0.5 mb-1.5 font-serif">
                        Professional Summary
                    </h2>
                    <p className="text-neutral-900 text-justify leading-snug">{profile.summary}</p>
                </section>
            )}

            {/* Experience */}
            {experiences && experiences.length > 0 && experiences.some(e => e.company || e.role) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-wider border-b border-neutral-400 pb-0.5 mb-1.5 font-serif">
                        Professional Experience
                    </h2>
                    <div className={`flex flex-col ${spacingStyles.itemGap}`}>
                        {experiences.map((exp) => (
                            (exp.company || exp.role) && (
                                <div key={exp.id}>
                                    <div className="flex justify-between items-baseline font-bold text-neutral-900">
                                        <span>{exp.company}</span>
                                        <span className="text-xs font-semibold">{exp.location}</span>
                                    </div>
                                    <div className="flex justify-between items-baseline italic text-xs text-neutral-800 mb-1">
                                        <span>{exp.role}</span>
                                        <span>{exp.startDate} – {exp.current ? "Present" : exp.endDate}</span>
                                    </div>
                                    {exp.highlights && exp.highlights.filter(h => h.trim()).length > 0 && (
                                        <ul className="list-disc list-outside ml-4 space-y-0.5 text-neutral-900">
                                            {exp.highlights.filter(h => h.trim()).map((h, i) => (
                                                <li key={i} className="leading-snug">{h}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Education */}
            {education && education.length > 0 && education.some(e => e.institution || e.degree) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-wider border-b border-neutral-400 pb-0.5 mb-1.5 font-serif">
                        Education
                    </h2>
                    <div className={`flex flex-col ${spacingStyles.itemGap}`}>
                        {education.map((edu) => (
                            (edu.institution || edu.degree) && (
                                <div key={edu.id}>
                                    <div className="flex justify-between items-baseline font-bold text-neutral-900">
                                        <span>{edu.institution}</span>
                                        <span className="text-xs font-semibold">{edu.location}</span>
                                    </div>
                                    <div className="flex justify-between items-baseline italic text-xs text-neutral-800">
                                        <span>{edu.degree}{edu.field ? `, ${edu.field}` : ""}{edu.gpa ? ` (GPA: ${edu.gpa})` : ""}</span>
                                        <span>{edu.startDate ? `${edu.startDate} – ` : ""}{edu.endDate}</span>
                                    </div>
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Skills */}
            {skillCategories && skillCategories.length > 0 && skillCategories.some(c => c.skills.length > 0) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-wider border-b border-neutral-400 pb-0.5 mb-1.5 font-serif">
                        Technical Skills & Competencies
                    </h2>
                    <div className="space-y-1 text-neutral-900">
                        {skillCategories.map((c) => (
                            c.skills.length > 0 && (
                                <p key={c.id} className="text-xs">
                                    <strong className="font-bold">{c.category}: </strong>
                                    {c.skills.join(", ")}
                                </p>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Projects */}
            {projects && projects.length > 0 && projects.some(p => p.name) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-wider border-b border-neutral-400 pb-0.5 mb-1.5 font-serif">
                        Key Projects
                    </h2>
                    <div className={`flex flex-col ${spacingStyles.itemGap}`}>
                        {projects.map((proj) => (
                            proj.name && (
                                <div key={proj.id}>
                                    <div className="flex justify-between items-baseline font-bold text-neutral-900">
                                        <span>{proj.name} {proj.technologies ? `| ${proj.technologies}` : ""}</span>
                                        {proj.link && <span className="text-xs font-normal underline">{proj.link}</span>}
                                    </div>
                                    {proj.highlights && proj.highlights.filter(h => h.trim()).length > 0 && (
                                        <ul className="list-disc list-outside ml-4 space-y-0.5 text-neutral-900">
                                            {proj.highlights.filter(h => h.trim()).map((h, i) => (
                                                <li key={i} className="leading-snug">{h}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Certifications */}
            {certifications && certifications.length > 0 && certifications.some(c => c.name) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-bold tracking-wider border-b border-neutral-400 pb-0.5 mb-1.5 font-serif">
                        Certifications
                    </h2>
                    <ul className="list-disc list-outside ml-4 space-y-0.5 text-neutral-900 text-xs">
                        {certifications.map((c) => (
                            c.name && (
                                <li key={c.id}>
                                    <strong>{c.name}</strong> {c.issuer ? `– ${c.issuer}` : ""} {c.date ? `(${c.date})` : ""}
                                </li>
                            )
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );

    // ==========================================
    // 3. MINIMALIST TEMPLATE
    // ==========================================
    const renderMinimalTemplate = () => (
        <div className={`flex flex-col text-zinc-800 ${spacingStyles.textBase}`}>
            {/* Header */}
            <header className="mb-4">
                <h1 className="text-3xl font-light tracking-tight text-zinc-900 mb-0.5">
                    {profile.fullName || "Your Full Name"}
                </h1>
                <p className="text-sm font-medium tracking-wide uppercase text-zinc-500 mb-2" style={{ color: primaryColor }}>
                    {profile.jobTitle || "Professional Title"}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 border-t border-zinc-200 pt-2">
                    {profile.email && <span>{profile.email}</span>}
                    {profile.phone && <span>{profile.phone}</span>}
                    {profile.location && <span>{profile.location}</span>}
                    {profile.website && <span className="font-mono text-zinc-700">{profile.website.replace(/^https?:\/\//, '')}</span>}
                    {profile.linkedin && <span className="font-mono text-zinc-700">{profile.linkedin.replace(/^https?:\/\/(www\.)?/, '')}</span>}
                </div>
            </header>

            {/* Summary */}
            {profile.summary && (
                <section className={spacingStyles.sectionGap}>
                    <p className="text-zinc-600 italic text-sm leading-relaxed border-l-2 pl-3" style={{ borderColor: primaryColor }}>
                        {profile.summary}
                    </p>
                </section>
            )}

            {/* Experience */}
            {experiences && experiences.length > 0 && experiences.some(e => e.company || e.role) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-400 mb-2">Experience</h2>
                    <div className={`flex flex-col ${spacingStyles.itemGap}`}>
                        {experiences.map((exp) => (
                            (exp.company || exp.role) && (
                                <div key={exp.id}>
                                    <div className="flex justify-between items-baseline">
                                        <span className="font-semibold text-zinc-900">{exp.role}</span>
                                        <span className="text-xs text-zinc-400 font-mono">{exp.startDate} – {exp.current ? "Present" : exp.endDate}</span>
                                    </div>
                                    <div className="text-xs text-zinc-500 font-medium mb-1">
                                        {exp.company} {exp.location ? `• ${exp.location}` : ""}
                                    </div>
                                    {exp.highlights && exp.highlights.filter(h => h.trim()).length > 0 && (
                                        <ul className="space-y-1 text-xs text-zinc-600">
                                            {exp.highlights.filter(h => h.trim()).map((h, i) => (
                                                <li key={i} className="flex items-start gap-2">
                                                    <span className="text-zinc-400 mt-0.5">•</span>
                                                    <span>{h}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Projects & Skills 2-col or stacked */}
            <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4">
                {/* Skills */}
                {skillCategories && skillCategories.length > 0 && skillCategories.some(c => c.skills.length > 0) && (
                    <section className={spacingStyles.sectionGap}>
                        <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-400 mb-2">Skills</h2>
                        <div className="space-y-2">
                            {skillCategories.map((c) => (
                                c.skills.length > 0 && (
                                    <div key={c.id}>
                                        <span className="text-xs font-semibold text-zinc-800 block">{c.category}</span>
                                        <p className="text-xs text-zinc-500 leading-snug">{c.skills.join(", ")}</p>
                                    </div>
                                )
                            ))}
                        </div>
                    </section>
                )}

                {/* Education */}
                {education && education.length > 0 && education.some(e => e.institution || e.degree) && (
                    <section className={spacingStyles.sectionGap}>
                        <h2 className="text-xs uppercase tracking-wider font-semibold text-zinc-400 mb-2">Education</h2>
                        <div className="space-y-2">
                            {education.map((edu) => (
                                (edu.institution || edu.degree) && (
                                    <div key={edu.id}>
                                        <span className="text-xs font-semibold text-zinc-800 block">{edu.institution}</span>
                                        <p className="text-xs text-zinc-500">{edu.degree} {edu.field ? `in ${edu.field}` : ""}</p>
                                        <span className="text-[11px] text-zinc-400 font-mono">{edu.endDate}</span>
                                    </div>
                                )
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </div>
    );

    // ==========================================
    // 4. EXECUTIVE TEMPLATE
    // ==========================================
    const renderExecutiveTemplate = () => (
        <div className={`flex flex-col text-slate-900 ${spacingStyles.textBase}`}>
            {/* Top Solid Banner */}
            <header className="p-4 -mx-10 -mt-10 print:mx-0 print:mt-0 print:rounded-lg mb-4 text-white" style={{ backgroundColor: primaryColor }}>
                <h1 className="text-2xl font-bold uppercase tracking-wider text-white">
                    {profile.fullName || "Your Full Name"}
                </h1>
                <p className="text-sm font-medium tracking-wide opacity-90">
                    {profile.jobTitle || "Professional Title"}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs opacity-80 mt-2 font-mono">
                    {profile.email && <span>✉ {profile.email}</span>}
                    {profile.phone && <span>📞 {profile.phone}</span>}
                    {profile.location && <span>📍 {profile.location}</span>}
                    {profile.linkedin && <span>💼 {profile.linkedin.replace(/^https?:\/\/(www\.)?/, '')}</span>}
                </div>
            </header>

            {/* Executive Profile */}
            {profile.summary && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-extrabold tracking-widest text-slate-900 border-b-2 pb-0.5 mb-1.5" style={{ borderColor: primaryColor }}>
                        Executive Profile
                    </h2>
                    <p className="text-slate-700 leading-normal">{profile.summary}</p>
                </section>
            )}

            {/* Core Competencies */}
            {skillCategories && skillCategories.length > 0 && skillCategories.some(c => c.skills.length > 0) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-extrabold tracking-widest text-slate-900 border-b-2 pb-0.5 mb-1.5" style={{ borderColor: primaryColor }}>
                        Core Competencies
                    </h2>
                    <div className="grid grid-cols-2 md:grid-cols-3 print:grid-cols-3 gap-2 text-xs">
                        {skillCategories.flatMap(c => c.skills).map((skill, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryColor }} />
                                <span className="font-semibold text-slate-800">{skill}</span>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Leadership & Work Experience */}
            {experiences && experiences.length > 0 && experiences.some(e => e.company || e.role) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-extrabold tracking-widest text-slate-900 border-b-2 pb-0.5 mb-1.5" style={{ borderColor: primaryColor }}>
                        Professional Experience
                    </h2>
                    <div className={`flex flex-col ${spacingStyles.itemGap}`}>
                        {experiences.map((exp) => (
                            (exp.company || exp.role) && (
                                <div key={exp.id}>
                                    <div className="flex justify-between items-baseline">
                                        <h3 className="font-bold text-slate-900 text-sm">{exp.role}</h3>
                                        <span className="text-xs font-semibold text-slate-600">{exp.startDate} – {exp.current ? "Present" : exp.endDate}</span>
                                    </div>
                                    <div className="text-xs font-semibold text-slate-600 mb-1">
                                        {exp.company} {exp.location ? `| ${exp.location}` : ""}
                                    </div>
                                    {exp.highlights && exp.highlights.filter(h => h.trim()).length > 0 && (
                                        <ul className="list-disc list-outside ml-4 space-y-1 text-slate-700 text-xs">
                                            {exp.highlights.filter(h => h.trim()).map((h, i) => (
                                                <li key={i} className="leading-snug">{h}</li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}

            {/* Education & Credentials */}
            {education && education.length > 0 && education.some(e => e.institution || e.degree) && (
                <section className={spacingStyles.sectionGap}>
                    <h2 className="text-xs uppercase font-extrabold tracking-widest text-slate-900 border-b-2 pb-0.5 mb-1.5" style={{ borderColor: primaryColor }}>
                        Education & Credentials
                    </h2>
                    <div className="space-y-2 text-xs">
                        {education.map((edu) => (
                            (edu.institution || edu.degree) && (
                                <div key={edu.id} className="flex justify-between items-baseline">
                                    <div>
                                        <span className="font-bold text-slate-900">{edu.degree} {edu.field ? `in ${edu.field}` : ""}</span>
                                        <span className="text-slate-600"> – {edu.institution}</span>
                                    </div>
                                    <span className="text-slate-500 font-mono">{edu.endDate}</span>
                                </div>
                            )
                        ))}
                    </div>
                </section>
            )}
        </div>
    );

    // ==========================================
    // 5. CREATIVE TECH TEMPLATE (SIDEBAR ACCENT)
    // ==========================================
    const renderTechTemplate = () => (
        <div className={`flex flex-col text-slate-800 ${spacingStyles.textBase}`}>
            {/* Header Banner with subtle glow border */}
            <header className="rounded-xl p-4 mb-4 border" style={{ borderColor: `${primaryColor}40`, backgroundColor: `${primaryColor}08` }}>
                <div className="flex flex-col md:flex-row print:flex-row md:items-center print:items-center md:justify-between print:justify-between gap-2">
                    <div>
                        <h1 className="text-2xl font-black tracking-tight" style={{ color: primaryColor }}>
                            {profile.fullName || "Your Full Name"}
                        </h1>
                        <p className="text-sm font-bold text-slate-700">
                            {profile.jobTitle || "Senior Software Engineer"}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-xs">
                        {profile.email && <span className="bg-white px-2 py-1 rounded shadow-sm font-mono text-slate-700">{profile.email}</span>}
                        {profile.phone && <span className="bg-white px-2 py-1 rounded shadow-sm font-mono text-slate-700">{profile.phone}</span>}
                        {profile.location && <span className="bg-white px-2 py-1 rounded shadow-sm font-mono text-slate-700">{profile.location}</span>}
                    </div>
                </div>
            </header>

            {/* Split layout: Main work vs sidebar skills */}
            <div className="grid grid-cols-1 md:grid-cols-3 print:grid-cols-3 gap-6">
                {/* Left 2 Cols: Summary, Experience, Projects */}
                <div className="md:col-span-2 print:col-span-2 space-y-4">
                    {profile.summary && (
                        <section>
                            <h2 className="text-xs uppercase font-black tracking-wider text-slate-900 mb-1 flex items-center gap-1.5">
                                <span className="text-sm" style={{ color: primaryColor }}>▶</span>
                                Summary
                            </h2>
                            <p className="text-xs text-slate-700 leading-relaxed">{profile.summary}</p>
                        </section>
                    )}

                    {experiences && experiences.length > 0 && experiences.some(e => e.company || e.role) && (
                        <section>
                            <h2 className="text-xs uppercase font-black tracking-wider text-slate-900 mb-2 flex items-center gap-1.5">
                                <span className="text-sm" style={{ color: primaryColor }}>▶</span>
                                Experience
                            </h2>
                            <div className="space-y-3">
                                {experiences.map((exp) => (
                                    (exp.company || exp.role) && (
                                        <div key={exp.id} className="border-l-2 pl-3" style={{ borderColor: `${primaryColor}40` }}>
                                            <div className="flex justify-between items-baseline">
                                                <h3 className="font-bold text-xs text-slate-900">{exp.role}</h3>
                                                <span className="text-[11px] font-mono text-slate-500">{exp.startDate} – {exp.current ? "Present" : exp.endDate}</span>
                                            </div>
                                            <p className="text-[11px] font-semibold text-slate-600">{exp.company}</p>
                                            {exp.highlights && exp.highlights.filter(h => h.trim()).length > 0 && (
                                                <ul className="list-disc list-outside ml-3 mt-1 space-y-0.5 text-xs text-slate-700">
                                                    {exp.highlights.filter(h => h.trim()).map((h, i) => (
                                                        <li key={i} className="leading-snug">{h}</li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    )
                                ))}
                            </div>
                        </section>
                    )}

                    {projects && projects.length > 0 && projects.some(p => p.name) && (
                        <section>
                            <h2 className="text-xs uppercase font-black tracking-wider text-slate-900 mb-2 flex items-center gap-1.5">
                                <span className="text-sm" style={{ color: primaryColor }}>▶</span>
                                Projects
                            </h2>
                            <div className="space-y-2.5">
                                {projects.map((proj) => (
                                    proj.name && (
                                        <div key={proj.id} className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                                            <div className="flex justify-between items-baseline font-bold text-xs">
                                                <span className="text-slate-900">{proj.name}</span>
                                                {proj.link && <a href={proj.link} className="text-indigo-600 hover:underline text-[11px]">Link ↗</a>}
                                            </div>
                                            {proj.technologies && <p className="text-[11px] font-mono text-slate-500">{proj.technologies}</p>}
                                            {proj.description && <p className="text-xs text-slate-600 mt-1">{proj.description}</p>}
                                        </div>
                                    )
                                ))}
                            </div>
                        </section>
                    )}
                </div>

                {/* Right 1 Col: Tech Stack & Education */}
                <div className="space-y-4">
                    {skillCategories && skillCategories.length > 0 && (
                        <section className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                            <h2 className="text-xs uppercase font-black tracking-wider text-slate-900 mb-2">
                                Tech Stack
                            </h2>
                            <div className="space-y-2.5">
                                {skillCategories.map((c) => (
                                    c.skills.length > 0 && (
                                        <div key={c.id}>
                                            <span className="text-[11px] font-bold text-slate-700 block mb-1">{c.category}</span>
                                            <div className="flex flex-wrap gap-1">
                                                {c.skills.map((s, idx) => (
                                                    <span key={idx} className="bg-white text-slate-800 text-[11px] px-1.5 py-0.5 rounded border border-slate-300 font-mono">
                                                        {s}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )
                                ))}
                            </div>
                        </section>
                    )}

                    {education && education.length > 0 && education.some(e => e.institution) && (
                        <section className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                            <h2 className="text-xs uppercase font-black tracking-wider text-slate-900 mb-2">
                                Education
                            </h2>
                            <div className="space-y-2">
                                {education.map((edu) => (
                                    edu.institution && (
                                        <div key={edu.id} className="text-xs">
                                            <span className="font-bold text-slate-900 block">{edu.institution}</span>
                                            <p className="text-slate-600 text-[11px]">{edu.degree} {edu.field}</p>
                                            <span className="text-slate-400 font-mono text-[10px]">{edu.endDate}</span>
                                        </div>
                                    )
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </div>
        </div>
    );

    // Selected template selector
    const renderSelectedTemplate = () => {
        switch (template) {
            case 'ats-classic':
                return renderATSClassicTemplate();
            case 'minimal':
                return renderMinimalTemplate();
            case 'executive':
                return renderExecutiveTemplate();
            case 'tech':
                return renderTechTemplate();
            case 'modern':
            default:
                return renderModernTemplate();
        }
    };

    return (
        <div
            id="resume-print-sheet"
            className={`bg-white text-slate-900 shadow-2xl rounded-sm transition-all duration-300 mx-auto origin-top ${fontClass} ${spacingStyles.padding} ${className}`}
            style={{
                width: '8.5in',
                minHeight: '11in',
                transform: scale !== 1 && !isPrintOnly ? `scale(${scale})` : undefined,
                boxSizing: 'border-box',
            }}
        >
            {renderSelectedTemplate()}
        </div>
    );
};
