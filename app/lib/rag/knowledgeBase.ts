export interface KnowledgeDoc {
    id: string;
    title: string;
    category: "ats_optimization" | "bullet_formulas" | "interview_star" | "tech_skills" | "resume_sections" | "action_verbs" | "recruiter_insights";
    description: string;
    content: string;
}

export const BUILTIN_KNOWLEDGE_BASE: KnowledgeDoc[] = [
    {
        id: "kb-ats-parsing-rules",
        title: "ATS Parsing Mechanics & Formatting Pitfalls",
        category: "ats_optimization",
        description: "How Applicant Tracking Systems parse resumes and formatting traps to avoid.",
        content: `### Applicant Tracking System (ATS) Parsing Architecture & Best Practices
1. **Parser Operation**: Modern ATS systems (Workday, Taleo, Greenhouse, Lever, iCIMS, Ashby) convert PDFs or DOCX files into raw text strings and apply Named Entity Recognition (NER) models to extract Contact Info, Work History, Education, and Skills.
2. **Formatting Pitfalls that Cause Parse Failures**:
   - Multi-column tables or complex text boxes: Parsers read horizontally across columns, interleaving text from separate columns into garbled sentences.
   - Headers & Footers: Many parsers strip header and footer content entirely. Contact info placed in headers is lost.
   - Fancy icons, graphics, charts, and skill rating bars (e.g. 4/5 stars): Parsers cannot interpret visual graphics and may skip them or crash.
   - Non-standard fonts: Use standard, clean fonts such as Inter, Roboto, Arial, Calibri, Helvetica, or Georgia.
3. **Keyword Matching Mechanics**:
   - Exact and fuzzy match: Parsers match exact keywords from the Job Description (e.g. "PostgreSQL", "CI/CD", "Kubernetes") as well as common abbreviations (e.g. "GCP" alongside "Google Cloud Platform").
   - Frequency & Placement: Keywords mentioned in context under Work Experience bullet points score higher in recruiter relevance algorithms than keyword stuffing in a footer or isolated list.
4. **Section Header Standards**:
   - Use industry-recognized headers: "Professional Experience" or "Work Experience", "Education", "Skills" or "Technical Skills", "Projects", "Certifications".
   - Avoid creative titles like "My Journey", "Where I've Been", or "What I Do" because parsers fail to categorize them.`,
    },
    {
        id: "kb-google-xyz-formula",
        title: "Google XYZ Bullet Point Formula & Impact Metrics",
        category: "bullet_formulas",
        description: "Formulating quantifiable bullet points using Google's XYZ structure.",
        content: `### Google XYZ Formula for High-Impact Bullet Points
The standard Google recruiter formula for resume accomplishments is:
**"Accomplished [X] as measured by [Y], by doing [Z]"**

#### Core Anatomy:
- **[X] The Accomplishment**: The outcome, achievement, or problem solved.
- **[Y] The Measurement**: Quantifiable metrics, percentages, dollar amounts, latency reduction, user count, or time saved.
- **[Z] The Action / Methodology**: The specific tools, technologies, architecture, or strategy utilized.

#### Transformation Examples:
- **Weak**: "Worked on improving website performance and fixed bugs."
- **Strong (XYZ)**: "Reduced page load time by 42% (saving 1.8s per visit) by implementing React 19 server-side rendering, code-splitting, and Edge CDN caching."

- **Weak**: "Created an automated CI/CD pipeline for deploying backend services."
- **Strong (XYZ)**: "Accelerated production release velocity by 65% while slashing deployment rollbacks by 80% through designing a zero-downtime GitHub Actions CI/CD pipeline with automated Canary deployments on Kubernetes."

- **Weak**: "Managed database and improved query speeds."
- **Strong (XYZ)**: "Optimized PostgreSQL query throughput by 300% under peak loads of 15k RPS by re-architecting table indexing, introducing Redis caching layers, and eliminating N+1 query bottlenecks."

#### Essential Metrics to Highlight:
- **Efficiency / Latency**: % speedup, ms reduced, build time decrease.
- **Scale / Volume**: QPS/RPS handled, daily active users (DAU), dataset size (TB/PB).
- **Financial / Business Impact**: Revenue generated, cloud cost reduction ($ / %), conversion rate uplift (%).
- **Reliability / Quality**: Test coverage %, uptime SLA (e.g. 99.99%), error rate reduction.`,
    },
    {
        id: "kb-star-interview-framework",
        title: "STAR Method for Behavioral & Technical Interviews",
        category: "interview_star",
        description: "Structuring structured answers for behavioral questions and technical deep dives.",
        content: `### STAR Method Behavioral Interview Framework
Top tech companies (FAANG, Tier-1 Startups) grade behavioral interview answers using the STAR method:

1. **Situation (15-20% of answer)**:
   - Provide the specific background, company context, constraints, and stakes.
   - *Example*: "At FinTech Corp, during our peak Black Friday traffic surge, our payment gateway service experienced critical timeouts causing an 18% transaction failure rate."

2. **Task (10-15% of answer)**:
   - Define your individual responsibility and the specific objective.
   - *Example*: "As the lead backend engineer on call, my objective was to restore 100% gateway availability within 30 minutes without losing pending payment states."

3. **Action (50-60% of answer)**:
   - Detail the exact tactical decisions, problem-solving steps, and leadership you took. Use "I" rather than "we".
   - *Example*: "I isolated the root cause to database connection pool exhaustion caused by blocking third-party API calls. I immediately scaled the connection pool, deployed a circuit breaker pattern with exponential backoff using resilience4j, and rerouted degraded traffic to our secondary stripe fallback webhook."

4. **Result (15-20% of answer)**:
   - Provide quantifiable outcomes, long-term architectural improvements, and lessons learned.
   - *Example*: "We brought transaction success rate back to 99.98% within 22 minutes. Subsequently, I led a post-mortem and re-architected the asynchronous retry queue, eliminating single-point-of-failure outages for the subsequent 18 months."

#### Common STAR Question Archetypes:
- **Conflict Resolution**: "Tell me about a time you disagreed with a teammate or product manager on a technical architecture decision."
- **Failure / Adversity**: "Describe a project that failed or missed a deadline, and what you did."
- **Ambiguity & Ownership**: "Tell me about a time you were assigned an ambiguous problem with minimal specifications."`,
    },
    {
        id: "kb-action-verbs-library",
        title: "Power Action Verbs for Resume Bullets",
        category: "action_verbs",
        description: "Categorized action verbs that replace passive voice and weak verbs.",
        content: `### High-Impact Resume Action Verbs by Functional Area

#### Leadership & Ownership:
- Spearheaded, Orchestrated, Chaired, Championed, Directed, Mobilized, Pioneered, Steered, Accelerated, Empowered.

#### Engineering, Architecture & Development:
- Architected, Engineered, Implemented, Deployed, Refactored, Overhauled, Formulated, Automated, Integrated, Configured.

#### Optimization, Performance & Scale:
- Streamlined, Optimized, Accelerated, Condensed, Amplified, Consolidated, Minimized, Maximize, Enhanced, Boosted.

#### Data, Analytics & Problem Solving:
- Diagnosed, Benchmarked, Modeled, Audited, Extrapolated, Quantified, Synthesized, Decoded, Investigated, Rectified.

#### Collaboration & Cross-Functional Impact:
- Partnered, Liaised, Negotiated, Facilitated, Mentored, Co-authored, Unified, Standardized, Evangelized.

**Anti-Pattern Alert**: Avoid overused, weak verbs such as: "Assisted", "Helped with", "Responsible for", "Worked on", "Handled", "Tried to", "Participated in".`,
    },
    {
        id: "kb-tech-stack-skills-taxonomy",
        title: "Modern Tech Stack Keywords & Skill Clusters",
        category: "tech_skills",
        description: "Industry standard skill groupings and high-signal keywords for ATS parsers.",
        content: `### Modern Software Engineering & Tech Skill Clusters for ATS

#### 1. Frontend & Client-Side:
- **Core**: TypeScript, JavaScript (ES2024+), HTML5, CSS3, WebAssembly (Wasm).
- **Frameworks & Libs**: React 19, Next.js (App Router), Vue.js, Angular, Svelte, Tailwind CSS, Redux Toolkit, Zustand, React Query (TanStack), Vite, Webpack.
- **Testing & Performance**: Jest, Vitest, Playwright, Cypress, Web Vitals (LCP, FID, CLS), Lighthouse optimization, Accessibility (WCAG 2.1).

#### 2. Backend, APIs & Distributed Systems:
- **Languages**: Node.js, TypeScript, Python (FastAPI, Django), Go (Golang), Java (Spring Boot), Rust, C# (.NET Core).
- **APIs & Protocols**: RESTful APIs, GraphQL, gRPC, WebSockets, Webhooks, OpenAPI/Swagger.
- **Messaging & Event Streaming**: Apache Kafka, RabbitMQ, Redis Pub/Sub, AWS SQS/SNS, Event-Driven Architecture.

#### 3. Databases & Data Engineering:
- **Relational**: PostgreSQL, MySQL, Amazon Aurora, SQLite (Indexing, Partitioning, Query Optimization, ACID).
- **NoSQL & Vector**: MongoDB, Redis, Cassandra, DynamoDB, Pinecone, Qdrant, Milvus, ChromaDB.
- **Data Pipelines**: Apache Spark, dbt, Apache Airflow, Snowflake, BigQuery.

#### 4. Cloud, DevOps & Infrastructure:
- **Cloud Providers**: Amazon Web Services (AWS - Lambda, ECS, EKS, S3, RDS, CloudFront), Google Cloud Platform (GCP), Microsoft Azure.
- **Containerization & Orchestration**: Docker, Docker Compose, Kubernetes (K8s), Helm, Podman.
- **CI/CD & IaC**: GitHub Actions, GitLab CI, Terraform, Ansible, AWS CDK, ArgoCD, Prometheus, Grafana, Datadog.

#### 5. AI, Machine Learning & RAG:
- **LLM & RAG**: Retrieval-Augmented Generation (RAG), LangChain, LlamaIndex, Ollama, Vector Embeddings, Semantic Search, Cosine Similarity, BM25, Fine-tuning, Prompt Engineering.
- **ML Frameworks**: PyTorch, TensorFlow, Scikit-learn, Hugging Face, OpenCV, Pandas, NumPy.`,
    },
    {
        id: "kb-resume-section-guide",
        title: "Resume Section Structure & Content Guidelines",
        category: "resume_sections",
        description: "Anatomy of a winning 1-page technical and professional resume.",
        content: `### High-Converting Technical Resume Blueprint

1. **Header & Contact Information**:
   - Full Name (Bold, 18-22pt).
   - Target Job Title (e.g. Senior Full Stack Engineer).
   - Email (professional, e.g. name@domain.com), Phone Number, Location (City, State / Country + "Remote Eligible").
   - Clickable Links: LinkedIn Profile, GitHub Profile, Personal Portfolio / Live Projects.

2. **Professional Summary (Optional, 2-3 Sentences)**:
   - High-impact positioning statement combining years of experience, core technical stack, and standout business metric.
   - *Example*: "Full Stack Software Engineer with 5+ years of experience architecting high-scale distributed systems and Next.js/React applications handling 2M+ monthly active users. Specialized in cloud-native microservices, PostgreSQL performance tuning, and cutting latency by 40%."

3. **Core Technical Skills Matrix**:
   - Categorize by: Languages, Frameworks & Libraries, Cloud & DevOps, Databases & Storage, Tools & Methodologies.
   - Group logically so ATS parsers and hiring managers can verify qualification in under 6 seconds.

4. **Work Experience (Reverse Chronological)**:
   - Format: Role Title | Company Name | Location | Dates (Month Year – Month Year / Present).
   - 3-5 bullet points per position adhering to the Google XYZ formula.
   - Start each bullet with a powerful action verb.
   - Embed high-relevance technologies in italics or bold for readability.

5. **Key Projects (Crucial for Juniors, Career Changers, or Highlighting New Tech)**:
   - Name, Tech Stack, Live URL / GitHub URL.
   - 2-3 bullets detailing problem solved, architecture chosen, and performance/user metrics.

6. **Education & Certifications**:
   - Degree, Major, University Name, Graduation Year.
   - Relevant Certifications: AWS Certified Solutions Architect, CKA (Kubernetes), Google Cloud Professional, etc.`,
    },
    {
        id: "kb-recruiter-screening-insights",
        title: "Recruiter 6-Second Screen & Keyword Alignment Strategy",
        category: "recruiter_insights",
        description: "How recruiters evaluate resumes and how to tailor for specific job descriptions.",
        content: `### The Recruiter 6-Second Scan & Job Description Matching Strategy

1. **The 6-Second Eye-Tracking Pattern**:
   - Recruiters scan in an "F" or "E" pattern:
     1. Name and Current Title/Company.
     2. Previous Title/Company.
     3. Dates of employment (checking for timeline stability).
     4. Core technical skills list.
     5. Top bullet points of the most recent 2 roles.

2. **Tailoring to Job Descriptions (JD Match Strategy)**:
   - **Step 1: Extract Core Keywords**: Scan the JD for recurring nouns (technologies, tools, domain knowledge) and verbs (design, lead, optimize).
   - **Step 2: Mirror Terminology**: If the JD specifies "CI/CD automated pipelines", use that exact phrase rather than only "deployment scripts".
   - **Step 3: Reposition Experience**: Move the most relevant projects or accomplishments to the top of your experience bullets.
   - **Target 75-85% Keyword Match**: Don't aim for 100% keyword stuffing (looks artificial), but ensure all "Must Have" requirements are explicitly supported by past bullet points.

3. **Red Flags that Cause Immediate Rejections**:
   - Unexplained employment gaps without context.
   - Inconsistent date formats (mixing "05/2022" with "May 2022").
   - Spelling mistakes in core programming languages (e.g. "Typescript" vs "TypeScript", "Javascript" vs "JavaScript").
   - Resumes exceeding 2 pages for candidates with under 8 years of experience.
   - Vague bullets with zero metrics or business outcomes.`,
    },
];
