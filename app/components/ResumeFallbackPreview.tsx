import React from "react";
import { normalizeFeedback } from "~/lib/feedback";

interface ResumeFallbackPreviewProps {
    companyName?: string;
    jobTitle?: string;
    feedback: Feedback;
    compact?: boolean;
}

export const ResumeFallbackPreview: React.FC<ResumeFallbackPreviewProps> = ({
    companyName,
    jobTitle,
    feedback,
    compact = false,
}) => {
    const normalized = normalizeFeedback(feedback);
    const categories = [
        { label: "ATS Compatibility", score: normalized.ATS.score },
        { label: "Tone & Style", score: normalized.toneAndStyle.score },
        { label: "Content Quality", score: normalized.content.score },
        { label: "Structure", score: normalized.structure.score },
        { label: "Skills Match", score: normalized.skills.score },
    ];

    const topTips = [
        ...normalized.ATS.tips.map((t) => ({ type: t.type, text: t.tip })),
        ...normalized.content.tips.map((t) => ({ type: t.type, text: t.tip })),
        ...normalized.skills.tips.map((t) => ({ type: t.type, text: t.tip })),
    ].slice(0, compact ? 3 : 6);

    return (
        <div className={`w-full bg-white rounded-xl border border-gray-100 flex flex-col justify-between ${compact ? "h-[350px] max-sm:h-[200px] p-4 overflow-hidden" : "p-6 space-y-5 shadow-sm max-w-lg mx-auto"}`}>
            <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
                    <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                            ATS Score Breakdown
                        </p>
                        <h4 className="text-xs font-bold text-gray-900 truncate">
                            {companyName || jobTitle || "Resume Review"}
                        </h4>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 shrink-0">
                        {normalized.overallScore}/100
                    </span>
                </div>

                <div className="space-y-2">
                    {categories.map((cat) => {
                        const barColor =
                            cat.score > 70
                                ? "bg-emerald-500"
                                : cat.score > 49
                                ? "bg-amber-400"
                                : "bg-rose-400";
                        return (
                            <div key={cat.label} className="space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-medium text-gray-700">{cat.label}</span>
                                    <span className="font-mono font-semibold text-gray-900">{cat.score}%</span>
                                </div>
                                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full ${barColor}`}
                                        style={{ width: `${cat.score}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {topTips.length > 0 && (
                <div className="pt-2.5 border-t border-gray-100 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Key Takeaways
                    </p>
                    {topTips.map((tip, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-[11px] text-gray-600 leading-snug">
                            <span className={tip.type === "good" ? "text-emerald-600" : "text-amber-600"}>
                                {tip.type === "good" ? "✓" : "•"}
                            </span>
                            <span className="line-clamp-1">{tip.text}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
