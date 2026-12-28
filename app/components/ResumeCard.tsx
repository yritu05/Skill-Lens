import React, { useState } from "react";
import { Link } from "react-router";
import ScoreCircle from "~/components/ScoreCircle";
import { ResumePreview } from "~/components/builder/ResumePreview";
import { ResumeFallbackPreview } from "~/components/ResumeFallbackPreview";

export const ResumeCard = ({ resume }: { resume: Resume }) => {
    const { id, companyName, jobTitle, feedback, imagePath, resumeData } = resume;
    const [imgFailed, setImgFailed] = useState(false);

    const hasInlineImage = Boolean(
        imagePath && (imagePath.startsWith("data:") || imagePath.startsWith("/images/"))
    );
    const score = feedback?.overallScore ?? 0;

    return (
        <Link to={`/resume/${id}`} className="resume-card animate-in fade-in duration-1000">
            <div className="resume-card-header">
                <div className="flex flex-col gap-2 min-w-0">
                    {companyName && <h2 className="!text-black font-bold break-words">{companyName}</h2>}
                    {jobTitle && <h3 className="text-lg break-words text-gray-500">{jobTitle}</h3>}
                    {!companyName && !jobTitle && <h2 className="!text-black font-bold">Resume</h2>}
                </div>
                <div className="flex-shrink-0">
                    <ScoreCircle score={score} />
                </div>
            </div>

            {resumeData ? (
                <div className="gradient-border animate-in fade-in duration-1000">
                    <div className="w-full h-[350px] max-sm:h-[200px] overflow-hidden bg-white rounded-xl relative">
                        <div className="origin-top-left scale-[0.35] lg:scale-[0.44] xl:scale-[0.52] pointer-events-none select-none">
                            <ResumePreview data={resumeData} isPrintOnly className="!shadow-none !rounded-none" />
                        </div>
                    </div>
                </div>
            ) : hasInlineImage && !imgFailed ? (
                <div className="gradient-border animate-in fade-in duration-1000">
                    <div className="w-full h-full">
                        <img
                            src={imagePath}
                            alt="resume"
                            onError={() => setImgFailed(true)}
                            className="w-full h-[350px] max-sm:h-[200px] object-cover object-top rounded-xl bg-white"
                        />
                    </div>
                </div>
            ) : (
                <div className="gradient-border animate-in fade-in duration-500">
                    <ResumeFallbackPreview
                        companyName={companyName}
                        jobTitle={jobTitle}
                        feedback={feedback}
                        compact
                    />
                </div>
            )}
        </Link>
    );
};
