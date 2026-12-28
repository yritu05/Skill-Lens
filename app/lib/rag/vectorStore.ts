export interface DocumentChunk {
    id: string;
    docId: string;
    sourceType: "builder_resume" | "uploaded_resume" | "ats_knowledge" | "job_description" | "custom_doc";
    sourceTitle: string;
    content: string;
    embedding?: number[];
    tokens?: string[];
    metadata?: {
        section?: string;
        category?: string;
        jobTitle?: string;
        companyName?: string;
        score?: number;
        tags?: string[];
        timestamp?: number;
    };
}

export interface RagDocument {
    id: string;
    title: string;
    sourceType: "builder_resume" | "uploaded_resume" | "ats_knowledge" | "job_description" | "custom_doc";
    content: string;
    chunkCount: number;
    createdAt: number;
    enabled: boolean;
    metadata?: Record<string, any>;
}

export interface RetrievedChunk {
    chunk: DocumentChunk;
    similarity: number;
    vectorScore: number;
    keywordScore: number;
}

export interface SearchOptions {
    topK?: number;
    minSimilarity?: number;
    sourceTypes?: string[];
    filterDocIds?: string[];
    alpha?: number; // 0 = keyword only (BM25), 1 = vector only, 0.7 = hybrid (default)
}

/**
 * Split text into semantic chunks with overlap.
 */
export function chunkText(
    text: string,
    options: { chunkSize?: number; chunkOverlap?: number; minChunkSize?: number } = {}
): string[] {
    const { chunkSize = 400, chunkOverlap = 60, minChunkSize = 80 } = options;
    const clean = text.replace(/\r\n/g, "\n").trim();
    if (!clean) return [];

    // Split by paragraphs first
    const paragraphs = clean.split(/\n\s*\n/);
    const chunks: string[] = [];
    let currentChunk = "";

    for (const paragraph of paragraphs) {
        const p = paragraph.trim();
        if (!p) continue;

        if (p.length > chunkSize) {
            // Paragraph is too long, split by sentences or bullet points
            const sentences = p.split(/(?<=[.?!])\s+|\n(?=[-*•\d+.\s])/);
            for (const sentence of sentences) {
                const s = sentence.trim();
                if (!s) continue;

                if ((currentChunk + " " + s).trim().length <= chunkSize) {
                    currentChunk = (currentChunk ? currentChunk + " " : "") + s;
                } else {
                    if (currentChunk.trim().length >= minChunkSize) {
                        chunks.push(currentChunk.trim());
                    }
                    // Handle overlap
                    if (chunkOverlap > 0 && currentChunk.length > chunkOverlap) {
                        const words = currentChunk.split(" ");
                        const overlapWords = words.slice(-Math.max(2, Math.floor(chunkOverlap / 6))).join(" ");
                        currentChunk = overlapWords + " " + s;
                    } else {
                        currentChunk = s;
                    }
                }
            }
        } else {
            if ((currentChunk + "\n\n" + p).trim().length <= chunkSize) {
                currentChunk = (currentChunk ? currentChunk + "\n\n" : "") + p;
            } else {
                if (currentChunk.trim().length >= minChunkSize) {
                    chunks.push(currentChunk.trim());
                }
                currentChunk = p;
            }
        }
    }

    if (currentChunk.trim().length >= minChunkSize || (chunks.length === 0 && currentChunk.trim().length > 0)) {
        chunks.push(currentChunk.trim());
    }

    return chunks;
}

/**
 * Tokenize string into normalized lowercase terms.
 */
export function tokenize(text: string): string[] {
    return text
        .toLowerCase()
        .replace(/[^\w\s\-\+\#\.\/]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 1);
}

/**
 * In-browser fast dense TF-IDF & subword feature vectorizer.
 * Provides instant, zero-latency, offline semantic vector embeddings
 * with 256 dimensions when Ollama embeddings are offline or not configured.
 */
const VOCAB_SIZE = 256;

export function generateLocalDenseVector(text: string): number[] {
    const tokens = tokenize(text);
    const vec = new Float64Array(VOCAB_SIZE);
    if (tokens.length === 0) return Array.from(vec);

    // Compute token hash frequencies & bi-grams
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        const h1 = hashString(token) % VOCAB_SIZE;
        vec[Math.abs(h1)] += 1.0;

        // Add 3-gram character features
        for (let j = 0; j < token.length - 2; j++) {
            const trigram = token.slice(j, j + 3);
            const h3 = hashString(trigram) % VOCAB_SIZE;
            vec[Math.abs(h3)] += 0.35;
        }

        // Add word bi-grams
        if (i < tokens.length - 1) {
            const bigram = `${token}_${tokens[i + 1]}`;
            const h2 = hashString(bigram) % VOCAB_SIZE;
            vec[Math.abs(h2)] += 0.6;
        }
    }

    // Apply term frequency damping (sublinear tf: 1 + ln(tf))
    for (let i = 0; i < VOCAB_SIZE; i++) {
        if (vec[i] > 0) {
            vec[i] = 1 + Math.log(vec[i]);
        }
    }

    // L2 Normalize
    let norm = 0;
    for (let i = 0; i < VOCAB_SIZE; i++) {
        norm += vec[i] * vec[i];
    }
    norm = Math.sqrt(norm);
    if (norm > 0) {
        for (let i = 0; i < VOCAB_SIZE; i++) {
            vec[i] /= norm;
        }
    }

    return Array.from(vec);
}

function hashString(str: string): number {
    let hash = 5381;
    for (let i = 0; i < str.length; i++) {
        hash = (hash * 33) ^ str.charCodeAt(i);
    }
    return hash >>> 0;
}

/**
 * Compute Cosine Similarity between two numeric vectors.
 */
export function cosineSimilarity(a?: number[], b?: number[]): number {
    if (!a || !b || a.length !== b.length || a.length === 0) return 0;
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * BM25 / Lexical token overlap score calculation.
 */
export function computeBM25Score(queryTokens: string[], chunkTokens: string[]): number {
    if (queryTokens.length === 0 || chunkTokens.length === 0) return 0;
    const chunkTokenSet = new Set(chunkTokens);
    const chunkTokenCounts: Record<string, number> = {};
    for (const t of chunkTokens) {
        chunkTokenCounts[t] = (chunkTokenCounts[t] || 0) + 1;
    }

    const k1 = 1.2;
    const b = 0.75;
    const avgDocLength = 60;
    const docLen = chunkTokens.length;

    let score = 0;
    for (const q of queryTokens) {
        if (chunkTokenSet.has(q)) {
            const tf = chunkTokenCounts[q] || 0;
            const numerator = tf * (k1 + 1);
            const denominator = tf + k1 * (1 - b + b * (docLen / avgDocLength));
            score += numerator / denominator;
        }
    }

    // Normalize roughly to [0, 1]
    return Math.min(score / (queryTokens.length * 1.5), 1);
}

/**
 * Fetch dense embeddings from Ollama API with fallback to local hybrid vectorizer.
 */
export async function generateEmbedding(
    text: string,
    options: {
        model?: string;
        endpoint?: string;
        useLocalFallback?: boolean;
    } = {}
): Promise<{ embedding: number[]; isLocal: boolean }> {
    const { model, endpoint = "http://localhost:11434", useLocalFallback = true } = options;
    const clean = text.trim();
    if (!clean) return { embedding: generateLocalDenseVector(""), isLocal: true };

    if (model && model !== "auto" && model !== "hybrid_local") {
        try {
            const base = endpoint.trim().replace(/\/$/, "");
            const payload = { model, prompt: clean, input: clean };
            const url = typeof window !== "undefined" ? "/api/ollama?action=embeddings" : `${base}/api/embeddings`;

            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ endpoint: base, payload, apiPath: "/api/embeddings" }),
            });

            if (res.ok) {
                const data = await res.json();
                if (data.embedding && Array.isArray(data.embedding)) {
                    return { embedding: data.embedding, isLocal: false };
                }
                if (data.embeddings && Array.isArray(data.embeddings) && Array.isArray(data.embeddings[0])) {
                    return { embedding: data.embeddings[0], isLocal: false };
                }
            }
        } catch (err) {
            console.warn("Ollama embedding call failed, using local hybrid vectorizer fallback", err);
        }
    }

    if (useLocalFallback) {
        return { embedding: generateLocalDenseVector(clean), isLocal: true };
    }

    return { embedding: generateLocalDenseVector(clean), isLocal: true };
}

/**
 * Search relevant chunks across indexed document chunks using Hybrid Vector + BM25 ranking.
 */
export function searchVectorStore(
    query: string,
    queryEmbedding: number[],
    chunks: DocumentChunk[],
    options: SearchOptions = {}
): RetrievedChunk[] {
    const {
        topK = 4,
        minSimilarity = 0.2,
        sourceTypes,
        filterDocIds,
        alpha = 0.7, // 70% vector semantic similarity, 30% lexical keyword BM25
    } = options;

    if (!query.trim() || chunks.length === 0) return [];

    const queryTokens = tokenize(query);

    const scored: RetrievedChunk[] = [];

    for (const chunk of chunks) {
        // Filter by source type if specified
        if (sourceTypes && sourceTypes.length > 0 && !sourceTypes.includes(chunk.sourceType)) {
            continue;
        }

        // Filter by document ID if specified
        if (filterDocIds && filterDocIds.length > 0 && !filterDocIds.includes(chunk.docId)) {
            continue;
        }

        const vectorScore = chunk.embedding ? cosineSimilarity(queryEmbedding, chunk.embedding) : 0;
        const chunkTokens = chunk.tokens || tokenize(chunk.content);
        const keywordScore = computeBM25Score(queryTokens, chunkTokens);

        // Combined Hybrid Similarity Score
        const hybridScore = alpha * vectorScore + (1 - alpha) * keywordScore;

        if (hybridScore >= minSimilarity || (keywordScore > 0.4 && hybridScore >= 0.15)) {
            scored.push({
                chunk,
                similarity: hybridScore,
                vectorScore,
                keywordScore,
            });
        }
    }

    // Sort descending by similarity
    scored.sort((a, b) => b.similarity - a.similarity);

    return scored.slice(0, topK);
}
