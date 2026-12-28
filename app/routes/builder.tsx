import React, { useState, useEffect, useRef } from "react";
import type { Route } from "./+types/builder";
import Navbar from "~/components/Navbar";
import { ResumeForm } from "~/components/builder/ResumeForm";
import { ResumePreview } from "~/components/builder/ResumePreview";
import { TemplateModal } from "~/components/builder/TemplateModal";
import { STANDARD_TEMPLATES, BLANK_RESUME_DATA } from "~/../constants/templates";
import type { ResumeData, TemplateStyle, FontFamily, SpacingDensity } from "~/../types/builder";
import { useOllamaStore } from "~/lib/ollamaStore";
import { runOllamaPrompt } from "~/lib/ollama";
import { generateUUID } from "~/lib/utils";
import { prepareInstructions } from "~/../constants";
import { buildLocalAtsFeedback, parseFeedbackResponse, saveLocalAnalyzedResume } from "~/lib/feedback";
import { Link, useNavigate, useSearchParams } from "react-router";

export function meta({}: Route.MetaArgs) {
    return [
        { title: "SkillLens | Interactive Resume Builder" },
        { name: "description", content: "Build an ATS-optimized professional resume from scratch or customize templates." },
    ];
}

const STORAGE_KEY = "skilllens_resume_draft_v1";
const COLORS = ["#4f46e5", "#0f172a", "#059669", "#0284c7", "#dc2626", "#7c3aed", "#d97706", "#0d9488"];

export default function Builder() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [resumeData, setResumeData] = useState<ResumeData>(() => {
        const tplParam = searchParams.get("template");
        if (tplParam) {
            const found = STANDARD_TEMPLATES.find((t) => t.id === tplParam);
            if (found) return JSON.parse(JSON.stringify(found.data));
        }
        return JSON.parse(JSON.stringify(STANDARD_TEMPLATES[0].data));
    });

    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
    const [zoomScale, setZoomScale] = useState(0.85);
    const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");
    const [saveFeedback, setSaveFeedback] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const tplParam = searchParams.get("template");
        if (tplParam) {
            const found = STANDARD_TEMPLATES.find((t) => t.id === tplParam);
            if (found) { setResumeData(JSON.parse(JSON.stringify(found.data))); return; }
        }
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) setResumeData(JSON.parse(saved));
        } catch {}
    }, [searchParams]);

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(resumeData));
            useOllamaStore.getState().setResumeContext(resumeData);
        } catch {}
    }, [resumeData]);

    const updateTheme = (patch: Partial<ResumeData["theme"]>) => {
        setResumeData((prev) => ({ ...prev, theme: { ...prev.theme, ...patch } }));
    };

    const handleExportJson = () => {
        const a = document.createElement("a");
        a.href = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(resumeData, null, 2));
        a.download = `${(resumeData.profile.fullName || "resume").replace(/\s+/g, "_")}.json`;
        a.click();
    };

    const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const parsed = JSON.parse(ev.target?.result as string);
                if (parsed.profile && parsed.theme) {
                    setResumeData(parsed);
                    setSaveFeedback("Imported!");
                    setTimeout(() => setSaveFeedback(""), 3000);
                }
            } catch { alert("Invalid JSON"); }
        };
        reader.readAsText(f);
    };

    const handleSaveDraft = () => {
        const id = resumeData.id || generateUUID();
        const updated = { ...resumeData, id, updatedAt: new Date().toISOString() };
        setResumeData(updated);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {}
        setSaveFeedback("Saved!");
        setTimeout(() => setSaveFeedback(""), 3000);
    };

    const handleDownloadPdf = () => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(resumeData));
        } catch {}
        const prevTitle = document.title;
        const safeName = (resumeData.profile.fullName || resumeData.title || "Resume")
            .trim()
            .replace(/[^a-zA-Z0-9_-]+/g, "_");
        document.title = `${safeName}_Resume`;

        const restoreTitle = () => {
            document.title = prevTitle;
            window.removeEventListener("afterprint", restoreTitle);
        };
        window.addEventListener("afterprint", restoreTitle);
        window.print();
        setTimeout(restoreTitle, 1500);
    };

    const handleAnalyzeWithAI = async () => {
        setIsAnalyzing(true);
        setStatusMessage("Analyzing ATS match with SkillLens AI...");
        try {
            const role = resumeData.profile.jobTitle || "Software Engineer";
            const summary = [
                `Name: ${resumeData.profile.fullName} | Email: ${resumeData.profile.email || ""} | Phone: ${resumeData.profile.phone || ""} | Role: ${role} | Location: ${resumeData.profile.location || ""} | Summary: ${resumeData.profile.summary}`,
                resumeData.experiences?.length
                    ? `Experience:\n${resumeData.experiences.map((e) => `${e.role} @ ${e.company} (${e.startDate}-${e.current ? "Present" : e.endDate}): ${e.highlights.filter(Boolean).join("; ")}`).join("\n")}`
                    : "",
                resumeData.projects?.length
                    ? `Projects:\n${resumeData.projects.map((p) => `${p.name} [${p.technologies}]: ${p.description} ${p.highlights.filter(Boolean).join("; ")}`).join("\n")}`
                    : "",
                resumeData.education?.length
                    ? `Education:\n${resumeData.education.map((ed) => `${ed.degree} ${ed.field} @ ${ed.institution} (${ed.endDate})`).join("\n")}`
                    : "",
                resumeData.skillCategories?.length
                    ? `Skills:\n${resumeData.skillCategories.map((c) => `${c.category}: ${c.skills.join(", ")}`).join(" | ")}`
                    : "",
                resumeData.certifications?.length
                    ? `Certifications:\n${resumeData.certifications.map((c) => `${c.name} (${c.issuer})`).join(", ")}`
                    : "",
            ].filter(Boolean).join("\n\n");

            const prompt = `${prepareInstructions({ jobTitle: role, jobDescription: `Standard ATS requirements for ${role}` })}\n\n${summary}`;
            const { endpoint, selectedModel } = useOllamaStore.getState();

            let feedback: Feedback;
            try {
                const text = await runOllamaPrompt({ endpoint, model: selectedModel, prompt });
                feedback = parseFeedbackResponse(text);
            } catch {
                feedback = buildLocalAtsFeedback(summary, role);
            }

            const uuid = generateUUID();
            const record: Resume = {
                id: uuid,
                companyName: resumeData.profile.fullName || resumeData.title || "Built with SkillLens",
                jobTitle: role,
                imagePath: "",
                resumePath: "",
                feedback,
                resumeData: JSON.parse(JSON.stringify(resumeData)),
                createdAt: new Date().toISOString(),
            };

            saveLocalAnalyzedResume(record);
            navigate(`/resume/${uuid}`);
        } catch (e: any) {
            alert(e?.message || "AI analysis failed. Please try again.");
            setIsAnalyzing(false);
        }
    };

    return (
        <main className="bg-slate-100 min-h-screen !pt-0 flex flex-col print:block print:bg-white print:p-0">
            <div className="print:hidden"><Navbar /></div>

            {/* Toolbar */}
            <header className="bg-white border-b border-gray-200 px-4 lg:px-6 py-2.5 sticky top-0 z-30 shadow-2xs print:hidden">
                <div className="max-w-[1920px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
                    {/* Left: Title */}
                    <div className="flex items-center gap-2">
                        <Link to="/" className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg font-semibold">← Dashboard</Link>
                        <input
                            type="text"
                            value={resumeData.title}
                            onChange={(e) => setResumeData({ ...resumeData, title: e.target.value })}
                            className="font-bold text-gray-900 text-sm focus:outline-indigo-500 bg-transparent px-1 rounded"
                            placeholder="Resume Title"
                        />
                        {saveFeedback && <span className="text-emerald-600 font-bold text-[11px]">✓ {saveFeedback}</span>}
                    </div>

                    {/* Middle: Customization */}
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setIsTemplateModalOpen(true)} className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg border border-indigo-200 cursor-pointer">
                            📋 Templates
                        </button>

                        <select value={resumeData.theme?.template || "modern"} onChange={(e) => updateTheme({ template: e.target.value as TemplateStyle })} className="bg-gray-50 font-medium text-gray-700 rounded-lg px-2 py-1.5 border border-gray-200 cursor-pointer">
                            <option value="modern">Modern</option>
                            <option value="ats-classic">ATS Classic</option>
                            <option value="minimal">Minimal</option>
                            <option value="executive">Executive</option>
                            <option value="tech">Tech</option>
                        </select>

                        <select value={resumeData.theme?.fontFamily || "inter"} onChange={(e) => updateTheme({ fontFamily: e.target.value as FontFamily })} className="hidden sm:block bg-gray-50 font-medium text-gray-700 rounded-lg px-2 py-1.5 border border-gray-200 cursor-pointer">
                            <option value="inter">Inter Sans</option>
                            <option value="serif">Serif</option>
                            <option value="mona">Mona Sans</option>
                            <option value="roboto">Roboto</option>
                        </select>

                        <select value={resumeData.theme?.spacing || "normal"} onChange={(e) => updateTheme({ spacing: e.target.value as SpacingDensity })} className="hidden md:block bg-gray-50 font-medium text-gray-700 rounded-lg px-2 py-1.5 border border-gray-200 cursor-pointer">
                            <option value="compact">Compact (1-Page)</option>
                            <option value="normal">Normal</option>
                            <option value="spacious">Spacious</option>
                        </select>

                        <div className="hidden xl:flex items-center gap-1 bg-gray-50 rounded-lg p-1 border border-gray-200">
                            {COLORS.map((c) => (
                                <button key={c} type="button" onClick={() => updateTheme({ primaryColor: c })} className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${resumeData.theme?.primaryColor === c ? "scale-125 ring-2 ring-indigo-500 ring-offset-1" : "opacity-80 hover:scale-110"}`} style={{ backgroundColor: c }} />
                            ))}
                        </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-1.5">
                        <input type="file" ref={fileInputRef} onChange={handleImportJson} accept=".json" className="hidden" />
                        <button type="button" onClick={handleSaveDraft} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg cursor-pointer">💾 Save</button>
                        <button type="button" onClick={handleExportJson} className="hidden lg:block px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg cursor-pointer">Export JSON</button>
                        <button type="button" onClick={handleDownloadPdf} className="px-3 py-1.5 bg-slate-900 hover:bg-black text-white font-bold rounded-lg cursor-pointer">⬇️ Download PDF</button>
                        <button type="button" onClick={handleAnalyzeWithAI} disabled={isAnalyzing} className="px-3.5 py-1.5 primary-gradient text-white font-bold rounded-lg shadow-sm hover:opacity-90 disabled:opacity-50 cursor-pointer">
                            {isAnalyzing ? "Analyzing..." : "✨ AI Review"}
                        </button>
                    </div>
                </div>
            </header>

            {/* AI Loading Modal */}
            {isAnalyzing && (
                <div className="fixed inset-0 z-50 bg-white/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center animate-fade-in print:hidden">
                    <img src="/images/resume-scan.gif" alt="Scanning" className="w-44 mb-4" />
                    <h2 className="text-xl font-bold text-gray-900 mb-1">Analyzing Your Resume</h2>
                    <p className="text-xs font-semibold text-indigo-600 animate-pulse">{statusMessage}</p>
                </div>
            )}

            {/* Mobile View Toggle */}
            <div className="flex lg:hidden bg-white border-b p-1.5 justify-center gap-2 print:hidden text-xs">
                <button type="button" onClick={() => setMobileView("editor")} className={`flex-1 py-1.5 font-bold rounded-lg ${mobileView === "editor" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700"}`}>✏️ Form</button>
                <button type="button" onClick={() => setMobileView("preview")} className={`flex-1 py-1.5 font-bold rounded-lg ${mobileView === "preview" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700"}`}>👁️ Preview</button>
            </div>

            {/* Main Area */}
            <div className="flex-1 max-w-[1920px] w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start print:block print:p-0 print:m-0 print:w-full">
                <div className={`lg:col-span-6 xl:col-span-5 h-full ${mobileView === "preview" ? "hidden lg:block" : "block"} print:hidden`}>
                    <ResumeForm data={resumeData} onChange={setResumeData} />
                </div>

                <div className={`lg:col-span-6 xl:col-span-7 flex flex-col items-center ${mobileView === "editor" ? "hidden lg:flex" : "flex"} print:!block print:w-full`}>
                    {/* Zoom bar */}
                    <div className="flex items-center justify-between w-full max-w-[8.5in] bg-white rounded-xl p-2 mb-3 border border-gray-200 shadow-2xs print:hidden text-xs">
                        <span className="font-bold text-gray-700">Live Preview</span>
                        <div className="flex items-center gap-1">
                            <button type="button" onClick={() => setZoomScale((z) => Math.max(0.4, Number((z - 0.05).toFixed(2))))} className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 font-bold">-</button>
                            <span className="font-mono text-gray-600 w-10 text-center">{Math.round(zoomScale * 100)}%</span>
                            <button type="button" onClick={() => setZoomScale((z) => Math.min(1.3, Number((z + 0.05).toFixed(2))))} className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 font-bold">+</button>
                            <button type="button" onClick={() => setZoomScale(0.85)} className="px-2 py-0.5 rounded bg-gray-100 text-gray-500 font-medium ml-1">Reset</button>
                        </div>
                    </div>
                    <div className="w-full flex justify-center overflow-x-auto pb-12 pt-1 scrollbar-thin print:p-0 print:m-0 print:overflow-visible print:block">
                        <ResumePreview data={resumeData} scale={zoomScale} />
                    </div>
                </div>
            </div>

            <TemplateModal
                isOpen={isTemplateModalOpen}
                onClose={() => setIsTemplateModalOpen(false)}
                onSelectTemplate={(t) => { setResumeData(JSON.parse(JSON.stringify(t))); setSaveFeedback("Template loaded!"); setTimeout(() => setSaveFeedback(""), 3000); }}
            />
        </main>
    );
}
