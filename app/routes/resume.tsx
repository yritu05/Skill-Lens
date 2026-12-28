import { Link, useNavigate, useParams } from "react-router";
import { useEffect, useState } from "react";
import { getLocalAnalyzedResumeById, normalizeFeedback } from "~/lib/feedback";
import Summary from "~/components/Summary";
import ATS from "~/components/ATS";
import Details from "~/components/Details";
import { ResumePreview } from "~/components/builder/ResumePreview";
import { ResumeFallbackPreview } from "~/components/ResumeFallbackPreview";
import type { ResumeData } from "~/../types/builder";

export const meta = () => [{ title: "SkillLens | Review" }, { name: "description", content: "Resume analysis overview" }];

export default function Resume() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [imgUrl, setImgUrl] = useState("");
    const [recordMeta, setRecordMeta] = useState<{ companyName?: string; jobTitle?: string }>({});
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const [builtResume, setBuiltResume] = useState<ResumeData | null>(null);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        if (!id) return;
        const localRecord = getLocalAnalyzedResumeById(id);
        if (!localRecord) {
            setNotFound(true);
            return;
        }

        setNotFound(false);
        setRecordMeta({ companyName: localRecord.companyName, jobTitle: localRecord.jobTitle });
        setFeedback(normalizeFeedback(localRecord.feedback));

        if (localRecord.resumeData) {
            setBuiltResume(localRecord.resumeData);
        } else if (
            localRecord.imagePath &&
            (localRecord.imagePath.startsWith("data:") || localRecord.imagePath.startsWith("/images/"))
        ) {
            setImgUrl(localRecord.imagePath);
        }
    }, [id]);

    const handleOpenInBuilder = () => {
        if (builtResume) {
            try {
                localStorage.setItem("skilllens_resume_draft_v1", JSON.stringify(builtResume));
            } catch {}
        }
        navigate("/builder");
    };

    const handleDownloadPdf = () => {
        const prevTitle = document.title;
        const safeName = (builtResume?.profile?.fullName || builtResume?.title || "Resume")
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

    return (
        <main className="!pt-0 print:block print:bg-white print:p-0">
            <nav className="resume-nav print:hidden">
                <Link to="/" className="back-button">
                    <img src="/icons/back.svg" alt="back" className="w-2.5 h-2.5" />
                    <span className="text-gray-800 text-sm font-semibold">Back to Dashboard</span>
                </Link>
                {builtResume && (
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleOpenInBuilder}
                            className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full border border-indigo-200 cursor-pointer transition-colors"
                        >
                            ✏️ Edit in Builder
                        </button>
                        <button
                            type="button"
                            onClick={handleDownloadPdf}
                            className="px-3.5 py-2 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-full cursor-pointer transition-colors"
                        >
                            ⬇️ Download PDF
                        </button>
                    </div>
                )}
            </nav>
            <div className="flex flex-row w-full max-lg:flex-col-reverse print:block">
                <section className="feedback-section bg-[url('/images/bg-small.svg')] bg-cover h-[100vh] sticky top-0 items-center justify-center overflow-y-auto print:static print:h-auto print:w-full print:bg-none print:p-0">
                    {builtResume ? (
                        <div className="w-full flex justify-center py-4 print:p-0">
                            <div className="origin-top scale-[0.58] sm:scale-[0.65] xl:scale-[0.72] print:scale-100">
                                <ResumePreview data={builtResume} isPrintOnly />
                            </div>
                        </div>
                    ) : imgUrl ? (
                        <div className="gradient-border max-sm:m-0 h-[90%] w-fit">
                            <img src={imgUrl} className="w-full h-full object-contain rounded-2xl" alt="resume" />
                        </div>
                    ) : feedback ? (
                        <div className="w-full flex items-center justify-center px-4">
                            <ResumeFallbackPreview
                                companyName={recordMeta.companyName}
                                jobTitle={recordMeta.jobTitle}
                                feedback={feedback}
                            />
                        </div>
                    ) : notFound ? (
                        <div className="bg-white/90 rounded-2xl p-6 text-center text-xs text-gray-500 border border-gray-200">
                            Resume preview unavailable.
                        </div>
                    ) : (
                        <img src="/images/resume-scan-2.gif" className="w-56 opacity-80" alt="Loading preview" />
                    )}
                </section>
                <section className="feedback-section p-8 space-y-6 print:hidden">
                    <h2 className="text-3xl font-bold text-gray-900">Resume Review</h2>
                    {feedback ? (
                        <div className="flex flex-col gap-6 animate-in fade-in duration-300">
                            <Summary feedback={feedback} />
                            <ATS score={feedback.ATS?.score || 0} suggestions={feedback.ATS?.tips || []} />
                            <Details feedback={feedback} />
                        </div>
                    ) : notFound ? (
                        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
                            <p className="text-sm font-semibold text-gray-800">Resume review not found</p>
                            <p className="text-xs text-gray-500">This review may have been removed or created in another session.</p>
                            <Link to="/" className="inline-block px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-full">
                                Return to Dashboard
                            </Link>
                        </div>
                    ) : (
                        <img src="/images/resume-scan-2.gif" className="w-full" alt="Loading" />
                    )}
                </section>
            </div>
        </main>
    );
}
