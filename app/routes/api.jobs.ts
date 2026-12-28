import type { LoaderFunctionArgs } from "react-router";

const GENERIC_QUERY_WORDS = new Set([
    "engineer",
    "developer",
    "intern",
    "internship",
    "internships",
    "job",
    "jobs",
    "role",
    "roles",
    "entry",
    "level",
    "junior",
    "senior",
    "software",
]);

export async function loader({ request }: LoaderFunctionArgs) {
    const url = new URL(request.url);
    const query = (url.searchParams.get("query") || "developer").trim();
    const type = url.searchParams.get("type") || "all"; // 'all' | 'job' | 'internship'

    const keywords = query
        .toLowerCase()
        .split(/[\s,/]+/)
        .filter((w) => w.length > 1 && !GENERIC_QUERY_WORDS.has(w));

    try {
        // 1. Remotive API
        const remotivePromise = fetch(
            `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=15`,
            { signal: AbortSignal.timeout(2500) }
        )
            .then(async (res) => {
                if (!res.ok) return [];
                const data = await res.json();
                return (data.jobs || []).map((j: any) => ({
                    id: `remotive-${j.id}`,
                    title: j.title,
                    company: j.company_name || "Tech Company",
                    companyLogo: j.company_logo || "",
                    location: j.candidate_required_location || "Remote",
                    isRemote: true,
                    jobType:
                        j.job_type?.toLowerCase().includes("intern") ||
                        j.title?.toLowerCase().includes("intern")
                            ? "internship"
                            : "job",
                    description: stripHtml(j.description || "").slice(0, 220) + "...",
                    url: j.url,
                    salary: j.salary || "Competitive Market Salary",
                    tags: j.tags?.length ? j.tags : extractSkillsFromTitle(j.title),
                    source: "Remotive",
                    postedAt: j.publication_date
                        ? new Date(j.publication_date).toLocaleDateString()
                        : "Recent",
                }));
            })
            .catch(() => []);

        // 2. The Muse API (strong internship & entry-level coverage)
        const museLevel = type === "internship" ? "Internship" : "Entry%20Level";
        const musePromise = fetch(
            `https://www.themuse.com/api/public/jobs?level=${museLevel}&page=0`,
            { signal: AbortSignal.timeout(2500) }
        )
            .then(async (res) => {
                if (!res.ok) return [];
                const data = await res.json();
                return (data.results || []).slice(0, 20).map((j: any) => {
                    const isIntern =
                        type === "internship" ||
                        j.name?.toLowerCase().includes("intern") ||
                        j.levels?.some((l: any) => l.name?.toLowerCase().includes("intern"));
                    return {
                        id: `muse-${j.id}`,
                        title: j.name || "Tech Role",
                        company: j.company?.name || "Partner Company",
                        companyLogo: "",
                        location: j.locations?.[0]?.name || "Remote / Flexible",
                        isRemote: Boolean(
                            j.locations?.some((l: any) => l.name?.toLowerCase().includes("remote"))
                        ),
                        jobType: isIntern ? "internship" : "job",
                        description: stripHtml(j.contents || "").slice(0, 220) + "...",
                        url: j.refs?.landing_page || "https://www.themuse.com/jobs",
                        salary: "Competitive",
                        tags: extractSkillsFromTitle(`${j.name || ""} ${j.categories?.map((c: any) => c.name).join(" ") || ""}`),
                        source: "The Muse",
                        postedAt: j.publication_date
                            ? new Date(j.publication_date).toLocaleDateString()
                            : "Recent",
                    };
                });
            })
            .catch(() => []);

        // 3. Arbeitnow API
        const arbeitnowPromise = fetch(
            `https://www.arbeitnow.com/api/job-board-api?search=${encodeURIComponent(query)}`,
            { signal: AbortSignal.timeout(2500) }
        )
            .then(async (res) => {
                if (!res.ok) return [];
                const data = await res.json();
                return (data.data || []).slice(0, 12).map((j: any) => ({
                    id: `arbeitnow-${j.slug || Math.random()}`,
                    title: j.title,
                    company: j.company_name || "Tech Partner",
                    companyLogo: "",
                    location: j.location || (j.remote ? "Remote" : "Worldwide"),
                    isRemote: Boolean(j.remote),
                    jobType:
                        j.job_types?.some((t: string) => t.toLowerCase().includes("intern")) ||
                        j.title?.toLowerCase().includes("intern")
                            ? "internship"
                            : "job",
                    description: stripHtml(j.description || "").slice(0, 220) + "...",
                    url: j.url,
                    salary: "Competitive",
                    tags: j.tags?.length ? j.tags : extractSkillsFromTitle(j.title),
                    source: "Arbeitnow",
                    postedAt: "Recently Active",
                }));
            })
            .catch(() => []);

        const [remotiveJobs, museJobs, arbeitnowJobs] = await Promise.all([
            remotivePromise,
            musePromise,
            arbeitnowPromise,
        ]);

        let combined = [...museJobs, ...remotiveJobs, ...arbeitnowJobs];

        if (type !== "all") {
            combined = combined.filter((j) => j.jobType === type);
        }

        // Filter by role keywords when specific keywords were requested
        if (keywords.length > 0) {
            const keywordMatched = combined.filter((j) => {
                const haystack = `${j.title} ${j.description} ${(j.tags || []).join(" ")}`.toLowerCase();
                return keywords.some((kw) => haystack.includes(kw));
            });
            if (keywordMatched.length > 0) {
                combined = keywordMatched;
            } else {
                combined = [];
            }
        }

        return Response.json({
            status: "success",
            count: combined.length,
            jobs: combined,
        });
    } catch (err: any) {
        return Response.json({
            status: "error",
            error: err?.message || "Failed to fetch market jobs",
            jobs: [],
        });
    }
}

function stripHtml(html: string): string {
    return html.replace(/<[^>]*>?/gm, "").replace(/\s+/g, " ").trim();
}

function extractSkillsFromTitle(title: string): string[] {
    const known = [
        "React", "TypeScript", "JavaScript", "Python", "Node.js", "Java", "Go", "AWS",
        "Next.js", "GraphQL", "PostgreSQL", "Docker", "Kubernetes", "Vue", "Angular",
        "Tailwind CSS", "FastAPI", "Django", "SQL", "DevOps", "AI", "Machine Learning",
        "PyTorch", "TensorFlow", "Data Science", "Data Analyst", "Power BI", "LLM", "RAG",
    ];
    const found: string[] = [];
    for (const k of known) {
        const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`\\b${escaped}\\b`, "i").test(title)) {
            found.push(k);
        }
    }
    return found.length > 0 ? found : ["Software Engineering", "Tech"];
}
