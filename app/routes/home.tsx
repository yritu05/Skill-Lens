import type { Route } from "./+types/home";
import Navbar from "~/components/Navbar";
import { ResumeCard } from "~/components/ResumeCard";
import { Link } from "react-router";
import { useEffect, useState } from "react";
import { STANDARD_TEMPLATES } from "~/../constants/templates";
import { useOllamaStore } from "~/lib/ollamaStore";
import { getLocalAnalyzedResumes, normalizeFeedback } from "~/lib/feedback";

export function meta({}: Route.MetaArgs) {
    return [
        { title: "SkillLens - AI Resume Builder & Smart ATS Feedback" },
        { name: "description", content: "Build standard ATS resumes or get instant AI feedback on your existing resume." },
    ];
}

export default function Home() {
    const { syncUploadedResumesToRag } = useOllamaStore();
    const [resumes, setResumes] = useState<Resume[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const localResumes = getLocalAnalyzedResumes().map((r) => ({
            ...r,
            feedback: normalizeFeedback(r.feedback),
        }));
        setResumes(localResumes);
        if (localResumes.length > 0) {
            syncUploadedResumesToRag(localResumes);
        }
        setLoading(false);
    }, []);

    return (
        <main className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen pb-16">
            <Navbar />
            <section className="main-section">
                {/* Hero */}
                <div className="page-heading pt-10 pb-6 max-w-4xl mx-auto text-center space-y-3">
                    <h1>Build, Track & Rate Your Resumes</h1>
                    <h2>Create ATS-ready resumes with professional templates or get instant AI feedback on your existing resume.</h2>

                    {/* Dual Action Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-left pt-3">
                        <Link to="/builder" className="group p-6 bg-white/90 backdrop-blur-md rounded-3xl border border-indigo-100 shadow-md hover:shadow-xl hover:border-indigo-400 transition-all flex flex-col justify-between">
                            <div>
                                <div className="text-3xl mb-3">✨</div>
                                <span className="text-[10px] font-bold uppercase text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">Resume Builder</span>
                                <h3 className="text-lg font-bold text-gray-900 mt-2 group-hover:text-indigo-600 transition-colors">Build from Scratch</h3>
                                <p className="text-xs text-gray-500 mt-1 leading-relaxed">Design with 5 ATS visual layouts, load role templates, and export to PDF.</p>
                            </div>
                            <span className="mt-4 text-xs font-bold text-indigo-600 group-hover:translate-x-1 transition-transform">Open Builder →</span>
                        </Link>

                        <Link to="/upload" className="group p-6 bg-white/90 backdrop-blur-md rounded-3xl border border-gray-200 shadow-md hover:shadow-xl hover:border-indigo-400 transition-all flex flex-col justify-between">
                            <div>
                                <div className="text-3xl mb-3">📄</div>
                                <span className="text-[10px] font-bold uppercase text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-100">AI Scanner</span>
                                <h3 className="text-lg font-bold text-gray-900 mt-2 group-hover:text-purple-600 transition-colors">Upload Existing Resume</h3>
                                <p className="text-xs text-gray-500 mt-1 leading-relaxed">Drop your PDF for full ATS scoring, tone review, and improvement tips.</p>
                            </div>
                            <span className="mt-4 text-xs font-bold text-purple-600 group-hover:translate-x-1 transition-transform">Upload for Analysis →</span>
                        </Link>
                    </div>
                </div>

                {/* Templates Preview Grid */}
                <div className="w-full max-w-6xl mt-8">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-base font-bold text-gray-900">Standard Resume Templates</h3>
                            <p className="text-xs text-gray-500">Pick a role template to customize with your details in the builder.</p>
                        </div>
                        <Link to="/builder" className="text-xs font-bold text-indigo-600 hover:underline">View All →</Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {STANDARD_TEMPLATES.slice(0, 3).map((t) => (
                            <Link key={t.id} to={`/builder?template=${t.id}`} className="bg-white/80 p-4 rounded-2xl border border-gray-200 hover:border-indigo-400 hover:shadow-md transition-all flex flex-col justify-between group">
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-xl">{t.icon}</span>
                                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{t.badge}</span>
                                    </div>
                                    <h4 className="font-bold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">{t.name}</h4>
                                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{t.description}</p>
                                </div>
                                <span className="mt-3 pt-2 border-t border-gray-100 text-xs font-bold text-indigo-600 group-hover:translate-x-1 transition-transform">Use Template →</span>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Recent Resumes */}
                <div className="w-full max-w-6xl mt-12">
                    <h2 className="text-lg font-bold text-gray-900 border-b pb-2 mb-4">Your Resumes & Reviews</h2>
                    {loading ? (
                        <div className="py-8 text-center"><img src="/images/resume-scan-2.gif" className="w-40 mx-auto" alt="Loading" /></div>
                    ) : resumes.length > 0 ? (
                        <div className="resumes-section">{resumes.map((r) => <ResumeCard key={r.id} resume={r} />)}</div>
                    ) : (
                        <div className="p-8 bg-white/60 rounded-3xl border text-center space-y-3">
                            <p className="text-xs text-gray-500">No resumes analyzed yet.</p>
                            <Link to="/builder" className="inline-block px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-full">Build First Resume</Link>
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}
