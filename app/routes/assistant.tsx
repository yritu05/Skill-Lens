import React, { useState, useEffect, useRef, useMemo } from "react";
import type { Route } from "./+types/assistant";
import Navbar from "~/components/Navbar";
import { useOllamaStore } from "~/lib/ollamaStore";
import { QUICK_PROMPTS, type SystemPromptKey } from "~/lib/ollama";
import { ChatMessageItem } from "~/components/chat/ChatMessageItem";
import { ChatSettingsModal } from "~/components/chat/ChatSettingsModal";
import { JobOpportunitiesModal } from "~/components/chat/JobOpportunitiesModal";
import { ArrowUpIcon, NewChatIcon, SearchIcon, SidebarIcon, TrashIcon, getInitials } from "~/components/chat/ChatIcons";

const PERSONAS: { key: SystemPromptKey; label: string; icon: string }[] = [
    { key: "ats_optimizer", label: "ATS Optimizer", icon: "🎯" },
    { key: "job_matcher", label: "Job Matcher", icon: "💼" },
    { key: "bullet_polisher", label: "XYZ Bullets", icon: "✨" },
    { key: "interview_coach", label: "Mock Interview", icon: "🎤" },
    { key: "career_advisor", label: "Career Advisor", icon: "🚀" },
    { key: "general_assistant", label: "General", icon: "🤖" },
];

export function meta({}: Route.MetaArgs) {
    return [
        { title: "SkillLens | AI Career Studio" },
        { name: "description", content: "AI career coach for ATS optimization, resume polishing, mock interviews, and tailored job matching." },
    ];
}

export default function Assistant() {
    const {
        messages,
        chatHistory,
        activeSessionId,
        isGenerating,
        isConnected,
        resumeContext,
        systemPreset,
        init,
        sendMessage,
        stopGenerating,
        startNewChat,
        loadChatSession,
        deleteChatSession,
        clearChatHistory,
        setResumeContext,
        setSystemPreset,
        setIsSettingsOpen,
    } = useOllamaStore();

    const [input, setInput] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const endRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        init();
        if (!resumeContext && typeof window !== "undefined") {
            const saved = localStorage.getItem("skilllens_resume_draft_v1");
            if (saved) {
                try {
                    setResumeContext(JSON.parse(saved));
                } catch {}
            }
        }
    }, [init]);

    useEffect(() => {
        const el = scrollContainerRef.current;
        if (!el) return;
        const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        if (!isGenerating || distanceFromBottom < 140) {
            endRef.current?.scrollIntoView({ behavior: isGenerating ? "auto" : "smooth" });
        }
    }, [messages, isGenerating]);

    const filteredHistory = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return chatHistory;
        return chatHistory.filter(
            (s) =>
                s.title.toLowerCase().includes(q) ||
                s.messages.some((m) => m.content.toLowerCase().includes(q))
        );
    }, [chatHistory, searchQuery]);

    const activeSession = useMemo(
        () => chatHistory.find((s) => s.id === activeSessionId) || null,
        [chatHistory, activeSessionId]
    );

    const headerTitle =
        activeSession?.title ||
        (messages.length > 0
            ? messages.find((m) => m.role === "user")?.content.slice(0, 48) || "Current chat"
            : "New chat");

    const activePersona = PERSONAS.find((p) => p.key === systemPreset) || PERSONAS[0];
    const userName = resumeContext?.profile?.fullName || "Career Coach";

    const handleSend = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!input.trim() || isGenerating) return;
        const text = input;
        setInput("");
        sendMessage(text);
        if (textareaRef.current) textareaRef.current.style.height = "auto";
    };

    const handleNewChat = () => {
        startNewChat();
        setTimeout(() => textareaRef.current?.focus(), 50);
    };

    const handleExport = () => {
        const md = messages
            .map((m) => `### ${m.role === "user" ? "User" : "SkillLens AI"}\n${m.content}\n`)
            .join("\n---\n\n");

        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
        a.download = `skilllens-chat-${Date.now()}.md`;
        a.click();
    };

    return (
        <main className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen pb-8">
            <Navbar />
            <ChatSettingsModal />
            <JobOpportunitiesModal />

            <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-5">
                <div className="relative bg-white/95 backdrop-blur-md rounded-3xl border border-gray-200 shadow-sm flex h-[calc(100vh-128px)] min-h-[580px] overflow-hidden">
                    {/* Left ChatGPT-Style Sidebar */}
                    {sidebarOpen && (
                        <aside className="w-72 bg-gray-50/95 border-r border-gray-200 flex flex-col shrink-0 z-20 max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:shadow-xl">
                            {/* Top Brand + Toggle */}
                            <div className="px-4 py-3.5 flex items-center justify-between border-b border-gray-200/70">
                                <div className="flex items-center gap-2">
                                    <span className="text-lg">🤖</span>
                                    <span className="text-sm font-bold text-gray-900">SkillLens AI</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSidebarOpen(false)}
                                    title="Collapse sidebar"
                                    className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-200/70 cursor-pointer transition-colors"
                                >
                                    <SidebarIcon />
                                </button>
                            </div>

                            {/* New Chat + Search */}
                            <div className="p-3 space-y-2">
                                <button
                                    type="button"
                                    onClick={handleNewChat}
                                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-gray-800 bg-white hover:bg-gray-100 border border-gray-200 shadow-2xs cursor-pointer transition-colors"
                                >
                                    <NewChatIcon />
                                    <span>New chat</span>
                                </button>

                                <div className="relative flex items-center">
                                    <span className="absolute left-3 text-gray-400 pointer-events-none">
                                        <SearchIcon />
                                    </span>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search chats"
                                        className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-gray-200 rounded-xl shadow-none text-gray-800 placeholder-gray-400 focus:outline-indigo-500"
                                    />
                                </div>
                            </div>

                            {/* Recents List */}
                            <div className="flex-1 overflow-y-auto px-2.5 pb-3 space-y-0.5">
                                <div className="px-2 py-1.5 flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-gray-400">Recents</span>
                                    {chatHistory.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={clearChatHistory}
                                            className="text-[10px] font-medium text-gray-400 hover:text-red-600 cursor-pointer transition-colors"
                                        >
                                            Clear all
                                        </button>
                                    )}
                                </div>

                                {filteredHistory.length === 0 ? (
                                    <p className="px-3 py-8 text-center text-xs text-gray-400 leading-relaxed">
                                        {searchQuery ? "No matching chats found." : "Your previous conversations will appear here."}
                                    </p>
                                ) : (
                                    filteredHistory.map((session) => {
                                        const isActive = activeSessionId === session.id;
                                        return (
                                            <div
                                                key={session.id}
                                                className={`group flex items-center gap-1 rounded-xl transition-colors ${
                                                    isActive
                                                        ? "bg-gray-200/80 text-gray-900 font-medium"
                                                        : "text-gray-700 hover:bg-gray-200/50"
                                                }`}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => loadChatSession(session.id)}
                                                    title={session.title}
                                                    className="flex-1 min-w-0 px-3 py-2 text-left text-xs truncate cursor-pointer"
                                                >
                                                    {session.title}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        deleteChatSession(session.id);
                                                    }}
                                                    title="Delete chat"
                                                    className="p-1.5 mr-1 text-gray-400 hover:text-red-600 rounded-lg opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity shrink-0"
                                                >
                                                    <TrashIcon />
                                                </button>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            {/* User Footer */}
                            <div className="p-3 border-t border-gray-200/80 bg-gray-50 flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                                    {getInitials(resumeContext?.profile?.fullName)}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-gray-900 truncate">{userName}</div>
                                    <div className="text-[11px] text-gray-500 flex items-center gap-1.5">
                                        <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-emerald-500" : "bg-amber-400"}`} />
                                        <span>{isConnected ? "Ready" : "Offline"}</span>
                                    </div>
                                </div>
                            </div>
                        </aside>
                    )}

                    {/* Main Chat Area */}
                    <div className="flex-1 flex flex-col min-w-0 bg-white">
                        {/* Top Bar */}
                        <div className="px-4 sm:px-5 py-3 border-b border-gray-100 flex items-center justify-between gap-3 bg-white">
                            <div className="flex items-center gap-2 min-w-0">
                                {!sidebarOpen && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => setSidebarOpen(true)}
                                            title="Open sidebar"
                                            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 cursor-pointer transition-colors"
                                        >
                                            <SidebarIcon />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleNewChat}
                                            title="New chat"
                                            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 cursor-pointer transition-colors"
                                        >
                                            <NewChatIcon />
                                        </button>
                                    </>
                                )}
                                <h1 className="text-sm font-bold text-gray-900 truncate">{headerTitle}</h1>
                                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0 hidden sm:inline-flex items-center gap-1">
                                    <span>{activePersona.icon}</span>
                                    <span>{activePersona.label}</span>
                                </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                {messages.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleExport}
                                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-full cursor-pointer transition-colors"
                                    >
                                        📥 Export
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setIsSettingsOpen(true)}
                                    className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold rounded-full cursor-pointer transition-colors"
                                >
                                    ⚙️ Settings
                                </button>
                            </div>
                        </div>

                        {/* Messages Area */}
                        <div ref={scrollContainerRef} className="flex-1 p-4 sm:p-6 overflow-y-auto bg-slate-50/30">
                            <div className="max-w-3xl mx-auto space-y-4 h-full">
                                {messages.length === 0 ? (
                                    <div className="h-full flex flex-col items-center justify-center text-center py-6 space-y-5">
                                        <div>
                                            <h2 className="text-xl font-bold text-gray-900">What can I help with?</h2>
                                            <p className="text-xs text-gray-500 max-w-md mt-1.5">
                                                {resumeContext?.profile?.fullName
                                                    ? `Tailored to ${resumeContext.profile.fullName}'s resume, skills, and career goals.`
                                                    : "Ask for ATS resume feedback, job matching, bullet rewrites, or mock interviews."}
                                            </p>
                                        </div>

                                        {/* Mode Quick Chips */}
                                        <div className="flex flex-wrap gap-1.5 justify-center max-w-xl">
                                            {PERSONAS.map((p) => (
                                                <button
                                                    key={p.key}
                                                    type="button"
                                                    onClick={() => setSystemPreset(p.key)}
                                                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors flex items-center gap-1.5 ${
                                                        systemPreset === p.key
                                                            ? "bg-indigo-600 text-white border-indigo-600"
                                                            : "bg-white hover:bg-gray-50 text-gray-700 border-gray-200"
                                                    }`}
                                                >
                                                    <span>{p.icon}</span>
                                                    <span>{p.label}</span>
                                                </button>
                                            ))}
                                        </div>

                                        {/* Quick Prompt Cards */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-2xl pt-1">
                                            {QUICK_PROMPTS.slice(0, 6).map((qp, idx) => (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => sendMessage(qp.prompt)}
                                                    className="p-3 bg-white hover:bg-indigo-50/60 border border-gray-200 hover:border-indigo-300 rounded-2xl text-left transition-colors cursor-pointer shadow-2xs"
                                                >
                                                    <div className="flex items-center gap-1.5 font-semibold text-xs text-gray-900 mb-0.5">
                                                        <span>{qp.icon}</span>
                                                        <span>{qp.label}</span>
                                                    </div>
                                                    <p className="text-[11px] text-gray-500 line-clamp-1">{qp.prompt}</p>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    messages.map((msg) => <ChatMessageItem key={msg.id} message={msg} />)
                                )}
                                <div ref={endRef} />
                            </div>
                        </div>

                        {/* ChatGPT-style Composer */}
                        <div className="p-3.5 sm:p-4 bg-white border-t border-gray-100">
                            <div className="max-w-3xl mx-auto">
                                <form
                                    onSubmit={handleSend}
                                    className="flex flex-row items-end gap-2 w-full bg-gray-50 border border-gray-200 focus-within:border-indigo-400 focus-within:bg-white rounded-3xl px-4 py-2 transition-colors shadow-2xs"
                                >
                                    <textarea
                                        ref={textareaRef}
                                        value={input}
                                        onChange={(e) => {
                                            setInput(e.target.value);
                                            e.target.style.height = "auto";
                                            e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSend();
                                            }
                                        }}
                                        placeholder="Ask anything about your resume, jobs, or ATS..."
                                        rows={1}
                                        className="flex-1 min-h-[38px] bg-transparent border-0 px-1 py-2 text-xs sm:text-sm leading-5 text-gray-800 placeholder-gray-400 shadow-none focus:outline-none resize-none max-h-28"
                                    />
                                    {isGenerating ? (
                                        <button
                                            type="button"
                                            onClick={stopGenerating}
                                            title="Stop generating"
                                            className="w-9 h-9 mb-0.5 shrink-0 bg-gray-900 hover:bg-gray-800 text-white rounded-full flex items-center justify-center text-xs cursor-pointer transition-colors"
                                        >
                                            ■
                                        </button>
                                    ) : (
                                        <button
                                            type="submit"
                                            disabled={!input.trim()}
                                            title="Send message"
                                            className="w-9 h-9 mb-0.5 shrink-0 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white rounded-full flex items-center justify-center cursor-pointer transition-colors"
                                        >
                                            <ArrowUpIcon />
                                        </button>
                                    )}
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
