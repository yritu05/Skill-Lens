import type { ResumeData } from "~/../types/builder";
import { BUILTIN_KNOWLEDGE_BASE } from "./knowledgeBase";
import {
    type DocumentChunk,
    type RagDocument,
    type RetrievedChunk,
    type SearchOptions,
    chunkText,
    generateEmbedding,
    searchVectorStore,
    tokenize,
} from "./vectorStore";

export interface RagContextResult {
    augmentedPrompt: string;
    systemPromptWithRag: string;
    retrievedSources: RetrievedChunk[];
    contextSnippet: string;
}

const STORAGE_KEYS = {
    customDocs: "skilllens_rag_custom_docs_v1",
    ragSettings: "skilllens_rag_settings_v1",
};

export class RagEngine {
    private documents: Map<string, RagDocument> = new Map();
    private chunks: DocumentChunk[] = [];
    private embeddingModel: string = "auto";
    private endpoint: string = "http://localhost:11434";
    private isReady: boolean = false;

    constructor(endpoint = "http://localhost:11434", embeddingModel = "auto") {
        this.endpoint = endpoint;
        this.embeddingModel = embeddingModel;
    }

    public setConfig(endpoint: string, embeddingModel: string) {
        this.endpoint = endpoint;
        this.embeddingModel = embeddingModel;
    }

    /**
     * Initialize built-in knowledge base and load any saved custom documents.
     */
    public async initialize(): Promise<void> {
        this.documents.clear();
        this.chunks = [];

        // 1. Ingest Built-in ATS & Career Knowledge Base
        for (const kb of BUILTIN_KNOWLEDGE_BASE) {
            await this.ingestKnowledgeDoc(kb.id, kb.title, kb.content, kb.category);
        }

        // 2. Load custom user documents from localStorage if present
        if (typeof window !== "undefined") {
            try {
                const savedCustom = localStorage.getItem(STORAGE_KEYS.customDocs);
                if (savedCustom) {
                    const parsed: RagDocument[] = JSON.parse(savedCustom);
                    for (const doc of parsed) {
                        await this.ingestCustomDocument(doc.id, doc.title, doc.content, doc.sourceType, doc.enabled);
                    }
                }
            } catch (err) {
                console.warn("Failed to load custom RAG docs", err);
            }
        }

        this.isReady = true;
    }

    /**
     * Ingest or update the active builder resume.
     */
    public async ingestActiveResume(resume: ResumeData | null): Promise<void> {
        const docId = "doc_active_builder_resume";
        this.removeDocumentChunks(docId);

        if (!resume) {
            this.documents.delete(docId);
            return;
        }

        const chunks: DocumentChunk[] = [];

        // Profile Section
        if (resume.profile && (resume.profile.fullName || resume.profile.summary)) {
            const profileContent = `Candidate Profile:
Full Name: ${resume.profile.fullName || "Not specified"}
Target Role / Job Title: ${resume.profile.jobTitle || "Not specified"}
Location: ${resume.profile.location || "Not specified"}
Email: ${resume.profile.email || ""} | Phone: ${resume.profile.phone || ""}
Links: LinkedIn (${resume.profile.linkedin || "N/A"}), GitHub (${resume.profile.github || "N/A"}), Portfolio (${resume.profile.website || "N/A"})
Professional Summary: ${resume.profile.summary || "No summary provided."}`;

            chunks.push({
                id: `${docId}_profile`,
                docId,
                sourceType: "builder_resume",
                sourceTitle: `Active Resume: Profile (${resume.profile.fullName || "Draft"})`,
                content: profileContent,
                metadata: { section: "Profile", jobTitle: resume.profile.jobTitle },
                tokens: tokenize(profileContent),
            });
        }

        // Experience Section
        if (resume.experiences && resume.experiences.length > 0) {
            for (let i = 0; i < resume.experiences.length; i++) {
                const exp = resume.experiences[i];
                const highlightsText = exp.highlights?.filter(Boolean).map((h) => `• ${h}`).join("\n") || "";
                const expContent = `Work Experience:
Position: ${exp.role || "Software Professional"} at ${exp.company || "Company"}
Location: ${exp.location || ""} | Timeline: ${exp.startDate || ""} - ${exp.current ? "Present" : exp.endDate || ""}
Overview: ${exp.description || ""}
Bullet Points & Accomplishments:
${highlightsText}`;

                chunks.push({
                    id: `${docId}_exp_${i}`,
                    docId,
                    sourceType: "builder_resume",
                    sourceTitle: `Active Resume: Experience at ${exp.company || `Role ${i + 1}`}`,
                    content: expContent,
                    metadata: { section: "Experience", companyName: exp.company, jobTitle: exp.role },
                    tokens: tokenize(expContent),
                });
            }
        }

        // Skills Section
        if (resume.skillCategories && resume.skillCategories.length > 0) {
            const skillsContent = `Technical Skills Matrix:
${resume.skillCategories.map((c) => `${c.category}: ${c.skills.filter(Boolean).join(", ")}`).join("\n")}`;

            chunks.push({
                id: `${docId}_skills`,
                docId,
                sourceType: "builder_resume",
                sourceTitle: `Active Resume: Technical Skills Matrix`,
                content: skillsContent,
                metadata: { section: "Skills" },
                tokens: tokenize(skillsContent),
            });
        }

        // Projects Section
        if (resume.projects && resume.projects.length > 0) {
            for (let i = 0; i < resume.projects.length; i++) {
                const proj = resume.projects[i];
                const projContent = `Project: ${proj.name || "Project"}
Technologies Used: ${proj.technologies || "Not specified"}
URL: ${proj.link || "N/A"}
Description: ${proj.description || ""}
Highlights: ${proj.highlights?.filter(Boolean).map((h) => `• ${h}`).join(" ") || ""}`;

                chunks.push({
                    id: `${docId}_proj_${i}`,
                    docId,
                    sourceType: "builder_resume",
                    sourceTitle: `Active Resume: Project (${proj.name || `Project ${i + 1}`})`,
                    content: projContent,
                    metadata: { section: "Projects" },
                    tokens: tokenize(projContent),
                });
            }
        }

        // Education & Certifications
        const eduCerts: string[] = [];
        if (resume.education?.length) {
            eduCerts.push(`Education:\n${resume.education.map((e) => `- ${e.degree} in ${e.field} from ${e.institution} (${e.startDate} - ${e.endDate}) ${e.gpa ? `GPA: ${e.gpa}` : ""}`).join("\n")}`);
        }
        if (resume.certifications?.length) {
            eduCerts.push(`Certifications:\n${resume.certifications.map((c) => `- ${c.name} (Issued by: ${c.issuer}, Date: ${c.date})`).join("\n")}`);
        }
        if (eduCerts.length > 0) {
            const eduContent = eduCerts.join("\n\n");
            chunks.push({
                id: `${docId}_edu_certs`,
                docId,
                sourceType: "builder_resume",
                sourceTitle: `Active Resume: Education & Certifications`,
                content: eduContent,
                metadata: { section: "Education & Certifications" },
                tokens: tokenize(eduContent),
            });
        }

        // Generate embeddings for each chunk
        for (const chunk of chunks) {
            const { embedding } = await generateEmbedding(chunk.content, {
                model: this.embeddingModel,
                endpoint: this.endpoint,
            });
            chunk.embedding = embedding;
        }

        this.chunks.push(...chunks);
        this.documents.set(docId, {
            id: docId,
            title: `Active Resume (${resume.profile?.fullName || resume.title || "Builder Draft"})`,
            sourceType: "builder_resume",
            content: chunks.map((c) => c.content).join("\n\n"),
            chunkCount: chunks.length,
            createdAt: Date.now(),
            enabled: true,
        });
    }

    /**
     * Ingest scanned / uploaded resumes with ATS feedback.
     */
    public async ingestUploadedResumes(resumes: any[]): Promise<void> {
        if (!resumes || !Array.isArray(resumes)) return;

        for (const r of resumes) {
            if (!r || !r.id) continue;
            const docId = `doc_uploaded_resume_${r.id}`;
            this.removeDocumentChunks(docId);

            const title = `Uploaded Resume (${r.jobTitle || r.companyName || `Scan #${r.id}`})`;
            let contentText = `Resume Scan ID: ${r.id}\nTarget Role: ${r.jobTitle || "General"}\nTarget Company: ${r.companyName || "General"}`;

            if (r.feedback) {
                const fb = r.feedback;
                contentText += `\nATS Overall Score: ${fb.overallScore || 0}/100`;
                if (fb.ATS?.tips?.length) {
                    contentText += `\nATS Specific Feedback:\n${fb.ATS.tips.map((t: any) => `- [${t.type?.toUpperCase()}]: ${t.tip}`).join("\n")}`;
                }
                if (fb.skills?.tips?.length) {
                    contentText += `\nSkills & Keyword Feedback:\n${fb.skills.tips.map((t: any) => `- [${t.type?.toUpperCase()}]: ${t.tip} - ${t.explanation || ""}`).join("\n")}`;
                }
                if (fb.content?.tips?.length) {
                    contentText += `\nContent & Impact Feedback:\n${fb.content.tips.map((t: any) => `- [${t.type?.toUpperCase()}]: ${t.tip} - ${t.explanation || ""}`).join("\n")}`;
                }
                if (fb.toneAndStyle?.tips?.length) {
                    contentText += `\nTone & Style Tips:\n${fb.toneAndStyle.tips.map((t: any) => `- [${t.type?.toUpperCase()}]: ${t.tip}`).join("\n")}`;
                }
            }

            const rawChunks = chunkText(contentText, { chunkSize: 450, chunkOverlap: 60 });
            const chunks: DocumentChunk[] = [];

            for (let i = 0; i < rawChunks.length; i++) {
                const cText = rawChunks[i];
                const { embedding } = await generateEmbedding(cText, {
                    model: this.embeddingModel,
                    endpoint: this.endpoint,
                });
                chunks.push({
                    id: `${docId}_chk_${i}`,
                    docId,
                    sourceType: "uploaded_resume",
                    sourceTitle: `${title} (Part ${i + 1})`,
                    content: cText,
                    embedding,
                    tokens: tokenize(cText),
                    metadata: { score: r.feedback?.overallScore, jobTitle: r.jobTitle, companyName: r.companyName },
                });
            }

            this.chunks.push(...chunks);
            this.documents.set(docId, {
                id: docId,
                title,
                sourceType: "uploaded_resume",
                content: contentText,
                chunkCount: chunks.length,
                createdAt: Date.now(),
                enabled: true,
                metadata: { score: r.feedback?.overallScore },
            });
        }
    }

    /**
     * Ingest a custom user document (e.g. Job Description, custom guide, notes).
     */
    public async ingestCustomDocument(
        id: string,
        title: string,
        content: string,
        sourceType: "builder_resume" | "uploaded_resume" | "ats_knowledge" | "job_description" | "custom_doc" = "job_description",
        enabled: boolean = true
    ): Promise<void> {
        const docId = id.startsWith("doc_") ? id : `doc_custom_${id}`;
        this.removeDocumentChunks(docId);

        const clean = content.trim();
        if (!clean) return;

        const rawChunks = chunkText(clean, { chunkSize: 400, chunkOverlap: 50 });
        const chunks: DocumentChunk[] = [];

        for (let i = 0; i < rawChunks.length; i++) {
            const cText = rawChunks[i];
            const { embedding } = await generateEmbedding(cText, {
                model: this.embeddingModel,
                endpoint: this.endpoint,
            });
            chunks.push({
                id: `${docId}_chk_${i}`,
                docId,
                sourceType,
                sourceTitle: `${title} [Chunk ${i + 1}/${rawChunks.length}]`,
                content: cText,
                embedding,
                tokens: tokenize(cText),
            });
        }

        this.chunks.push(...chunks);
        this.documents.set(docId, {
            id: docId,
            title,
            sourceType,
            content: clean,
            chunkCount: chunks.length,
            createdAt: Date.now(),
            enabled,
        });

        this.persistCustomDocs();
    }

    /**
     * Delete a custom document from the index.
     */
    public deleteCustomDocument(docId: string): void {
        this.removeDocumentChunks(docId);
        this.documents.delete(docId);
        this.persistCustomDocs();
    }

    /**
     * Toggle whether a document is actively searched during RAG.
     */
    public toggleDocument(docId: string, enabled: boolean): void {
        const doc = this.documents.get(docId);
        if (doc) {
            doc.enabled = enabled;
            this.persistCustomDocs();
        }
    }

    /**
     * Ingest built-in knowledge document.
     */
    private async ingestKnowledgeDoc(id: string, title: string, content: string, category: string): Promise<void> {
        const docId = `doc_kb_${id}`;
        const rawChunks = chunkText(content, { chunkSize: 450, chunkOverlap: 50 });
        const chunks: DocumentChunk[] = [];

        for (let i = 0; i < rawChunks.length; i++) {
            const cText = rawChunks[i];
            const { embedding } = await generateEmbedding(cText, {
                model: this.embeddingModel,
                endpoint: this.endpoint,
            });
            chunks.push({
                id: `${docId}_chk_${i}`,
                docId,
                sourceType: "ats_knowledge",
                sourceTitle: `ATS Knowledge: ${title}`,
                content: cText,
                embedding,
                tokens: tokenize(cText),
                metadata: { category },
            });
        }

        this.chunks.push(...chunks);
        this.documents.set(docId, {
            id: docId,
            title: `ATS Knowledge: ${title}`,
            sourceType: "ats_knowledge",
            content,
            chunkCount: chunks.length,
            createdAt: Date.now(),
            enabled: true,
        });
    }

    private removeDocumentChunks(docId: string): void {
        this.chunks = this.chunks.filter((c) => c.docId !== docId);
    }

    private persistCustomDocs(): void {
        if (typeof window === "undefined") return;
        try {
            const customList: RagDocument[] = [];
            for (const doc of this.documents.values()) {
                if (doc.sourceType === "job_description" || doc.sourceType === "custom_doc") {
                    customList.push(doc);
                }
            }
            localStorage.setItem(STORAGE_KEYS.customDocs, JSON.stringify(customList));
        } catch (err) {
            console.warn("Failed to persist custom RAG docs", err);
        }
    }

    /**
     * Search and retrieve top-K grounding chunks for a user query.
     */
    public async retrieve(query: string, options: SearchOptions = {}): Promise<RetrievedChunk[]> {
        if (!query.trim() || this.chunks.length === 0) return [];

        // Filter chunks to only those belonging to enabled documents
        const enabledDocIds = new Set(
            Array.from(this.documents.values())
                .filter((d) => d.enabled)
                .map((d) => d.id)
        );

        const activeChunks = this.chunks.filter((c) => enabledDocIds.has(c.docId));
        if (activeChunks.length === 0) return [];

        // Generate query embedding
        const { embedding: queryEmbedding } = await generateEmbedding(query, {
            model: this.embeddingModel,
            endpoint: this.endpoint,
        });

        return searchVectorStore(query, queryEmbedding, activeChunks, {
            topK: options.topK ?? 4,
            minSimilarity: options.minSimilarity ?? 0.22,
            sourceTypes: options.sourceTypes,
            filterDocIds: options.filterDocIds,
            alpha: options.alpha ?? 0.75,
        });
    }

    /**
     * Build RAG context and synthesized system prompt.
     */
    public buildAugmentedContext(
        query: string,
        retrieved: RetrievedChunk[],
        baseSystemPrompt: string
    ): RagContextResult {
        if (retrieved.length === 0) {
            return {
                augmentedPrompt: query,
                systemPromptWithRag: baseSystemPrompt,
                retrievedSources: [],
                contextSnippet: "",
            };
        }

        const contextBlocks = retrieved.map((r) => {
            return `--- ${r.chunk.sourceTitle} ---\n${r.chunk.content}`;
        });

        const contextSnippet = contextBlocks.join("\n\n");

        const ragInstructions = `
Candidate & Career Reference Context:
Use the following relevant details from the user's resume and ATS best practices to give accurate, personalized advice. Do not mention internal retrieval mechanics or chunk labels; respond naturally as an expert career coach. If asked to rewrite bullets, apply the Google XYZ formula ("Accomplished [X] measured by [Y] by doing [Z]").

${contextSnippet}
`;

        const systemPromptWithRag = `${baseSystemPrompt}\n\n${ragInstructions}`;

        return {
            augmentedPrompt: query,
            systemPromptWithRag,
            retrievedSources: retrieved,
            contextSnippet,
        };
    }

    public getDocuments(): RagDocument[] {
        return Array.from(this.documents.values());
    }

    public getChunks(): DocumentChunk[] {
        return this.chunks;
    }

    public getTotalChunks(): number {
        return this.chunks.length;
    }
}

// Global Singleton for the RAG Engine
export const ragEngine = new RagEngine();
