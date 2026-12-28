import React, { useState } from 'react';
import { STANDARD_TEMPLATES, BLANK_RESUME_DATA } from '~/../constants/templates';
import type { ResumeData } from '~/../types/builder';

interface TemplateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectTemplate: (templateData: ResumeData) => void;
}

const CATEGORIES = ['All Roles', 'Software Engineering', 'Cloud & Infrastructure', 'Artificial Intelligence & Data', 'Product & Strategy', 'Design & Creative', 'Entry-Level & Graduates'];

export const TemplateModal: React.FC<TemplateModalProps> = ({ isOpen, onClose, onSelectTemplate }) => {
    const [selectedCategory, setSelectedCategory] = useState('All Roles');
    if (!isOpen) return null;

    const filtered = selectedCategory === 'All Roles'
        ? STANDARD_TEMPLATES
        : STANDARD_TEMPLATES.filter((t) => t.category === selectedCategory);

    const applyTemplate = (data: ResumeData) => {
        onSelectTemplate(data);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            <span>📋</span> Resume Templates
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5">Select a role template or start with a clean slate</p>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer">
                        ✕
                    </button>
                </div>

                {/* Categories */}
                <div className="flex overflow-x-auto px-5 py-2.5 gap-2 border-b border-gray-100 bg-white">
                    {CATEGORIES.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                                selectedCategory === cat
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                {/* Cards */}
                <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 flex-1">
                    {/* Blank Card */}
                    <div
                        onClick={() => applyTemplate(BLANK_RESUME_DATA)}
                        className="bg-slate-50 hover:bg-indigo-50/40 rounded-2xl p-4 border-2 border-dashed border-gray-300 hover:border-indigo-500 transition-all flex flex-col justify-between cursor-pointer group"
                    >
                        <div>
                            <div className="text-2xl mb-2">✨</div>
                            <h3 className="font-bold text-gray-900 text-sm">Start from Scratch</h3>
                            <p className="text-xs text-gray-500 mt-1">Begin with a blank canvas and build step-by-step.</p>
                        </div>
                        <button type="button" className="mt-4 w-full py-2 bg-white text-gray-700 font-bold text-xs rounded-xl border border-gray-200 group-hover:bg-indigo-600 group-hover:text-white transition-all cursor-pointer">
                            Create Blank Resume →
                        </button>
                    </div>

                    {/* Standard Template Cards */}
                    {filtered.map((t) => (
                        <div
                            key={t.id}
                            className="bg-white rounded-2xl p-4 border border-gray-200 hover:border-indigo-400 hover:shadow-md transition-all flex flex-col justify-between group relative"
                        >
                            {t.popular && (
                                <span className="absolute top-3 right-3 bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                                    ★ Popular
                                </span>
                            )}
                            <div>
                                <div className="text-2xl mb-2">{t.icon}</div>
                                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{t.category}</span>
                                <h3 className="font-bold text-gray-900 text-sm mt-0.5">{t.name}</h3>
                                <p className="text-xs text-gray-500 mt-1 line-clamp-2">{t.description}</p>
                                <div className="mt-2.5 flex flex-wrap gap-1">
                                    {t.data.skillCategories.flatMap((c) => c.skills).slice(0, 3).map((s, idx) => (
                                        <span key={idx} className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-mono">
                                            {s}
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => applyTemplate(t.data)}
                                className="mt-4 w-full py-2 bg-indigo-50 text-indigo-700 font-bold text-xs rounded-xl border border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white transition-all cursor-pointer"
                            >
                                Use Template →
                            </button>
                        </div>
                    ))}
                </div>

                {/* Footer */}
                <div className="px-5 py-3 border-t border-gray-100 bg-gray-50 flex justify-between items-center text-xs text-gray-500">
                    <span>💡 Fully customizable after selection</span>
                    <button type="button" onClick={onClose} className="px-3.5 py-1.5 bg-white border border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-100 cursor-pointer">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};
