import React, { useState } from "react";
import { useOllamaStore } from "~/lib/ollamaStore";
import type { MarketJob } from "~/lib/jobs/jobMatcher";

export const JobOpportunitiesModal: React.FC = () => {
    const {
        isJobModalOpen,
        setIsJobModalOpen,
        marketJobs,
        searchPortals,
        isLoadingJobs,
        jobFilterType,
        setJobFilterType,
        fetchOpportunities,
        userSkillProfile,
        resumeContext,
        sendMessage,
        setIsOpen,
    } = useOllamaStore();

    const [searchFilter, setSearchFilter] = useState("");

    if (!isJobModalOpen) return null;

    const filteredJobs = marketJobs.filter((job) => {
        if (!searchFilter.trim()) return true;
        const q = searchFilter.toLowerCase();
        return (
            job.title.toLowerCase().includes(q) ||
            job.company.toLowerCase().includes(q) ||
            job.tags.some((t) => t.toLowerCase().includes(q))
        );
    });

    const handleAskAiAboutRole = (job: MarketJob) => {
        setIsJobModalOpen(false);
        setIsOpen(true);
        sendMessage(
            `I want to apply for "${job.title}" at "${job.company}". Based on my resume skills (${userSkillProfile?.skills.slice(0, 6).join(", ") || "my background"}), analyze my match score (${job.matchScore || 85}%), evaluate missing keywords (${job.missingSkills?.join(", ") || "none"}), and suggest tailored resume bullet points using the Google XYZ formula.`
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
                {/* Header */}
                <div className="p-5 border-b border-gray-100 bg-slate-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-xl shadow-inner">
                            💼
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-base font-bold text-white">
                                    Market Jobs & Internship Matcher
                                </h2>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                    Live Market Match
                                </span>
                            </div>
                            <p className="text-xs text-slate-300">
                                Real opportunities & direct apply links mapped to your resume skills.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsJobModalOpen(false)}
                        className="w-8 h-8 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center text-sm font-bold transition-colors cursor-pointer"
                    >
                        ✕
                    </button>
                </div>

                {/* Candidate Skill Summary Strip */}
                <div className="px-5 py-3 bg-indigo-50/80 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                        <span className="font-bold text-indigo-950">🎯 Target Profile:</span>
                        <span className="font-semibold text-indigo-800 bg-indigo-100/70 px-2.5 py-0.5 rounded-full border border-indigo-200">
                            {userSkillProfile?.jobTitle || resumeContext?.profile?.jobTitle || "Software Engineer"}
                        </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-gray-500 font-medium text-[11px]">Active Skills:</span>
                        {(userSkillProfile?.skills || ["React", "TypeScript", "Node.js", "Python"]).slice(0, 6).map((s, idx) => (
                            <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-indigo-700 text-[11px] font-mono font-medium shadow-2xs"
                            >
                                {s}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto p-5 space-y-6">
                    {/* 1-Click Search Portals */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                                    🌐 1-Click Custom Search Portals
                                </h3>
                                <p className="text-[11px] text-gray-500">
                                    Direct pre-filtered links configured specifically for your target role and skills.
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                            {searchPortals.map((portal, idx) => (
                                <a
                                    key={idx}
                                    href={portal.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-3 bg-gray-50 hover:bg-indigo-50/80 border border-gray-200 hover:border-indigo-300 rounded-2xl transition-all group flex flex-col justify-between shadow-2xs hover:shadow-xs"
                                >
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span className="text-lg">{portal.icon}</span>
                                            <span className="text-[9px] font-bold text-indigo-700 bg-indigo-100/60 px-1.5 py-0.5 rounded">
                                                {portal.badge}
                                            </span>
                                        </div>
                                        <h4 className="text-xs font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                                            {portal.name}
                                        </h4>
                                        <p className="text-[10px] text-gray-500 line-clamp-2 mt-0.5 leading-tight">
                                            {portal.description}
                                        </p>
                                    </div>
                                    <span className="mt-2 text-[10px] font-bold text-indigo-600 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform">
                                        Open Portal ↗
                                    </span>
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Filter & Live Opportunities List */}
                    <div>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pt-2 border-t border-gray-100">
                            <div>
                                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                                    📋 Matching Jobs & Internships
                                </h3>
                                <p className="text-[11px] text-gray-500">
                                    {filteredJobs.length} opportunities ranked by match score with your resume.
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                {/* Type Switcher */}
                                <div className="flex bg-gray-100 p-1 rounded-xl text-xs font-semibold">
                                    <button
                                        type="button"
                                        onClick={() => setJobFilterType("all")}
                                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                                            jobFilterType === "all"
                                                ? "bg-white text-indigo-700 shadow-2xs font-bold"
                                                : "text-gray-500 hover:text-gray-900"
                                        }`}
                                    >
                                        All ({marketJobs.length})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setJobFilterType("job")}
                                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                                            jobFilterType === "job"
                                                ? "bg-white text-indigo-700 shadow-2xs font-bold"
                                                : "text-gray-500 hover:text-gray-900"
                                        }`}
                                    >
                                        💼 Jobs
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setJobFilterType("internship")}
                                        className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                                            jobFilterType === "internship"
                                                ? "bg-white text-indigo-700 shadow-2xs font-bold"
                                                : "text-gray-500 hover:text-gray-900"
                                        }`}
                                    >
                                        🎓 Internships
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => fetchOpportunities(jobFilterType)}
                                    disabled={isLoadingJobs}
                                    title="Refresh Jobs"
                                    className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                                >
                                    {isLoadingJobs ? "⏳" : "🔄"}
                                </button>
                            </div>
                        </div>

                        {/* Search Filter Input */}
                        <div className="mb-3">
                            <input
                                type="text"
                                value={searchFilter}
                                onChange={(e) => setSearchFilter(e.target.value)}
                                placeholder="Filter by title, company, or technology tag..."
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-800 placeholder-gray-400 focus:outline-indigo-500 focus:bg-white"
                            />
                        </div>

                        {/* Job Cards */}
                        {isLoadingJobs ? (
                            <div className="py-12 flex flex-col items-center justify-center text-center space-y-2">
                                <div className="text-3xl animate-bounce">🔍</div>
                                <span className="text-xs font-bold text-gray-600">
                                    Fetching live market positions & matching skills...
                                </span>
                            </div>
                        ) : filteredJobs.length === 0 ? (
                            <div className="py-10 text-center text-gray-400 text-xs">
                                No job postings match the current filter. Try selecting "All" or refreshing.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {filteredJobs.map((job) => {
                                    const isIntern = job.jobType === "internship";
                                    const score = job.matchScore || 80;
                                    const scoreColor =
                                        score >= 85
                                            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                            : score >= 65
                                            ? "bg-indigo-100 text-indigo-800 border-indigo-200"
                                            : "bg-amber-100 text-amber-800 border-amber-200";

                                    return (
                                        <div
                                            key={job.id}
                                            className="p-4 bg-white hover:bg-slate-50/80 border border-gray-200 rounded-2xl transition-all shadow-2xs hover:shadow-xs space-y-3"
                                        >
                                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                                <div>
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span
                                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                                                isIntern
                                                                    ? "bg-purple-100 text-purple-800 border-purple-200"
                                                                    : "bg-blue-100 text-blue-800 border-blue-200"
                                                            }`}
                                                        >
                                                            {isIntern ? "🎓 Internship" : "💼 Full-Time"}
                                                        </span>
                                                        <span className="text-xs font-bold text-gray-900">
                                                            {job.title}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-1">
                                                        <span className="font-semibold text-gray-700">
                                                            {job.company}
                                                        </span>
                                                        <span>•</span>
                                                        <span>{job.location}</span>
                                                        {job.salary && (
                                                            <>
                                                                <span>•</span>
                                                                <span className="font-medium text-emerald-700">
                                                                    {job.salary}
                                                                </span>
                                                            </>
                                                        )}
                                                        <span>•</span>
                                                        <span className="text-[10px] text-gray-400">
                                                            Source: {job.source}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    <span
                                                        className={`px-2.5 py-1 rounded-xl text-xs font-bold font-mono border ${scoreColor}`}
                                                    >
                                                        {score}% Match
                                                    </span>
                                                </div>
                                            </div>

                                            <p className="text-xs text-gray-600 leading-relaxed">
                                                {job.description}
                                            </p>

                                            {/* Skills matched vs missing */}
                                            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                                                {job.matchedSkills && job.matchedSkills.length > 0 && (
                                                    <div className="flex items-center gap-1 flex-wrap">
                                                        <span className="text-[10px] font-bold text-emerald-700">
                                                            ✓ Matched:
                                                        </span>
                                                        {job.matchedSkills.map((ms, mi) => (
                                                            <span
                                                                key={mi}
                                                                className="px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-mono font-semibold"
                                                            >
                                                                {ms}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}

                                                {job.missingSkills && job.missingSkills.length > 0 && (
                                                    <div className="flex items-center gap-1 flex-wrap ml-2">
                                                        <span className="text-[10px] font-bold text-amber-700">
                                                            + Keywords to add:
                                                        </span>
                                                        {job.missingSkills.slice(0, 3).map((mis, mii) => (
                                                            <span
                                                                key={mii}
                                                                className="px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-mono"
                                                            >
                                                                {mis}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                                                <button
                                                    type="button"
                                                    onClick={() => handleAskAiAboutRole(job)}
                                                    className="text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer flex items-center gap-1 hover:underline text-[11px]"
                                                >
                                                    <span>🤖 Ask AI to Tailor Resume for this Role</span>
                                                </button>

                                                <a
                                                    href={job.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                                                >
                                                    <span>Apply Direct</span>
                                                    <span>↗</span>
                                                </a>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                    <span className="text-[11px]">
                        💡 Click "Apply Direct" to open the application page, or ask the AI assistant to tailor your resume bullets.
                    </span>
                    <button
                        type="button"
                        onClick={() => setIsJobModalOpen(false)}
                        className="px-4 py-1.5 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-xl font-bold text-xs cursor-pointer transition-colors shadow-2xs"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};
