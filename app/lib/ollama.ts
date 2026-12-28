export interface OllamaModel {
    name: string;
    model: string;
    size: number;
    details?: {
        family?: string;
        format?: string;
        parameter_size?: string;
        quantization_level?: string;
    };
}

export interface OllamaChatMessage {
    role: "user" | "assistant" | "system";
    content: string;
}

export interface StreamChatOptions {
    endpoint?: string;
    model: string;
    messages: OllamaChatMessage[];
    systemPrompt?: string;
    temperature?: number;
    signal?: AbortSignal;
    onChunk: (chunk: string, fullText: string) => void;
    onDone: (fullText: string) => void;
    onError: (error: Error) => void;
}

export const DEFAULT_OLLAMA_ENDPOINT = "http://localhost:11434";
export const DEFAULT_OLLAMA_MODEL = "llama3.2";

export const SYSTEM_PROMPTS = {
    ats_optimizer: "You are an ATS resume expert. Review resumes, identify missing keywords/skills, and give concise, actionable feedback to maximize ATS match scores.",
    job_matcher: "You are an AI Career & Job Discovery Specialist. Based on the candidate's resume, skills, and experience, identify high-match job and internship roles. Provide direct markdown application links, explain why the candidate qualifies, and highlight matching skills vs missing keywords.",
    bullet_polisher: "You are a resume editor specializing in the Google XYZ formula: 'Accomplished [X] measured by [Y] by doing [Z]'. Provide punchy, quantifiable bullet variations.",
    interview_coach: "You are a mock interview coach. Ask one behavioral or technical question at a time and critique candidate answers using the STAR method.",
    career_advisor: "You are a senior career advisor. Provide clear, strategic advice on career moves, high-demand technical skills, and salary negotiations.",
    general_assistant: "You are a helpful AI career assistant. Provide clear, concise resume advice and professional writing support.",
};

export type SystemPromptKey = keyof typeof SYSTEM_PROMPTS;

export const QUICK_PROMPTS = [
    { icon: "💼", label: "Find Matching Jobs", prompt: "Analyze my resume skills and experience to find top matching full-time jobs with direct application links and match scores." },
    { icon: "🎓", label: "Find Internships", prompt: "Search for current internship and entry-level opportunities tailored to my skill stack with direct application links." },
    { icon: "🌐", label: "Job Search Links", prompt: "Generate customized 1-click apply links for LinkedIn, Indeed, Internshala, and RemoteOK filtered by my resume skills." },
    { icon: "🎯", label: "ATS Resume Audit", prompt: "Audit my resume against ATS parsing rules: identify missing keywords, formatting risks, and weak action verbs." },
    { icon: "✨", label: "Google XYZ Bullets", prompt: "Rewrite my work experience bullet points using the Google XYZ formula with quantifiable business metrics." },
    { icon: "💡", label: "Skills Gap Analysis", prompt: "Compare my resume skills against modern tech stack standards and list high-demand missing skills." },
    { icon: "🎤", label: "STAR Interview Prep", prompt: "Based on my background, ask me a tough behavioral question and evaluate my answer using the STAR method." },
    { icon: "📝", label: "Executive Summary", prompt: "Craft a 3-sentence high-impact ATS summary using the technical stack and achievements from my resume." },
];

export async function fetchOllamaModels(endpoint = DEFAULT_OLLAMA_ENDPOINT): Promise<OllamaModel[]> {
    const base = endpoint.trim().replace(/\/$/, "") || DEFAULT_OLLAMA_ENDPOINT;
    const url = typeof window !== "undefined" ? `/api/ollama?action=tags&endpoint=${encodeURIComponent(base)}` : `${base}/api/tags`;

    const res = await fetch(url).catch(() => fetch(`${base}/api/tags`));
    if (!res.ok) throw new Error(`Ollama responded with status ${res.status}`);
    const data = await res.json();
    return data.models || [];
}

export async function checkOllamaHealth(endpoint = DEFAULT_OLLAMA_ENDPOINT) {
    try {
        const models = await fetchOllamaModels(endpoint);
        return { online: true, models, error: undefined };
    } catch (err: any) {
        return { online: false, models: [], error: err?.message || "Ollama offline" };
    }
}

/**
 * Fetch embeddings for a text string using Ollama embeddings API.
 */
export async function fetchOllamaEmbedding(
    prompt: string,
    model = "nomic-embed-text",
    endpoint = DEFAULT_OLLAMA_ENDPOINT
): Promise<number[] | null> {
    const base = endpoint.trim().replace(/\/$/, "") || DEFAULT_OLLAMA_ENDPOINT;
    try {
        const payload = { model, prompt, input: prompt };
        const url = typeof window !== "undefined" ? "/api/ollama?action=embeddings" : `${base}/api/embeddings`;

        const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: base, payload, apiPath: "/api/embeddings" }),
        });

        if (!res.ok) return null;
        const data = await res.json();
        if (data.embedding && Array.isArray(data.embedding)) {
            return data.embedding;
        }
        if (data.embeddings && Array.isArray(data.embeddings) && Array.isArray(data.embeddings[0])) {
            return data.embeddings[0];
        }
        return null;
    } catch {
        return null;
    }
}

function detectAndTrimRepetitionLoop(text: string): string | null {
    // 1. Short token repetition loop like "-0-0-0-0-0-0-0-0" or "aaaaaaa..."
    const shortLoop = text.match(/(.{1,6}?)\1{7,}$/);
    if (shortLoop && shortLoop.index !== undefined) {
        let trimmed = text.slice(0, shortLoop.index);
        // If loop happened inside an unclosed markdown link, drop the broken link fragment
        const lastOpenBracket = trimmed.lastIndexOf("[");
        const lastCloseParen = trimmed.lastIndexOf(")");
        if (lastOpenBracket > lastCloseParen) {
            trimmed = trimmed.slice(0, lastOpenBracket).trimEnd();
        }
        return trimmed.trimEnd();
    }

    // 2. Longer phrase/line repetition loop (4+ consecutive repeats)
    const longLoop = text.match(/(.{15,80}?)\1{3,}$/);
    if (longLoop && longLoop.index !== undefined) {
        return text.slice(0, longLoop.index + longLoop[1].length).trimEnd();
    }

    return null;
}

export async function runOllamaPrompt({
    endpoint = DEFAULT_OLLAMA_ENDPOINT,
    model = DEFAULT_OLLAMA_MODEL,
    prompt,
    systemPrompt,
    temperature = 0.4,
}: {
    endpoint?: string;
    model?: string;
    prompt: string;
    systemPrompt?: string;
    temperature?: number;
}): Promise<string> {
    const base = endpoint.trim().replace(/\/$/, "") || DEFAULT_OLLAMA_ENDPOINT;
    const messages: OllamaChatMessage[] = systemPrompt
        ? [{ role: "system", content: systemPrompt }, { role: "user", content: prompt }]
        : [{ role: "user", content: prompt }];

    const payload = {
        model,
        messages,
        stream: false,
        options: { temperature, num_ctx: 3072, num_predict: 1200 },
    };

    const res = await fetch("/api/ollama?action=chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: base, payload }),
        signal: AbortSignal.timeout(45000),
    }).catch(() =>
        fetch(`${base}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(45000),
        })
    );

    if (!res.ok) throw new Error(`Ollama error ${res.status}`);
    const data = await res.json();
    return data?.message?.content || "";
}

export async function streamOllamaChat({
    endpoint = DEFAULT_OLLAMA_ENDPOINT,
    model,
    messages,
    systemPrompt,
    temperature = 0.7,
    signal,
    onChunk,
    onDone,
    onError,
}: StreamChatOptions): Promise<void> {
    const base = endpoint.trim().replace(/\/$/, "") || DEFAULT_OLLAMA_ENDPOINT;
    const allMessages = systemPrompt ? [{ role: "system" as const, content: systemPrompt }, ...messages] : messages;
    const payload = {
        model,
        messages: allMessages,
        stream: true,
        options: {
            temperature,
            repeat_penalty: 1.18,
            repeat_last_n: 128,
            top_p: 0.9,
            num_ctx: 2048,
            num_predict: 650,
        },
    };

    const internalCtrl = new AbortController();
    const onParentAbort = () => internalCtrl.abort();
    if (signal) {
        if (signal.aborted) return;
        signal.addEventListener("abort", onParentAbort, { once: true });
    }

    let firstChunkReceived = false;
    let lastActivityAt = Date.now();
    const connectTimer = setInterval(() => {
        const elapsed = Date.now() - lastActivityAt;
        if ((!firstChunkReceived && elapsed > 35000) || (firstChunkReceived && elapsed > 15000)) {
            internalCtrl.abort();
        }
    }, 1000);

    try {
        const res = await fetch("/api/ollama?action=chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: base, payload }),
            signal: internalCtrl.signal,
        }).catch((err) => {
            if (signal?.aborted) throw err;
            return fetch(`${base}/api/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                signal: internalCtrl.signal,
            });
        });

        if (!res.ok) throw new Error((await res.text()) || `Ollama error ${res.status}`);
        if (!res.body) throw new Error("No response body received");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let fullText = "";
        let buffer = "";

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
                if (!line.trim()) continue;
                try {
                    const json = JSON.parse(line);
                    const piece = json.message?.content || "";
                    if (piece) {
                        firstChunkReceived = true;
                        lastActivityAt = Date.now();
                        fullText += piece;
                        const trimmedLoop = detectAndTrimRepetitionLoop(fullText);
                        if (trimmedLoop !== null) {
                            clearInterval(connectTimer);
                            await reader.cancel().catch(() => {});
                            onDone(trimmedLoop);
                            return;
                        }
                        onChunk(piece, fullText);
                    }
                    if (json.done) {
                        clearInterval(connectTimer);
                        onDone(fullText);
                        return;
                    }
                } catch {
                    // skip non-json chunks
                }
            }
        }
        clearInterval(connectTimer);
        onDone(fullText);
    } catch (err: any) {
        clearInterval(connectTimer);
        if (signal?.aborted) return;
        if (err.name === "AbortError") {
            onError(new Error("AI response timed out waiting for Ollama."));
            return;
        }
        onError(err);
    } finally {
        clearInterval(connectTimer);
        signal?.removeEventListener("abort", onParentAbort);
    }
}
