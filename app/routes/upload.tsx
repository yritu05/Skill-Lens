import React, { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import Navbar from "~/components/Navbar";
import FileUploader from "~/components/FileUploader";
import { generateUUID } from "~/lib/utils";
import { extractPdfTextAndPreview } from "~/lib/pdf2img";
import { useOllamaStore } from "~/lib/ollamaStore";
import { runOllamaPrompt } from "~/lib/ollama";
import { buildLocalAtsFeedback, parseFeedbackResponse, saveLocalAnalyzedResume } from "~/lib/feedback";
import { prepareInstructions } from "../../constants";

export const meta = () => [{ title: "SkillLens | Upload Resume" }, { name: "description", content: "Upload your resume for instant AI analysis" }];

export default function Upload() {
    const navigate = useNavigate();
    const [isProcessing, setIsProcessing] = useState(false);
    const [statusText, setStatusText] = useState("");
    const [errorText, setErrorText] = useState("");
    const [file, setFile] = useState<File | null>(null);

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!file || isProcessing) return;

        const form = new FormData(e.currentTarget);
        const companyName = (form.get("company-name") as string) || "";
        const jobTitle = (form.get("job-title") as string) || "";
        const jobDescription = (form.get("job-description") as string) || "";

        setIsProcessing(true);
        setErrorText("");
        setStatusText("Reading PDF & generating preview...");

        try {
            const { text: pdfText, previewDataUrl } = await extractPdfTextAndPreview(file);
            if (!pdfText && !previewDataUrl) {
                throw new Error("Could not read this PDF. Please try another file.");
            }

            setStatusText("Running ATS & Skill analysis...");
            const uuid = generateUUID();
            const prompt = `${prepareInstructions({ jobTitle, jobDescription })}\n\nResume Content:\n${pdfText.slice(0, 6000)}`;
            const { endpoint, selectedModel } = useOllamaStore.getState();

            let feedback: Feedback;
            try {
                const rawReply = await runOllamaPrompt({ endpoint, model: selectedModel, prompt });
                feedback = parseFeedbackResponse(rawReply);
            } catch {
                feedback = buildLocalAtsFeedback(pdfText, jobTitle, jobDescription);
            }

            const data: Resume & { jobDescription?: string } = {
                id: uuid,
                resumePath: "",
                imagePath: previewDataUrl,
                companyName,
                jobTitle,
                jobDescription,
                feedback,
                createdAt: new Date().toISOString(),
            };

            saveLocalAnalyzedResume(data);

            try {
                useOllamaStore.getState().syncUploadedResumesToRag([data]);
                if (jobDescription) {
                    useOllamaStore.getState().addCustomRagDoc(
                        `${jobTitle} @ ${companyName || "Target Company"} (Job Description)`,
                        jobDescription,
                        "job_description"
                    );
                }
            } catch {}

            navigate(`/resume/${uuid}`);
        } catch (err: any) {
            setErrorText(err?.message || "Failed to analyze resume. Please try again.");
            setIsProcessing(false);
        }
    };

    return (
        <main className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen">
            <Navbar />
            <section className="main-section">
                <div className="page-heading py-16 max-w-xl mx-auto">
                    <h1>Smart Feedback for Your Dream Job</h1>
                    {isProcessing ? (
                        <div className="space-y-4 my-8">
                            <h2 className="text-sm font-semibold text-indigo-600 animate-pulse">{statusText}</h2>
                            <img src="/images/resume-scan.gif" className="w-full rounded-2xl shadow-sm" alt="Scanning" />
                        </div>
                    ) : (
                        <>
                            <h2>Drop your resume for an ATS score and improvement tips</h2>
                            {errorText && (
                                <div className="w-full mt-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium text-left">
                                    ⚠️ {errorText}
                                </div>
                            )}
                            <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-8 text-left">
                                <div className="form-div">
                                    <label htmlFor="company-name">Company Name</label>
                                    <input type="text" name="company-name" placeholder="e.g. Google, Stripe" id="company-name" />
                                </div>
                                <div className="form-div">
                                    <label htmlFor="job-title">Job Title</label>
                                    <input type="text" name="job-title" placeholder="e.g. Software Engineer" id="job-title" required />
                                </div>
                                <div className="form-div">
                                    <label htmlFor="job-description">Job Description</label>
                                    <textarea rows={4} name="job-description" placeholder="Paste job description..." id="job-description" />
                                </div>
                                <div className="form-div">
                                    <label>Upload Resume PDF</label>
                                    <FileUploader onFileSelect={setFile} />
                                </div>
                                <button className="primary-button cursor-pointer disabled:opacity-50" type="submit" disabled={!file}>
                                    Analyze Resume →
                                </button>
                            </form>
                        </>
                    )}
                </div>
            </section>
        </main>
    );
}
