import { create } from "zustand";
import {
    type OllamaModel,
    type SystemPromptKey,
    DEFAULT_OLLAMA_ENDPOINT,
    DEFAULT_OLLAMA_MODEL,
    SYSTEM_PROMPTS,
    checkOllamaHealth,
    streamOllamaChat,
} from "./ollama";
import type { ResumeData } from "~/../types/builder";
import { ragEngine } from "./rag/ragEngine";
import type { RagDocument, RetrievedChunk } from "./rag/vectorStore";
import {
    type MarketJob,
    type DirectSearchPortal,
    type UserSkillProfile,
    extractProfileFromResume,
    extractRoleQueryFromMessage,
    generateSearchPortals,
    fetchMatchedOpportunities,
    buildJobDiscoveryPromptContext,
    formatFallbackJobResponse,
} from "./jobs/jobMatcher";

export interface ChatMessage {
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    timestamp: number;
    model?: string;
    thinking?: string;
    isStreaming?: boolean;
    error?: boolean;
    retrievedSources?: RetrievedChunk[];
    ragUsed?: boolean;
}

export interface ChatSession {
    id: string;
    title: string;
    messages: ChatMessage[];
    createdAt: number;
    updatedAt: number;
}

interface OllamaState {
    endpoint: string;
    selectedModel: string;
    availableModels: OllamaModel[];
    isConnected: boolean | null;
    isCheckingConnection: boolean;
    systemPreset: SystemPromptKey;
    customSystemPrompt: string;
    temperature: number;
    messages: ChatMessage[];
    chatHistory: ChatSession[];
    activeSessionId: string | null;
    isGenerating: boolean;
    isOpen: boolean;
    isExpanded: boolean;
    isSettingsOpen: boolean;
    isRagModalOpen: boolean;
    isJobModalOpen: boolean;
    resumeContext: ResumeData | null;
    includeResumeContext: boolean;
    ragEnabled: boolean;
    ragEmbeddingModel: string;
    ragTopK: number;
    ragMinSimilarity: number;
    ragSourceFilter: string;
    ragDocuments: RagDocument[];
    ragChunksCount: number;
    isIndexing: boolean;
    marketJobs: MarketJob[];
    searchPortals: DirectSearchPortal[];
    isLoadingJobs: boolean;
    jobFilterType: "all" | "job" | "internship";
    userSkillProfile: UserSkillProfile | null;

    init: () => Promise<void>;
    checkConnection: (ep?: string) => Promise<boolean>;
    sendMessage: (content: string) => Promise<void>;
    stopGenerating: () => void;
    clearMessages: () => void;
    startNewChat: () => void;
    loadChatSession: (sessionId: string) => void;
    deleteChatSession: (sessionId: string) => void;
    clearChatHistory: () => void;
    toggleChat: () => void;
    setIsOpen: (open: boolean) => void;
    setIsExpanded: (exp: boolean) => void;
    setIsSettingsOpen: (open: boolean) => void;
    setIsRagModalOpen: (open: boolean) => void;
    setIsJobModalOpen: (open: boolean) => void;
    setEndpoint: (ep: string) => void;
    setSelectedModel: (m: string) => void;
    setSystemPreset: (p: SystemPromptKey) => void;
    setCustomSystemPrompt: (p: string) => void;
    setTemperature: (t: number) => void;
    setResumeContext: (r: ResumeData | null) => void;
    setIncludeResumeContext: (inc: boolean) => void;
    setJobFilterType: (type: "all" | "job" | "internship") => void;
    fetchOpportunities: (type?: "all" | "job" | "internship") => Promise<void>;
    setRagEnabled: (enabled: boolean) => void;
    setRagEmbeddingModel: (model: string) => void;
    setRagTopK: (k: number) => void;
    setRagMinSimilarity: (sim: number) => void;
    setRagSourceFilter: (filter: string) => void;
    syncResumeToRag: (resume: ResumeData | null) => Promise<void>;
    syncUploadedResumesToRag: (resumes: any[]) => Promise<void>;
    addCustomRagDoc: (title: string, content: string, type?: "job_description" | "custom_doc") => Promise<void>;
    deleteCustomRagDoc: (docId: string) => void;
    toggleRagDoc: (docId: string, enabled: boolean) => void;
    refreshRagState: () => void;
}

const KEYS = { ep: "skilllens_ep", model: "skilllens_model", preset: "skilllens_preset", msgs: "skilllens_msgs_v2", history: "skilllens_chat_history_v1", ragEnabled: "skilllens_rag_enabled", ragEmbedModel: "skilllens_rag_embed_model", ragTopK: "skilllens_rag_top_k", ragMinSim: "skilllens_rag_min_sim" };
const MAX_HISTORY_MESSAGES = 6;
const MAX_SAVED_SESSIONS = 30;
const STREAM_FLUSH_MS = 45;
let abortCtrl: AbortController | null = null;
let initPromise: Promise<void> | null = null;

function deriveSessionTitle(messages: ChatMessage[]): string {
    const firstUser = messages.find((m) => m.role === "user" && m.content.trim());
    if (!firstUser) return "Career Chat";
    const clean = firstUser.content.replace(/\s+/g, " ").trim();
    return clean.length > 52 ? `${clean.slice(0, 52)}...` : clean;
}

function safeSaveHistory(history: ChatSession[]) {
    try {
        localStorage.setItem(KEYS.history, JSON.stringify(history.slice(0, MAX_SAVED_SESSIONS)));
    } catch {
        // Ignore storage quota errors
    }
}

function upsertSessionIntoHistory(
    history: ChatSession[],
    sessionId: string | null,
    messages: ChatMessage[]
): { history: ChatSession[]; sessionId: string } {
    const cleanMessages = messages.map((m) => ({ ...m, isStreaming: false }));
    const now = Date.now();
    const id = sessionId || `chat-${now}`;
    const existing = history.find((s) => s.id === id);
    const updatedSession: ChatSession = {
        id,
        title: existing?.title || deriveSessionTitle(cleanMessages),
        messages: cleanMessages,
        createdAt: existing?.createdAt || cleanMessages[0]?.timestamp || now,
        updatedAt: now,
    };
    const nextHistory = [updatedSession, ...history.filter((s) => s.id !== id)].slice(0, MAX_SAVED_SESSIONS);
    safeSaveHistory(nextHistory);
    return { history: nextHistory, sessionId: id };
}

export const useOllamaStore = create<OllamaState>((set, get) => ({
    endpoint: DEFAULT_OLLAMA_ENDPOINT,
    selectedModel: DEFAULT_OLLAMA_MODEL,
    availableModels: [],
    isConnected: null,
    isCheckingConnection: false,
    systemPreset: "ats_optimizer",
    customSystemPrompt: "",
    temperature: 0.7,
    messages: [],
    chatHistory: [],
    activeSessionId: null,
    isGenerating: false,
    isOpen: false,
    isExpanded: false,
    isSettingsOpen: false,
    isRagModalOpen: false,
    isJobModalOpen: false,
    resumeContext: null,
    includeResumeContext: true,
    ragEnabled: true,
    ragEmbeddingModel: "auto",
    ragTopK: 4,
    ragMinSimilarity: 0.2,
    ragSourceFilter: "all",
    ragDocuments: [],
    ragChunksCount: 0,
    isIndexing: false,
    marketJobs: [],
    searchPortals: [],
    isLoadingJobs: false,
    jobFilterType: "all",
    userSkillProfile: null,

    init: async () => {
        if (typeof window === "undefined") return;
        if (initPromise) return initPromise;

        initPromise = (async () => {
            const ep = localStorage.getItem(KEYS.ep) || DEFAULT_OLLAMA_ENDPOINT;
            const model = localStorage.getItem(KEYS.model) || DEFAULT_OLLAMA_MODEL;
            const preset = (localStorage.getItem(KEYS.preset) as SystemPromptKey) || "ats_optimizer";

            let history: ChatSession[] = [];
            try {
                const parsedHistory = JSON.parse(localStorage.getItem(KEYS.history) || "[]");
                if (Array.isArray(parsedHistory)) history = parsedHistory;
            } catch {
                history = [];
            }

            // Archive any leftover active conversation from previous visits so reopening starts fresh
            try {
                const leftover = JSON.parse(localStorage.getItem(KEYS.msgs) || "[]");
                if (Array.isArray(leftover) && leftover.length > 0) {
                    history = upsertSessionIntoHistory(history, null, leftover).history;
                }
                localStorage.removeItem(KEYS.msgs);
            } catch {
                localStorage.removeItem(KEYS.msgs);
            }

            const ragEnabled = localStorage.getItem(KEYS.ragEnabled) !== "false";
            const ragEmbeddingModel = localStorage.getItem(KEYS.ragEmbedModel) || "auto";
            const ragTopK = parseInt(localStorage.getItem(KEYS.ragTopK) || "4", 10);
            const ragMinSimilarity = parseFloat(localStorage.getItem(KEYS.ragMinSim) || "0.2");

            let activeResume: ResumeData | null = null;
            try {
                const savedDraft = localStorage.getItem("skilllens_resume_draft_v1");
                if (savedDraft) activeResume = JSON.parse(savedDraft);
            } catch {}

            const profile = extractProfileFromResume(activeResume);
            set({ endpoint: ep, selectedModel: model, systemPreset: preset, messages: [], chatHistory: history, activeSessionId: null, ragEnabled, ragEmbeddingModel, ragTopK, ragMinSimilarity, resumeContext: activeResume, userSkillProfile: profile, searchPortals: generateSearchPortals(profile), isIndexing: true });

            ragEngine.setConfig(ep, ragEmbeddingModel);
            await ragEngine.initialize();
            if (activeResume) await ragEngine.ingestActiveResume(activeResume);

            get().refreshRagState();
            set({ isIndexing: false });
            await get().checkConnection(ep);
        })();

        return initPromise;
    },

    checkConnection: async (overrideEp) => {
        const ep = overrideEp || get().endpoint;
        set({ isCheckingConnection: true });
        const { online, models } = await checkOllamaHealth(ep);
        let model = get().selectedModel;
        if (online && models.length > 0) {
            const match = models.find((m) => m.name === model || m.name.startsWith(model));
            model = match ? match.name : models[0].name;
            localStorage.setItem(KEYS.model, model);
        }
        ragEngine.setConfig(ep, get().ragEmbeddingModel);
        set({ isConnected: online, isCheckingConnection: false, availableModels: models, selectedModel: model });
        return online;
    },

    refreshRagState: () => set({ ragDocuments: ragEngine.getDocuments(), ragChunksCount: ragEngine.getTotalChunks() }),

    syncResumeToRag: async (resume) => {
        const profile = extractProfileFromResume(resume);
        set({ isIndexing: true, resumeContext: resume, userSkillProfile: profile, searchPortals: generateSearchPortals(profile) });
        await ragEngine.ingestActiveResume(resume);
        get().refreshRagState();
        set({ isIndexing: false });
        if (get().isJobModalOpen) {
            get().fetchOpportunities(get().jobFilterType);
        }
    },

    syncUploadedResumesToRag: async (resumes) => {
        set({ isIndexing: true });
        await ragEngine.ingestUploadedResumes(resumes);
        const profile = extractProfileFromResume(get().resumeContext, resumes);
        set({ userSkillProfile: profile, searchPortals: generateSearchPortals(profile), isIndexing: false });
        get().refreshRagState();
        if (get().isJobModalOpen) {
            get().fetchOpportunities(get().jobFilterType);
        }
    },

    addCustomRagDoc: async (title, content, type = "job_description") => {
        set({ isIndexing: true });
        await ragEngine.ingestCustomDocument(`doc_${Date.now()}`, title, content, type, true);
        get().refreshRagState();
        set({ isIndexing: false });
    },
    deleteCustomRagDoc: (docId) => { ragEngine.deleteCustomDocument(docId); get().refreshRagState(); },
    toggleRagDoc: (docId, enabled) => { ragEngine.toggleDocument(docId, enabled); get().refreshRagState(); },

    setIsJobModalOpen: (isJobModalOpen) => {
        set({ isJobModalOpen });
        if (isJobModalOpen && get().marketJobs.length === 0 && !get().isLoadingJobs) {
            get().fetchOpportunities(get().jobFilterType);
        }
    },
    setJobFilterType: (jobFilterType) => { set({ jobFilterType }); get().fetchOpportunities(jobFilterType); },

    fetchOpportunities: async (type = get().jobFilterType) => {
        const profile = get().userSkillProfile || extractProfileFromResume(get().resumeContext);
        set({ isLoadingJobs: true, userSkillProfile: profile });
        try {
            const { jobs, portals } = await fetchMatchedOpportunities(profile, type);
            set({ marketJobs: jobs, searchPortals: portals, isLoadingJobs: false });
        } catch {
            set({ isLoadingJobs: false });
        }
    },

    sendMessage: async (content) => {
        const text = content.trim();
        if (!text || get().isGenerating) return;

        const { endpoint, selectedModel, systemPreset, customSystemPrompt, temperature, ragEnabled, ragTopK, ragMinSimilarity, ragSourceFilter, messages } = get();

        const now = Date.now();
        const aid = `a-${now}`;
        const userMsg: ChatMessage = { id: `u-${now}`, role: "user", content: text, timestamp: now };
        const assistantPlaceholder: ChatMessage = { id: aid, role: "assistant", content: "", timestamp: now, model: selectedModel, isStreaming: true };
        const updated = [...messages, userMsg, assistantPlaceholder];

        abortCtrl = new AbortController();
        const signal = abortCtrl.signal;
        set({ messages: updated, isGenerating: true });

        const needsJobContext =
            systemPreset === "job_matcher" ||
            /\b(job|jobs|intern|interns|internship|internships|opportunity|opportunities|hiring|vacanc|openings|apply|career\s+link|market\s+role|market\s+opening|portal|portals|listing|listings)\b/i.test(text);

        let effectiveSystemPrompt = customSystemPrompt.trim() || SYSTEM_PROMPTS[systemPreset] || SYSTEM_PROMPTS.ats_optimizer;

        const ragPromise = ragEnabled
            ? ragEngine.retrieve(text, {
                topK: needsJobContext ? Math.min(ragTopK, 2) : ragTopK,
                minSimilarity: ragMinSimilarity,
                sourceTypes: needsJobContext
                    ? ["builder_resume", "uploaded_resume"]
                    : ragSourceFilter === "all"
                    ? undefined
                    : [ragSourceFilter],
            })
            : Promise.resolve([] as RetrievedChunk[]);

        const jobsPromise = (async () => {
            if (!needsJobContext) return null;
            const profile = get().userSkillProfile || extractProfileFromResume(get().resumeContext);
            const filterType = /\b(intern|interns|internship|internships)\b/i.test(text) ? "internship" : /\b(full[\s-]?time|job|jobs)\b/i.test(text) ? "job" : "all";
            const roleQuery = extractRoleQueryFromMessage(text, profile.jobTitle);
            const fetched = await fetchMatchedOpportunities(profile, filterType, roleQuery);
            set({ marketJobs: fetched.jobs, searchPortals: fetched.portals, userSkillProfile: profile });
            return {
                profile,
                roleQuery,
                jobs: fetched.jobs,
                portals: fetched.portals,
                context: buildJobDiscoveryPromptContext(profile, fetched.jobs, fetched.portals, roleQuery),
            };
        })();

        let retrievedSources: RetrievedChunk[] = [];
        let jobBundle: {
            profile: UserSkillProfile;
            roleQuery: string;
            jobs: MarketJob[];
            portals: DirectSearchPortal[];
            context: string;
        } | null = null;

        try {
            const [ragResult, fetchedBundle] = await Promise.all([ragPromise, jobsPromise]);
            if (signal.aborted) return;

            retrievedSources = ragResult;
            jobBundle = fetchedBundle;
            if (retrievedSources.length > 0) {
                effectiveSystemPrompt = ragEngine.buildAugmentedContext(text, retrievedSources, effectiveSystemPrompt).systemPromptWithRag;
            }
            if (jobBundle) {
                effectiveSystemPrompt += `\n\n${jobBundle.context}`;
            }
        } catch {
            if (signal.aborted) return;
        }

        const history = updated
            .filter((m) => m.id !== aid && !m.error && m.content.trim().length > 0)
            .slice(-(needsJobContext ? 2 : MAX_HISTORY_MESSAGES))
            .map((m) => ({
                role: m.role as "user" | "assistant",
                content: m.content.replace(/(.{1,6}?)\1{7,}/g, "").slice(0, 700),
            }));

        const updateAssistant = (content: string, thinking?: string, isStreaming = true, error = false) => {
            set((s) => ({
                messages: s.messages.map((m) =>
                    m.id === aid
                        ? { ...m, content, thinking, isStreaming, error, retrievedSources: retrievedSources.length ? retrievedSources : undefined, ragUsed: retrievedSources.length > 0 }
                        : m
                ),
            }));
        };

        let pendingTimer: ReturnType<typeof setTimeout> | null = null;
        let latestRaw = "";

        const flushPending = () => {
            if (pendingTimer) {
                clearTimeout(pendingTimer);
                pendingTimer = null;
            }
            if (signal.aborted) return;
            const p = parseThinking(latestRaw);
            updateAssistant(p.content, p.thinking, true);
        };

        const tryFallbackReply = async (errMessage?: string) => {
            if (signal.aborted) return;

            if (jobBundle) {
                const fallbackText = formatFallbackJobResponse(
                    jobBundle.profile,
                    jobBundle.jobs,
                    jobBundle.portals,
                    jobBundle.roleQuery
                );
                updateAssistant(fallbackText, undefined, false, false);
                const state = get();
                const saved = upsertSessionIntoHistory(state.chatHistory, state.activeSessionId, state.messages);
                set({ isGenerating: false, chatHistory: saved.history, activeSessionId: saved.sessionId });
                return;
            }

            updateAssistant(
                `⚠️ ${errMessage || "Local AI assistant is unreachable. Please make sure Ollama is running locally (http://localhost:11434) and try again."}`,
                undefined,
                false,
                true
            );
            set({ isGenerating: false });
        };

        if (get().isConnected === false) {
            await tryFallbackReply("Ollama is currently offline.");
            return;
        }

        await streamOllamaChat({
            endpoint,
            model: selectedModel,
            messages: history,
            systemPrompt: effectiveSystemPrompt,
            temperature,
            signal,
            onChunk: (_, full) => {
                latestRaw = full;
                if (!pendingTimer) {
                    pendingTimer = setTimeout(flushPending, STREAM_FLUSH_MS);
                }
            },
            onDone: (full) => {
                if (pendingTimer) {
                    clearTimeout(pendingTimer);
                    pendingTimer = null;
                }
                const p = parseThinking(full);
                const hasMarkdownLinks = /\[[^\]]+\]\(https?:\/\/[^)]+\)/.test(p.content);
                let finalContent = p.content;

                if (jobBundle && (!finalContent || !hasMarkdownLinks)) {
                    const fallbackText = formatFallbackJobResponse(
                        jobBundle.profile,
                        jobBundle.jobs,
                        jobBundle.portals,
                        jobBundle.roleQuery
                    );
                    finalContent = finalContent && finalContent.length > 40
                        ? `${finalContent}\n\n${fallbackText}`
                        : fallbackText;
                }

                updateAssistant(finalContent || "No response received.", p.thinking, false);
                const state = get();
                const saved = upsertSessionIntoHistory(state.chatHistory, state.activeSessionId, state.messages);
                set({ isGenerating: false, chatHistory: saved.history, activeSessionId: saved.sessionId });
            },
            onError: async (err) => {
                if (pendingTimer) {
                    clearTimeout(pendingTimer);
                    pendingTimer = null;
                }
                await tryFallbackReply(err.message);
            },
        });
    },

    stopGenerating: () => {
        abortCtrl?.abort();
        set((s) => {
            const stoppedMessages = s.messages.map((m) => ({ ...m, isStreaming: false }));
            if (stoppedMessages.length > 0) {
                const saved = upsertSessionIntoHistory(s.chatHistory, s.activeSessionId, stoppedMessages);
                return { isGenerating: false, messages: stoppedMessages, chatHistory: saved.history, activeSessionId: saved.sessionId };
            }
            return { isGenerating: false, messages: stoppedMessages };
        });
    },
    clearMessages: () => {
        abortCtrl?.abort();
        set({ messages: [], activeSessionId: null, isGenerating: false });
        localStorage.removeItem(KEYS.msgs);
    },
    startNewChat: () => {
        abortCtrl?.abort();
        const { messages, chatHistory, activeSessionId } = get();
        let nextHistory = chatHistory;
        if (messages.length > 0) {
            nextHistory = upsertSessionIntoHistory(chatHistory, activeSessionId, messages).history;
        }
        localStorage.removeItem(KEYS.msgs);
        set({ messages: [], activeSessionId: null, chatHistory: nextHistory, isGenerating: false });
    },
    loadChatSession: (sessionId) => {
        abortCtrl?.abort();
        const { chatHistory, messages, activeSessionId } = get();
        let nextHistory = chatHistory;
        if (messages.length > 0) {
            nextHistory = upsertSessionIntoHistory(chatHistory, activeSessionId, messages).history;
        }
        const target = nextHistory.find((s) => s.id === sessionId);
        if (!target) return;
        set({ messages: target.messages, activeSessionId: target.id, chatHistory: nextHistory, isGenerating: false });
    },
    deleteChatSession: (sessionId) => {
        const nextHistory = get().chatHistory.filter((s) => s.id !== sessionId);
        safeSaveHistory(nextHistory);
        set((s) => ({
            chatHistory: nextHistory,
            activeSessionId: s.activeSessionId === sessionId ? null : s.activeSessionId,
        }));
    },
    clearChatHistory: () => {
        localStorage.removeItem(KEYS.history);
        set({ chatHistory: [], activeSessionId: null });
    },
    toggleChat: () => {
        const { isOpen } = get();
        get().setIsOpen(!isOpen);
    },
    setIsOpen: (isOpen) => {
        if (!isOpen) {
            const { messages, isGenerating, chatHistory, activeSessionId } = get();
            if (!isGenerating && messages.length > 0) {
                const nextHistory = upsertSessionIntoHistory(chatHistory, activeSessionId, messages).history;
                localStorage.removeItem(KEYS.msgs);
                set({ isOpen: false, messages: [], activeSessionId: null, chatHistory: nextHistory });
                return;
            }
        }
        set({ isOpen });
    },
    setIsExpanded: (isExpanded) => set({ isExpanded }),
    setIsSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),
    setIsRagModalOpen: (isRagModalOpen) => set({ isRagModalOpen }),
    setEndpoint: (ep) => { localStorage.setItem(KEYS.ep, ep); ragEngine.setConfig(ep, get().ragEmbeddingModel); set({ endpoint: ep }); get().checkConnection(ep); },
    setSelectedModel: (m) => { localStorage.setItem(KEYS.model, m); set({ selectedModel: m }); },
    setSystemPreset: (preset) => { localStorage.setItem(KEYS.preset, preset); set({ systemPreset: preset }); },
    setCustomSystemPrompt: (customSystemPrompt) => set({ customSystemPrompt }),
    setTemperature: (temperature) => set({ temperature }),
    setResumeContext: (resumeContext) => { set({ resumeContext }); get().syncResumeToRag(resumeContext); },
    setIncludeResumeContext: (includeResumeContext) => set({ includeResumeContext }),
    setRagEnabled: (ragEnabled) => { localStorage.setItem(KEYS.ragEnabled, String(ragEnabled)); set({ ragEnabled }); },
    setRagEmbeddingModel: (ragEmbeddingModel) => { localStorage.setItem(KEYS.ragEmbedModel, ragEmbeddingModel); ragEngine.setConfig(get().endpoint, ragEmbeddingModel); set({ ragEmbeddingModel }); },
    setRagTopK: (k) => { localStorage.setItem(KEYS.ragTopK, String(k)); set({ ragTopK: k }); },
    setRagMinSimilarity: (sim) => { localStorage.setItem(KEYS.ragMinSim, String(sim)); set({ ragMinSimilarity: sim }); },
    setRagSourceFilter: (ragSourceFilter) => set({ ragSourceFilter }),
}));

function parseThinking(t: string) {
    const match = t.match(/<think>([\s\S]*?)(?:<\/think>|$)/i);
    return {
        thinking: match ? match[1].trim() : undefined,
        content: t.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<think>[\s\S]*/gi, "").trim(),
    };
}
