import type { ResumeData } from "~/../types/builder";

export interface MarketJob {
    id: string;
    title: string;
    company: string;
    companyLogo?: string;
    location: string;
    isRemote?: boolean;
    jobType: "job" | "internship" | "contract";
    description: string;
    url: string;
    salary?: string;
    tags: string[];
    source: string;
    postedAt?: string;
    matchScore?: number;
    matchedSkills?: string[];
    missingSkills?: string[];
}

export interface DirectSearchPortal {
    name: string;
    type: "all" | "job" | "internship";
    url: string;
    icon: string;
    description: string;
    badge: string;
    category: string;
}

export interface UserSkillProfile {
    fullName?: string;
    jobTitle: string;
    skills: string[];
    experienceYears?: number;
    location?: string;
    preferredRole?: string;
    allKeywords: string[];
}

const ROLE_SKILL_HINTS: { match: RegExp; tags: string[] }[] = [
    { match: /machine\s*learning|ml\b/i, tags: ["Python", "Machine Learning", "PyTorch", "TensorFlow", "Scikit-learn", "SQL"] },
    { match: /\bai\b|artificial\s*intelligence|llm|gen\s*ai/i, tags: ["Python", "LLMs", "RAG", "PyTorch", "FastAPI", "Hugging Face"] },
    { match: /data\s*scien/i, tags: ["Python", "Machine Learning", "Pandas", "NumPy", "SQL", "Statistics"] },
    { match: /data\s*analyst|analytics|bi\b/i, tags: ["SQL", "Python", "Pandas", "Power BI", "Tableau", "Excel"] },
    { match: /devops|cloud|sre/i, tags: ["AWS", "Docker", "Kubernetes", "Terraform", "CI/CD", "Linux"] },
    { match: /front[\s-]?end|react|ui/i, tags: ["React", "TypeScript", "JavaScript", "Next.js", "Tailwind CSS"] },
    { match: /back[\s-]?end|api/i, tags: ["Python", "Node.js", "FastAPI", "PostgreSQL", "Docker", "REST API"] },
    { match: /full[\s-]?stack/i, tags: ["React", "TypeScript", "Node.js", "Next.js", "PostgreSQL", "Docker"] },
    { match: /mobile|android|ios|flutter/i, tags: ["React Native", "Flutter", "TypeScript", "Kotlin", "Swift"] },
    { match: /security|cyber/i, tags: ["Linux", "Networking", "Python", "AWS", "Security"] },
];

const TECH_TERMS_REGEX = /\b(react|next\.js|vue|angular|svelte|typescript|javascript|python|java|c\+\+|c\#|go|golang|rust|node\.js|express|fastapi|django|flask|spring boot|sql|postgresql|mysql|mongodb|redis|graphql|rest api|docker|kubernetes|aws|azure|gcp|ci\/cd|terraform|linux|html5|css3|tailwind css|figma|ui\/ux|machine learning|pytorch|tensorflow|scikit-learn|llm|rag|pandas|numpy|tableau|power bi|deep learning|nlp)\b/gi;

function extractKeywords(text?: string): string[] {
    if (!text) return [];
    return (text.match(TECH_TERMS_REGEX) || []).map((s) => s.toLowerCase());
}

/**
 * Extracts candidate profile, skills, and target roles from builder resume or uploaded scans.
 */
export function extractProfileFromResume(resume: ResumeData | null, uploadedResumes: any[] = []): UserSkillProfile {
    const rawSkills = new Set<string>();
    const keywords = new Set<string>();
    let jobTitle = resume?.profile?.jobTitle || "Software Engineer";
    const fullName = resume?.profile?.fullName || "Candidate";
    const location = resume?.profile?.location || "Remote / Anywhere";

    if (resume) {
        extractKeywords(resume.profile?.summary).forEach((k) => keywords.add(k));
        resume.skillCategories?.forEach((c) =>
            c.skills?.forEach((s) => {
                const t = s.trim();
                if (t) { rawSkills.add(t); keywords.add(t.toLowerCase()); }
            })
        );
        resume.projects?.forEach((p) => {
            p.technologies?.split(/[,/|•]+/).forEach((t) => {
                const clean = t.trim();
                if (clean) { rawSkills.add(clean); keywords.add(clean.toLowerCase()); }
            });
            extractKeywords(p.description).forEach((k) => keywords.add(k));
        });
        resume.experiences?.forEach((e) => {
            if (e.role && !resume.profile?.jobTitle) jobTitle = e.role;
            extractKeywords(e.description).forEach((k) => keywords.add(k));
            e.highlights?.forEach((h) => extractKeywords(h).forEach((k) => keywords.add(k)));
        });
    }

    uploadedResumes.forEach((up) => {
        if (up.jobTitle && jobTitle === "Software Engineer") jobTitle = up.jobTitle;
        up.feedback?.skills?.tips?.forEach((t: any) =>
            extractKeywords(t.tip + " " + (t.explanation || "")).forEach((k) => {
                rawSkills.add(k.charAt(0).toUpperCase() + k.slice(1));
                keywords.add(k);
            })
        );
    });

    if (rawSkills.size === 0) {
        ["React", "TypeScript", "JavaScript", "Python", "Node.js", "SQL", "Git"].forEach((d) => {
            rawSkills.add(d);
            keywords.add(d.toLowerCase());
        });
    }

    return {
        fullName,
        jobTitle,
        skills: Array.from(rawSkills),
        location,
        preferredRole: jobTitle,
        allKeywords: Array.from(keywords),
    };
}

const KNOWN_ROLES: { pattern: RegExp; label: string }[] = [
    { pattern: /\b(machine\s+learning|ml\s+engineer|\bml\b)/i, label: "Machine Learning Engineer" },
    { pattern: /\b(artificial\s+intelligence|ai\s+engineer|gen\s*ai|\bllm\b)/i, label: "AI Engineer" },
    { pattern: /\b(data\s+scien(ce|tist))/i, label: "Data Scientist" },
    { pattern: /\b(data\s+analyst|business\s+analyst|data\s+analytics)/i, label: "Data Analyst" },
    { pattern: /\b(devops|site\s+reliability|\bsre\b|cloud\s+engineer)/i, label: "DevOps Cloud Engineer" },
    { pattern: /\b(full[\s-]?stack)/i, label: "Full Stack Developer" },
    { pattern: /\b(front[\s-]?end|react\s+developer|ui\s+engineer)/i, label: "Frontend Engineer" },
    { pattern: /\b(back[\s-]?end|python\s+developer|node\.?js\s+developer)/i, label: "Backend Engineer" },
    { pattern: /\b(mobile|android|ios|react\s+native|flutter)/i, label: "Mobile Developer" },
    { pattern: /\b(cyber\s*security|security\s+engineer)/i, label: "Security Engineer" },
    { pattern: /\b(product\s+manager|product\s+management|\bpm\b)/i, label: "Product Manager" },
    { pattern: /\b(ui\/ux|ux\s+designer|product\s+designer)/i, label: "UI/UX Designer" },
];

export function extractRoleQueryFromMessage(text: string, fallbackRole: string): string {
    for (const r of KNOWN_ROLES) {
        if (r.pattern.test(text)) return r.label;
    }
    const techMatches = text.match(TECH_TERMS_REGEX);
    if (techMatches && techMatches.length > 0) {
        return `${Array.from(new Set(techMatches.map((t) => t.trim()))).slice(0, 2).join(" ")} Developer`;
    }
    const forMatch = text.match(/\b(?:for|as|in)\s+(?:an?\s+)?([a-z0-9\s/+-]{3,35}?)(?:\s+(?:role|roles|position|positions|job|jobs|intern|internship|internships))?(?:[.,!?]|$)/i);
    if (forMatch?.[1]) {
        const cleaned = forMatch[1].replace(/\b(my|the|related|matching|good|best|top)\b/gi, "").trim();
        if (cleaned.length >= 3) return cleaned;
    }
    return fallbackRole || "Software Engineer";
}

function getTagsForRole(activeRole: string, profile: UserSkillProfile): string[] {
    for (const hint of ROLE_SKILL_HINTS) {
        if (hint.match.test(activeRole)) return hint.tags;
    }
    return profile.skills.slice(0, 6);
}

/**
 * Generates role-specific opportunities with real pre-filtered application links across major job platforms.
 */
function buildRoleSpecificOpportunities(
    activeRole: string,
    profile: UserSkillProfile,
    typeFilter: "all" | "job" | "internship"
): Omit<MarketJob, "matchScore" | "matchedSkills" | "missingSkills">[] {
    const cleanRole = activeRole.replace(/\b(intern|internship|role|job)\b/gi, "").replace(/\s+/g, " ").trim() || "Software Engineer";
    const isIntern = typeFilter === "internship";
    const roleLabel = isIntern ? `${cleanRole} Intern` : cleanRole;
    const roleSlug = encodeURIComponent(cleanRole.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
    const roleQ = encodeURIComponent(roleLabel);
    const baseQ = encodeURIComponent(cleanRole);
    const tags = getTagsForRole(cleanRole, profile);

    if (isIntern) {
        return [
            {
                id: `role-li-intern-${roleSlug}`,
                title: `${cleanRole} Intern`,
                company: "LinkedIn Live Listings",
                location: "Remote / Hybrid",
                isRemote: true,
                jobType: "internship",
                description: `Live ${cleanRole} internship openings filtered for entry-level & student applicants.`,
                url: `https://www.linkedin.com/jobs/search/?keywords=${roleQ}&f_JT=I&f_TPR=r2592000`,
                salary: "Paid Internship",
                tags,
                source: "LinkedIn",
            },
            {
                id: `role-internshala-${roleSlug}`,
                title: `${cleanRole} Internship`,
                company: "Internshala Verified Companies",
                location: "Remote / India & Global",
                isRemote: true,
                jobType: "internship",
                description: `Stipend-backed ${cleanRole} internships with direct 1-click applications.`,
                url: `https://internshala.com/internships/${roleSlug}-internship`,
                salary: "Paid Stipend",
                tags,
                source: "Internshala",
            },
            {
                id: `role-wellfound-${roleSlug}`,
                title: `${cleanRole} Intern (Startups)`,
                company: "Wellfound Funded Startups",
                location: "Remote",
                isRemote: true,
                jobType: "internship",
                description: `Early-career ${cleanRole} internship roles at venture-backed tech startups.`,
                url: `https://wellfound.com/jobs?q=${roleQ}`,
                salary: "$25 - $55 / hr",
                tags,
                source: "Wellfound",
            },
            {
                id: `role-indeed-${roleSlug}`,
                title: `${cleanRole} Trainee / Intern`,
                company: "Indeed Employer Listings",
                location: "Worldwide / Remote",
                isRemote: true,
                jobType: "internship",
                description: `Active ${cleanRole} internship postings across global tech teams.`,
                url: `https://www.indeed.com/jobs?q=${roleQ}`,
                salary: "Competitive Stipend",
                tags,
                source: "Indeed",
            },
            {
                id: `role-google-${roleSlug}`,
                title: `${cleanRole} Intern (All Boards)`,
                company: "Google Jobs Aggregator",
                location: "Flexible",
                isRemote: true,
                jobType: "internship",
                description: `Aggregated ${cleanRole} internships across company career pages, Lever, and Greenhouse.`,
                url: `https://www.google.com/search?q=${encodeURIComponent(`${cleanRole} internship`)}&ibp=htl;jobs`,
                salary: "Varies by Company",
                tags,
                source: "Google Jobs",
            },
        ];
    }

    return [
        {
            id: `role-li-job-${roleSlug}`,
            title: `${cleanRole}`,
            company: "LinkedIn Live Jobs",
            location: "Remote / Hybrid",
            isRemote: true,
            jobType: "job",
            description: `Recent ${cleanRole} full-time openings matching your skills.`,
            url: `https://www.linkedin.com/jobs/search/?keywords=${baseQ}&f_TPR=r2592000`,
            salary: "Market Competitive",
            tags,
            source: "LinkedIn",
        },
        {
            id: `role-wellfound-job-${roleSlug}`,
            title: `${cleanRole} (Startup Teams)`,
            company: "Wellfound Tech Startups",
            location: "Remote",
            isRemote: true,
            jobType: "job",
            description: `Direct-apply ${cleanRole} roles at high-growth startups.`,
            url: `https://wellfound.com/jobs?q=${baseQ}`,
            salary: "Salary + Equity",
            tags,
            source: "Wellfound",
        },
        {
            id: `role-remotive-job-${roleSlug}`,
            title: `Remote ${cleanRole}`,
            company: "Remotive Vetted Remote",
            location: "100% Remote",
            isRemote: true,
            jobType: "job",
            description: `Hand-picked remote ${cleanRole} openings worldwide.`,
            url: `https://remotive.com/remote-jobs?search=${baseQ}`,
            salary: "Competitive",
            tags,
            source: "Remotive",
        },
        {
            id: `role-indeed-job-${roleSlug}`,
            title: `${cleanRole}`,
            company: "Indeed Direct Apply",
            location: "Worldwide / Hybrid",
            isRemote: true,
            jobType: "job",
            description: `Active ${cleanRole} job postings across enterprise and mid-size companies.`,
            url: `https://www.indeed.com/jobs?q=${baseQ}`,
            salary: "Market Rate",
            tags,
            source: "Indeed",
        },
    ];
}

/**
 * Generates direct pre-filtered application links for major global job boards based on user's skills & role.
 */
export function generateSearchPortals(profile: UserSkillProfile, queryOverride?: string): DirectSearchPortal[] {
    const activeRole = (queryOverride || profile.jobTitle || "Software Engineer").trim();
    const cleanRole = activeRole.replace(/\b(intern|internship|role|job)\b/gi, "").replace(/\s+/g, " ").trim() || activeRole;
    const roleQ = encodeURIComponent(cleanRole);
    const topSkills = profile.skills.slice(0, 3).join(" ");
    const combQ = encodeURIComponent(`${cleanRole} ${topSkills}`.trim());
    const internQ = encodeURIComponent(`${cleanRole} Intern`.trim());
    const slugRole = encodeURIComponent(cleanRole.toLowerCase().replace(/[^a-z0-9]+/g, "-"));

    return [
        { name: "LinkedIn Jobs", type: "job", icon: "💼", category: "Full-Time", badge: "Top Industry Portal", description: `Live ${cleanRole} positions.`, url: `https://www.linkedin.com/jobs/search/?keywords=${combQ}&f_TPR=r2592000` },
        { name: "LinkedIn Internships", type: "internship", icon: "🎓", category: "Internships", badge: "Student & Entry", description: `Curated ${cleanRole} internships.`, url: `https://www.linkedin.com/jobs/search/?keywords=${internQ}&f_JT=I` },
        { name: "Google Jobs Search", type: "all", icon: "🔍", category: "Live Aggregator", badge: "Web Search", description: "Aggregated live job postings.", url: `https://www.google.com/search?q=${encodeURIComponent(`${cleanRole} jobs internships`)}&ibp=htl;jobs` },
        { name: "Internshala", type: "internship", icon: "🚀", category: "Internships", badge: "Student Friendly", description: `Direct ${cleanRole} student internships.`, url: `https://internshala.com/internships/${slugRole}-internship` },
        { name: "Indeed Jobs", type: "all", icon: "📋", category: "Direct Apply", badge: "High Volume", description: `Open positions for ${cleanRole}.`, url: `https://www.indeed.com/jobs?q=${roleQ}` },
        { name: "Wellfound", type: "all", icon: "⚡", category: "Startups", badge: "Direct Connect", description: `${cleanRole} roles at funded startups.`, url: `https://wellfound.com/jobs?q=${roleQ}` },
        { name: "RemoteOK", type: "job", icon: "🌍", category: "Remote Tech", badge: "100% Remote", description: "Verified remote developer roles.", url: `https://remoteok.com/remote-jobs?search=${roleQ}` },
        { name: "Remotive", type: "all", icon: "💻", category: "Remote Tech", badge: "Hand-Picked", description: "Vetted remote software roles.", url: `https://remotive.com/remote-jobs?search=${roleQ}` },
    ];
}

/**
 * Calculate match percentage and skill breakdown between candidate skills and a job posting.
 */
export function calculateJobMatch(
    candidateProfile: UserSkillProfile,
    job: Omit<MarketJob, "matchScore" | "matchedSkills" | "missingSkills">,
    queryOverride?: string
): { matchScore: number; matchedSkills: string[]; missingSkills: string[] } {
    const candidateSkills = new Set(candidateProfile.skills.map((s) => s.toLowerCase().trim()));
    const candidateKeywords = new Set(candidateProfile.allKeywords.map((k) => k.toLowerCase().trim()));
    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];

    (job.tags || []).forEach((tag) => {
        const lower = tag.toLowerCase().trim();
        const isMatch = candidateSkills.has(lower) || candidateKeywords.has(lower) || Array.from(candidateSkills).some((c) => c.includes(lower) || lower.includes(c));
        if (isMatch) matchedSkills.push(tag);
        else missingSkills.push(tag);
    });

    const targetText = `${job.title} ${job.description} ${(job.tags || []).join(" ")}`.toLowerCase();
    const queryWords = (queryOverride || candidateProfile.jobTitle || "")
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 1 && !["engineer", "developer", "intern", "internship", "related", "role"].includes(w));
    const queryMatches = queryWords.filter((w) => targetText.includes(w)).length;
    const queryBonus = queryWords.length > 0 ? Math.round((queryMatches / queryWords.length) * 35) : 10;

    const rawScore = Math.round(((matchedSkills.length / (job.tags?.length || 1)) * 55) + queryBonus + (matchedSkills.length > 0 ? 10 : 0));
    const matchScore = Math.min(Math.max(rawScore, matchedSkills.length > 0 || queryMatches > 0 ? 58 : 35), 98);

    return { matchScore, matchedSkills, missingSkills };
}

/**
 * Fetches and matches live opportunities from public APIs + role-tailored portals.
 */
export async function fetchMatchedOpportunities(
    profile: UserSkillProfile,
    typeFilter: "all" | "job" | "internship" = "all",
    queryOverride?: string
): Promise<{ jobs: MarketJob[]; portals: DirectSearchPortal[] }> {
    const activeRole = (queryOverride || profile.jobTitle || profile.skills[0] || "developer").trim();
    const portals = generateSearchPortals(profile, activeRole).filter((p) => (typeFilter === "all" ? true : p.type === "all" || p.type === typeFilter));
    let fetchedJobs: Omit<MarketJob, "matchScore" | "matchedSkills" | "missingSkills">[] = [];

    try {
        const query = encodeURIComponent(activeRole);
        const res = await fetch(`/api/jobs?query=${query}&type=${typeFilter}`, { signal: AbortSignal.timeout(3000) });
        if (res.ok) {
            const data = await res.json();
            if (data.jobs?.length) fetchedJobs = data.jobs;
        }
    } catch {}

    // Always include role-specific tailored opportunities so every role gets unique, relevant links
    const roleSpecific = buildRoleSpecificOpportunities(
        activeRole,
        profile,
        typeFilter === "all" ? "job" : typeFilter
    );
    const existingIds = new Set(fetchedJobs.map((j) => j.id));
    for (const item of roleSpecific) {
        if (!existingIds.has(item.id)) fetchedJobs.push(item);
    }

    const scoredJobs: MarketJob[] = fetchedJobs
        .map((job) => ({ ...job, ...calculateJobMatch(profile, job, activeRole) }))
        .sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

    return { jobs: scoredJobs, portals };
}

/**
 * Builds a concise augmented context string for the AI chatbot containing role-specific opportunities and portals.
 */
export function buildJobDiscoveryPromptContext(
    profile: UserSkillProfile,
    jobs: MarketJob[],
    portals: DirectSearchPortal[],
    queryOverride?: string
): string {
    const targetRole = queryOverride || profile.jobTitle;
    const jobsText = jobs.slice(0, 5).map((j, i) =>
        `${i + 1}. **${j.title}** (${j.company} • ${j.location} • ${j.matchScore}% match) -> [Apply via ${j.source}](${j.url})`
    ).join("\n");

    const portalsText = portals.slice(0, 4).map((p) => `- [${p.name}](${p.url})`).join("\n");

    return `Role requested: ${targetRole}
Candidate skills: ${profile.skills.slice(0, 8).join(", ")}

Matched Links:
${jobsText}

Search Portals:
${portalsText}

Instructions: Present these exact opportunities and clickable markdown links [Label](url) clearly. Never invent or alter any URLs. Keep the response concise.`;
}

/**
 * Instant client-side fallback formatter when Ollama & cloud AI are unavailable or timed out.
 */
export function formatFallbackJobResponse(
    profile: UserSkillProfile,
    jobs: MarketJob[],
    portals: DirectSearchPortal[],
    queryOverride?: string
): string {
    const targetRole = queryOverride || profile.jobTitle;
    const topJobs = jobs.slice(0, 5);
    const topPortals = portals.slice(0, 4);

    const jobLines = topJobs.map((j, i) => {
        const matched = j.matchedSkills?.length ? j.matchedSkills.join(", ") : profile.skills.slice(0, 4).join(", ");
        return `${i + 1}. **${j.title}** — ${j.company} (${j.location} • ${j.matchScore || 85}% match)\n   - Matching skills: ${matched}\n   - [Apply via ${j.source}](${j.url})`;
    }).join("\n\n");

    const portalLines = topPortals
        .map((p) => `- [${p.name}](${p.url}) — ${p.description}`)
        .join("\n");

    return `Here are tailored **${targetRole}** opportunities matched to your skills:\n\n${jobLines}\n\n**Direct Search Portals:**\n${portalLines}`;
}
