import type { StandardTemplate, ResumeData, TemplateStyle, FontFamily } from "../types/builder";

export const BLANK_RESUME_DATA: ResumeData = {
    title: "My Resume",
    profile: { fullName: "", jobTitle: "", email: "", phone: "", location: "", website: "", linkedin: "", github: "", summary: "" },
    experiences: [{ id: "e1", company: "", role: "", location: "", startDate: "", endDate: "", current: false, description: "", highlights: [""] }],
    education: [{ id: "ed1", institution: "", degree: "", field: "", location: "", startDate: "", endDate: "", gpa: "", highlights: [] }],
    skillCategories: [{ id: "s1", category: "Core Skills", skills: [] }],
    projects: [{ id: "p1", name: "", technologies: "", link: "", description: "", highlights: [""] }],
    certifications: [],
    theme: { template: "modern", primaryColor: "#4f46e5", fontFamily: "inter", spacing: "normal" },
};

function tpl(
    meta: { id: string; name: string; role: string; cat: string; desc: string; badge: string; icon: string; pop?: boolean },
    p: { name: string; role: string; email: string; phone: string; loc: string; web?: string; in?: string; gh?: string; sum: string },
    exp: { co: string; role: string; loc: string; start: string; end: string; cur?: boolean; hl: string[] }[],
    edu: { school: string; deg: string; field: string; loc: string; start: string; end: string; gpa?: string }[],
    skills: { cat: string; items: string[] }[],
    proj: { name: string; tech: string; desc: string; hl?: string[] }[],
    certs: { name: string; by: string; yr: string }[],
    theme: { style: TemplateStyle; color: string; font?: FontFamily }
): StandardTemplate {
    return {
        id: meta.id,
        name: meta.name,
        role: meta.role,
        category: meta.cat,
        description: meta.desc,
        badge: meta.badge,
        icon: meta.icon,
        popular: meta.pop,
        data: {
            title: `${p.role} Resume`,
            profile: { fullName: p.name, jobTitle: p.role, email: p.email, phone: p.phone, location: p.loc, website: p.web || "", linkedin: p.in || "", github: p.gh || "", summary: p.sum },
            experiences: exp.map((e, i) => ({ id: `e-${i}`, company: e.co, role: e.role, location: e.loc, startDate: e.start, endDate: e.end, current: !!e.cur, description: "", highlights: e.hl })),
            education: edu.map((ed, i) => ({ id: `ed-${i}`, institution: ed.school, degree: ed.deg, field: ed.field, location: ed.loc, startDate: ed.start, endDate: ed.end, gpa: ed.gpa, highlights: [] })),
            skillCategories: skills.map((s, i) => ({ id: `s-${i}`, category: s.cat, skills: s.items })),
            projects: proj.map((pr, i) => ({ id: `pr-${i}`, name: pr.name, technologies: pr.tech, link: "", description: pr.desc, highlights: pr.hl || [] })),
            certifications: certs.map((c, i) => ({ id: `c-${i}`, name: c.name, issuer: c.by, date: c.yr })),
            theme: { template: theme.style, primaryColor: theme.color, fontFamily: theme.font || "inter", spacing: "normal" },
        },
    };
}

export const STANDARD_TEMPLATES: StandardTemplate[] = [
    tpl(
        { id: "frontend-fullstack", name: "Full-Stack & Frontend Engineer", role: "Senior Full-Stack Developer", cat: "Software Engineering", desc: "Modern React/TypeScript architectures and high-throughput web apps.", badge: "Most Popular", icon: "⚡", pop: true },
        { name: "Alex Chen", role: "Senior Full-Stack Engineer", email: "alex.chen@example.com", phone: "+1 (555) 349-2810", loc: "San Francisco, CA (Remote)", web: "https://alexchen.dev", in: "linkedin.com/in/alexchen-dev", gh: "github.com/alexchen", sum: "Senior Full-Stack Engineer with 6+ years building SaaS applications with React, TypeScript, Next.js, and Node.js. Reduced page loads by 45% for 2M+ monthly active users." },
        [
            { co: "TechFlow Systems", role: "Senior Frontend Engineer", loc: "San Francisco, CA", start: "2023", end: "Present", cur: true, hl: ["Migrated core analytics to Next.js 14 and TypeScript, cutting bundle size by 52% with Lighthouse 98/100.", "Engineered WebSocket visualization engine in D3.js rendering 100k+ data points at 60 FPS.", "Raised test coverage from 45% to 88% with Playwright and Vitest."] },
            { co: "Nexus Digital Labs", role: "Full-Stack Developer", loc: "Austin, TX", start: "2020", end: "2023", hl: ["Built REST/GraphQL APIs in Node.js & PostgreSQL handling 15M+ daily requests with 99.99% uptime.", "Created reusable Tailwind design system adopted across 8 internal products."] },
        ],
        [{ school: "University of Washington", deg: "B.S.", field: "Computer Science", loc: "Seattle, WA", start: "2016", end: "2020", gpa: "3.85 / 4.0" }],
        [{ cat: "Languages & Frameworks", items: ["TypeScript", "React", "Next.js", "Node.js", "GraphQL", "Tailwind CSS"] }, { cat: "Cloud & Databases", items: ["PostgreSQL", "Redis", "Docker", "AWS", "Git"] }],
        [{ name: "SkillLens AI Platform", tech: "React, TypeScript, Puter AI", desc: "AI career suite with instant ATS feedback and scoring.", hl: ["Client-side PDF extraction and ATS keyword matching."] }],
        [{ name: "AWS Certified Solutions Architect", by: "AWS", yr: "2023" }],
        { style: "modern", color: "#4f46e5" }
    ),
    tpl(
        { id: "backend-cloud", name: "Backend & Cloud Systems Architect", role: "Senior Backend Engineer", cat: "Cloud & Infrastructure", desc: "Distributed microservices, Kafka pipelines, and Kubernetes orchestration.", badge: "ATS Certified", icon: "☁️" },
        { name: "David Miller", role: "Senior Backend Engineer", email: "david.miller@example.com", phone: "+1 (555) 782-9014", loc: "Seattle, WA", web: "https://davidmiller.cloud", in: "linkedin.com/in/davidmiller-cloud", gh: "github.com/davidmiller-go", sum: "Backend engineer with 7+ years designing resilient distributed systems and event-driven architectures in Go and Python. Low-latency APIs and Kubernetes orchestration." },
        [
            { co: "CloudScale Tech", role: "Lead Backend Engineer", loc: "Seattle, WA", start: "2022", end: "Present", cur: true, hl: ["Deployed Go microservices on AWS EKS serving 35k RPS with p99 latency under 20ms.", "Built Kafka pipeline processing 250M events daily for fraud detection.", "Optimized PostgreSQL queries, cutting load by 60% and saving $40k/mo in RDS costs."] },
        ],
        [{ school: "UC Boulder", deg: "B.S.", field: "Computer Science", loc: "Boulder, CO", start: "2015", end: "2019", gpa: "3.90 / 4.0" }],
        [{ cat: "Languages & Protocols", items: ["Go", "Python", "gRPC", "Protobuf", "REST"] }, { cat: "Infrastructure", items: ["Kubernetes", "Docker", "Kafka", "PostgreSQL", "Redis", "AWS"] }],
        [{ name: "KubeFlow Autoscaler", tech: "Go, Kubernetes SDK", desc: "Kubernetes horizontal pod autoscaler based on real-time queue depth." }],
        [{ name: "Certified Kubernetes Administrator (CKA)", by: "CNCF", yr: "2023" }],
        { style: "ats-classic", color: "#1e293b", font: "serif" }
    ),
    tpl(
        { id: "ai-data-science", name: "AI / ML & Data Scientist", role: "Senior AI / ML Scientist", cat: "Artificial Intelligence & Data", desc: "Deep learning, LLM fine-tuning, RAG systems, and MLOps.", badge: "AI Ready", icon: "🧠", pop: true },
        { name: "Dr. Sophia Patel", role: "Senior AI / ML Engineer", email: "sophia.patel@example.com", phone: "+1 (555) 912-4567", loc: "New York, NY", web: "https://sophiapatel.ai", in: "linkedin.com/in/sophiapatel-ai", gh: "github.com/sophiapatel", sum: "AI/ML Engineer with 5+ years experience designing and productionizing Deep Learning models, RAG pipelines, and LLM applications using PyTorch, Transformers, and vector DBs." },
        [
            { co: "CognitiveAI Solutions", role: "Staff ML Engineer", loc: "New York, NY", start: "2023", end: "Present", cur: true, hl: ["Architected enterprise RAG system with Llama 3 and Qdrant, improving Q&A accuracy by 38%.", "Fine-tuned domain embedding models with LoRA, cutting hallucination rates by 62%.", "Implemented vLLM inference optimization, reducing GPU compute costs by 48%."] },
        ],
        [{ school: "Columbia University", deg: "M.S.", field: "Data Science & AI", loc: "New York, NY", start: "2018", end: "2020", gpa: "3.94 / 4.0" }],
        [{ cat: "ML & AI", items: ["PyTorch", "Transformers", "LangChain", "Hugging Face", "LoRA", "RAG"] }, { cat: "Data & Ops", items: ["Python", "SQL", "Pandas", "Qdrant", "MLflow", "Docker"] }],
        [{ name: "OpenDoc-RAG Engine", tech: "Python, PyTorch, FAISS", desc: "Open-source document Q&A engine with citation verification." }],
        [{ name: "Generative AI Specialization", by: "DeepLearning.AI", yr: "2023" }],
        { style: "tech", color: "#0284c7" }
    ),
    tpl(
        { id: "product-manager", name: "Product Manager & Tech Lead", role: "Principal Product Manager", cat: "Product & Strategy", desc: "B2B SaaS growth, user story mapping, OKR alignment, and roadmapping.", badge: "Executive", icon: "📊" },
        { name: "Elena Vance", role: "Lead Product Manager", email: "elena.vance@example.com", phone: "+1 (555) 431-8902", loc: "Chicago, IL", web: "https://elenavance.co", in: "linkedin.com/in/elenavance-pm", sum: "Strategic Product Leader with 8+ years scaling B2B SaaS platforms to $25M+ ARR. Skilled in roadmapping, agile sprints, user discovery, and engineering collaboration." },
        [
            { co: "Vanguard Tech Group", role: "Lead Product Manager", loc: "Chicago, IL", start: "2021", end: "Present", cur: true, hl: ["Spearheaded onboarding redesign, driving 34% increase in D-30 retention and $4.2M new ARR.", "Launched AI automation feature, reaching 45% MAU adoption in 90 days.", "Led 3 squads of 22 engineers, UX designers, and data analysts."] },
        ],
        [{ school: "Northwestern University (Kellogg)", deg: "MBA", field: "Strategy & Tech", loc: "Evanston, IL", start: "2016", end: "2018" }],
        [{ cat: "Product Strategy", items: ["Roadmapping", "User Story Mapping", "A/B Testing", "GTM Strategy", "RICE Prioritization"] }, { cat: "Analytics", items: ["SQL", "Amplitude", "Mixpanel", "Jira", "Figma"] }],
        [{ name: "PulsePM Playbook", tech: "Product Frameworks", desc: "Strategy handbook with 15k+ active downloads." }],
        [{ name: "Certified Scrum Product Owner (CSPO)", by: "Scrum Alliance", yr: "2020" }],
        { style: "executive", color: "#0f172a" }
    ),
    tpl(
        { id: "uiux-designer", name: "UI/UX & Product Designer", role: "Senior UI/UX Designer", cat: "Design & Creative", desc: "Design systems, accessible interactive prototypes, and UX research.", badge: "Design Focused", icon: "🎨" },
        { name: "Marcus Sterling", role: "Senior Product Designer", email: "marcus.sterling@example.com", phone: "+1 (555) 674-1298", loc: "Los Angeles, CA (Remote)", web: "https://marcussterling.design", in: "linkedin.com/in/marcussterling-design", gh: "github.com/marcussterling", sum: "User-centric Senior Product Designer with 6+ years creating multi-platform design systems, intuitive SaaS workflows, and mobile experiences." },
        [
            { co: "Aura Creative Studios", role: "Lead Product Designer", loc: "Los Angeles, CA", start: "2022", end: "Present", cur: true, hl: ["Designed Figma design system with 150+ accessible components, cutting dev handoff time by 40%.", "Conducted 50+ user testing sessions, raising checkout completion by 28%."] },
        ],
        [{ school: "RISD", deg: "BFA", field: "Graphic & Interaction Design", loc: "Providence, RI", start: "2015", end: "2019" }],
        [{ cat: "Design & Prototyping", items: ["Figma", "Design Systems", "Wireframing", "ProtoPie", "Design Tokens", "WCAG 2.1"] }, { cat: "Research & Code", items: ["Usability Testing", "User Journeys", "HTML/CSS", "Tailwind"] }],
        [{ name: "FinPulse Banking App", tech: "Figma, Interactive Prototype", desc: "Mobile banking concept focusing on automated savings." }],
        [{ name: "NN/g UX Master Certified", by: "Nielsen Norman Group", yr: "2022" }],
        { style: "minimal", color: "#059669" }
    ),
    tpl(
        { id: "cs-graduate-fresher", name: "CS Graduate / Entry-Level", role: "Junior Software Engineer", cat: "Entry-Level & Graduates", desc: "Coursework, hackathons, and foundational full-stack projects.", badge: "New Grad", icon: "🎓", pop: true },
        { name: "Jordan Lee", role: "Junior Software Engineer", email: "jordan.lee@example.com", phone: "+1 (555) 234-8901", loc: "San Jose, CA", web: "https://jordanlee.dev", in: "linkedin.com/in/jordanlee-dev", gh: "github.com/jordanlee", sum: "Computer Science graduate with strong foundations in data structures, algorithms, TypeScript, and full-stack development. Proven project delivery and hackathon winner." },
        [
            { co: "InnovateX Labs", role: "Software Engineering Intern", loc: "Sunnyvale, CA", start: "Jun 2024", end: "Aug 2024", hl: ["Developed 8 responsive components in React/TypeScript used by 10k+ daily users.", "Created automated API tests with Jest, achieving 90% test coverage."] },
        ],
        [{ school: "San Jose State University", deg: "B.S.", field: "Computer Science", loc: "San Jose, CA", start: "2021", end: "2025", gpa: "3.82 / 4.0" }],
        [{ cat: "Languages", items: ["JavaScript", "TypeScript", "Python", "Java", "C++", "SQL"] }, { cat: "Tools & Frameworks", items: ["React", "Node.js", "Express", "Tailwind CSS", "Git", "Docker"] }],
        [{ name: "CampusConnect Marketplace", tech: "React, Node.js, MongoDB", desc: "Full-stack student textbook exchange marketplace." }],
        [{ name: "Meta Front-End Developer Certificate", by: "Meta", yr: "2024" }],
        { style: "modern", color: "#2563eb" }
    ),
];
