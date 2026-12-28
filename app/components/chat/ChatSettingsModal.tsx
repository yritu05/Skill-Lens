import React from "react";
import { useOllamaStore } from "~/lib/ollamaStore";
import { type SystemPromptKey } from "~/lib/ollama";

const PRESETS: { key: SystemPromptKey; label: string; icon: string; desc: string }[] = [
    { key: "ats_optimizer", label: "ATS Optimizer", icon: "🎯", desc: "Keyword matching, ATS scoring & resume audit" },
    { key: "job_matcher", label: "Job & Internship Matcher", icon: "💼", desc: "Matches live market jobs and internships with direct apply links" },
    { key: "bullet_polisher", label: "Google XYZ Bullets", icon: "✨", desc: "Rewrites experience bullets into quantifiable metrics" },
    { key: "interview_coach", label: "Mock Interview", icon: "🎤", desc: "Simulates behavioral & technical interview questions" },
    { key: "career_advisor", label: "Career Advisor", icon: "🚀", desc: "Career transitions, high-ROI skills & salary strategy" },
    { key: "general_assistant", label: "General Assistant", icon: "🤖", desc: "Versatile assistant for custom career questions" },
];

export const ChatSettingsModal: React.FC = () => {
    const {
        systemPreset,
        temperature,
        isSettingsOpen,
        setSystemPreset,
        setTemperature,
        setIsSettingsOpen,
    } = useOllamaStore();

    if (!isSettingsOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white rounded-3xl shadow-2xl border border-gray-200 w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/70">
                    <div>
                        <h3 className="text-sm font-bold text-gray-900">AI Assistant Settings</h3>
                        <p className="text-xs text-gray-500">Choose your coaching mode and response style</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsSettingsOpen(false)}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer font-bold"
                    >
                        ✕
                    </button>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto space-y-5 text-xs">
                    {/* Preset Personas */}
                    <div className="space-y-1.5">
                        <label className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">Coaching Mode</label>
                        <div className="space-y-1.5">
                            {PRESETS.map((p) => (
                                <button
                                    key={p.key}
                                    type="button"
                                    onClick={() => setSystemPreset(p.key)}
                                    className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left cursor-pointer transition-all ${systemPreset === p.key
                                            ? "border-indigo-600 bg-indigo-50/70 text-indigo-950 font-semibold"
                                            : "border-gray-200 hover:bg-gray-50 text-gray-700"
                                        }`}
                                >
                                    <span className="text-base">{p.icon}</span>
                                    <div className="flex-1 min-w-0">
                                        <div className="font-bold">{p.label}</div>
                                        <div className="text-[11px] text-gray-400 truncate">{p.desc}</div>
                                    </div>
                                    {systemPreset === p.key && <span className="text-indigo-600 text-xs font-bold">✓</span>}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Response Creativity */}
                    <div className="space-y-1">
                        <div className="flex justify-between font-bold text-gray-700 uppercase tracking-wider text-[10px]">
                            <span>Response Creativity</span>
                            <span className="font-mono text-indigo-600 font-bold">{temperature.toFixed(2)}</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={temperature}
                            onChange={(e) => setTemperature(parseFloat(e.target.value))}
                            className="w-full accent-indigo-600 cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-gray-400">
                            <span>Focused & Precise</span>
                            <span>Balanced</span>
                            <span>Creative</span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex justify-end">
                    <button
                        type="button"
                        onClick={() => setIsSettingsOpen(false)}
                        className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl cursor-pointer"
                    >
                        Save & Close
                    </button>
                </div>
            </div>
        </div>
    );
};
