const LOCAL_REVIEWS_KEY = "skilllens_analyzed_resumes_v1";

type DetailTip = {
    type: "good" | "improve";
    tip: string;
    explanation: string;
};

type AtsTip = {
    type: "good" | "improve";
    tip: string;
};

function clampScore(value: unknown, fallback = 0): number {
    const num = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeAtsTips(raw: unknown): AtsTip[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item): AtsTip => ({
            type: item.type === "good" ? "good" : "improve",
            tip: typeof item.tip === "string" ? item.tip : String(item.tip ?? ""),
        }))
        .filter((t) => t.tip.trim().length > 0);
}

function normalizeDetailTips(raw: unknown): DetailTip[] {
    if (!Array.isArray(raw)) return [];
    return raw
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
        .map((item): DetailTip => ({
            type: item.type === "good" ? "good" : "improve",
            tip: typeof item.tip === "string" ? item.tip : String(item.tip ?? ""),
            explanation: typeof item.explanation === "string" ? item.explanation : String(item.explanation ?? ""),
        }))
        .filter((t) => t.tip.trim().length > 0 || t.explanation.trim().length > 0);
}

function normalizeSection(raw: unknown): { score: number; tips: DetailTip[] } {
    const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    return {
        score: clampScore(obj.score, 0),
        tips: normalizeDetailTips(obj.tips),
    };
}

export function normalizeFeedback(raw: unknown): Feedback {
    const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const atsObj = obj.ATS && typeof obj.ATS === "object" ? (obj.ATS as Record<string, unknown>) : {};

    const toneAndStyle = normalizeSection(obj.toneAndStyle);
    const content = normalizeSection(obj.content);
    const structure = normalizeSection(obj.structure);
    const skills = normalizeSection(obj.skills);
    const atsScore = clampScore(atsObj.score, 0);

    const computedOverall = Math.round(
        (atsScore + toneAndStyle.score + content.score + structure.score + skills.score) / 5
    );

    return {
        overallScore: clampScore(obj.overallScore, computedOverall),
        ATS: {
            score: atsScore,
            tips: normalizeAtsTips(atsObj.tips),
        },
        toneAndStyle,
        content,
        structure,
        skills,
    };
}

export function parseFeedbackResponse(rawText: string): Feedback {
    const cleaned = rawText
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/g, "")
        .trim();

    try {
        return normalizeFeedback(JSON.parse(cleaned));
    } catch {
        const firstBrace = cleaned.indexOf("{");
        const lastBrace = cleaned.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            const candidate = cleaned.slice(firstBrace, lastBrace + 1);
            return normalizeFeedback(JSON.parse(candidate));
        }
        throw new Error("AI response was not valid JSON feedback.");
    }
}

export function saveLocalAnalyzedResume(record: Resume): void {
    if (typeof window === "undefined") return;
    try {
        const existing = getLocalAnalyzedResumes();
        const next = [record, ...existing.filter((r) => r.id !== record.id)].slice(0, 30);
        localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(next));
    } catch {
        // Ignore storage quota errors
    }
}

export function getLocalAnalyzedResumes(): Resume[] {
    if (typeof window === "undefined") return [];
    try {
        const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function getLocalAnalyzedResumeById(id: string): Resume | null {
    return getLocalAnalyzedResumes().find((r) => r.id === id) || null;
}

export function buildLocalAtsFeedback(
    resumeText: string,
    jobTitle: string,
    jobDescription = ""
): Feedback {
    const lower = resumeText.toLowerCase();
    const hasEmail = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(resumeText);
    const hasPhone = /\+?\d[\d\s()-]{7,}/.test(resumeText);
    const hasMetrics = /\b\d+%|\$\d+|\b\d+\+/.test(resumeText);
    const hasSummary = /\b(summary|profile|objective)\b/i.test(resumeText);
    const hasExperience = /\b(experience|intern|engineer|developer|analyst)\b/i.test(resumeText);
    const hasSkills = /\b(skills|python|javascript|typescript|react|sql|aws|docker)\b/i.test(resumeText);

    const jdWords = Array.from(
        new Set(
            jobDescription
                .toLowerCase()
                .match(/\b[a-z][a-z0-9.+#-]{2,}\b/g) || []
        )
    ).filter((w) => !["the", "and", "for", "with", "that", "this", "from", "will", "have", "your"].includes(w));

    const matchedJd = jdWords.filter((w) => lower.includes(w));
    const missingJd = jdWords.filter((w) => !lower.includes(w)).slice(0, 5);

    const atsScore = Math.min(95, 50 + (hasEmail ? 10 : 0) + (hasPhone ? 10 : 0) + (hasSkills ? 15 : 0) + (matchedJd.length > 0 ? 10 : 0));
    const contentScore = Math.min(95, 50 + (hasMetrics ? 20 : 0) + (hasExperience ? 15 : 0) + (resumeText.length > 350 ? 10 : 0));
    const structureScore = Math.min(95, 55 + (hasSummary ? 15 : 0) + (hasExperience ? 15 : 0) + (hasSkills ? 10 : 0));
    const toneScore = hasMetrics ? 82 : 68;
    const skillsScore = jdWords.length > 0
        ? Math.min(95, Math.max(45, Math.round((matchedJd.length / Math.max(1, Math.min(jdWords.length, 12))) * 90)))
        : (hasSkills ? 78 : 55);
    const overallScore = Math.round((atsScore + contentScore + structureScore + toneScore + skillsScore) / 5);

    return {
        overallScore,
        ATS: {
            score: atsScore,
            tips: [
                { type: hasEmail && hasPhone ? "good" : "improve", tip: hasEmail && hasPhone ? "Contact details (email & phone) are clearly detectable." : "Include both a professional email and phone number at the top." },
                { type: hasSkills ? "good" : "improve", tip: hasSkills ? "Technical skills section is present for ATS keyword parsing." : "Add a dedicated Skills section with relevant technical keywords." },
                { type: missingJd.length === 0 ? "good" : "improve", tip: missingJd.length > 0 ? `Consider adding role keywords: ${missingJd.join(", ")}.` : `Well aligned with ${jobTitle || "target role"} keywords.` },
            ],
        },
        toneAndStyle: {
            score: toneScore,
            tips: [
                { type: hasMetrics ? "good" : "improve", tip: hasMetrics ? "Quantifiable impact metrics found" : "Add measurable outcomes", explanation: hasMetrics ? "Your resume includes numbers or percentages that demonstrate concrete results." : "Use numbers, percentages, or scale (e.g., 'Reduced latency by 35%') to strengthen impact." },
                { type: "good", tip: "Professional ATS-friendly phrasing", explanation: "Keep bullet points concise and start each one with a strong action verb." },
            ],
        },
        content: {
            score: contentScore,
            tips: [
                { type: hasExperience ? "good" : "improve", tip: hasExperience ? "Relevant experience & projects included" : "Highlight hands-on experience", explanation: hasExperience ? "Work experience or project details provide clear evidence of your background." : "Add projects, internships, or coursework demonstrating practical skills." },
                { type: hasMetrics ? "good" : "improve", tip: "Use the Google XYZ bullet formula", explanation: "Structure accomplishments as: Accomplished [X] as measured by [Y] by doing [Z]." },
            ],
        },
        structure: {
            score: structureScore,
            tips: [
                { type: hasSummary ? "good" : "improve", tip: hasSummary ? "Clear summary section detected" : "Add a concise professional summary", explanation: hasSummary ? "A top summary helps recruiters and ATS systems quickly understand your target role." : "Include a 2-3 sentence summary tailored to your target job title." },
                { type: "good", tip: "Standard section ordering", explanation: "Keep headings simple (Summary, Experience, Projects, Skills, Education) so ATS parsers read them cleanly." },
            ],
        },
        skills: {
            score: skillsScore,
            tips: [
                { type: hasSkills ? "good" : "improve", tip: hasSkills ? "Core technical skills listed" : "Expand technical skill coverage", explanation: missingJd.length > 0 ? `Keywords from the job description to consider: ${missingJd.join(", ")}.` : "Group skills cleanly by category (Languages, Frameworks, Cloud/Tools)." },
            ],
        },
    };
}

