import React, { useState, useEffect, useRef, useMemo } from "react";
import { useLocation } from "react-router";
import { useOllamaStore } from "~/lib/ollamaStore";
import { QUICK_PROMPTS, type SystemPromptKey } from "~/lib/ollama";
import { ChatMessageItem } from "./ChatMessageItem";
import { ChatSettingsModal } from "./ChatSettingsModal";
import { JobOpportunitiesModal } from "./JobOpportunitiesModal";
import { ArrowUpIcon, NewChatIcon, SearchIcon, SidebarIcon, TrashIcon, getInitials } from "./ChatIcons";

const PERSONA_LABELS: Record<SystemPromptKey, string> = {
    ats_optimizer: "ATS Optimizer",
    job_matcher: "Job Matcher",
    bullet_polisher: "Bullet Polisher",
    interview_coach: "Interview Coach",
    career_advisor: "Career Advisor",
    general_assistant: "General Assistant",
};

export const AiChatWidget: React.FC = () => {
    const location = useLocation();
    const {
        isOpen,
        isExpanded,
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
        toggleChat,
        setIsOpen,
        setIsExpanded,
        setIsSettingsOpen,
    } = useOllamaStore();

    const [input, setInput] = useState("");
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        init();
    }, [init]);

    useEffect(() => {
        if (!isOpen) {
            setSidebarOpen(false);
            setSearchQuery("");
        } else if (isExpanded) {
            setSidebarOpen(true);
        }
    }, [isOpen, isExpanded]);

    useEffect(() => {
        if (!isOpen) return;
        const el = scrollContainerRef.current;
        if (!el) return;
        const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        if (!isGenerating || distanceFromBottom < 140) {
            messagesEndRef.current?.scrollIntoView({ behavior: isGenerating ? "auto" : "smooth" });
        }
    }, [messages, isOpen, isGenerating]);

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
            ? messages.find((m) => m.role === "user")?.content.slice(0, 32) || "Current chat"
            : "SkillLens AI");

    const handleSend = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (!input.trim() || isGenerating) return;
        const text = input;
        setInput("");
        sendMessage(text);
        if (textareaRef.current) textareaRef.current.style.height = "auto";
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleSelectSession = (sessionId: string) => {
        loadChatSession(sessionId);
        if (!isExpanded) setSidebarOpen(false);
    };

    const handleNewChat = () => {
        startNewChat();
        if (!isExpanded) setSidebarOpen(false);
        setTimeout(() => textareaRef.current?.focus(), 50);
    };

    if (location.pathname === "/auth") return null;

    const userName = resumeContext?.profile?.fullName || "Career Coach";

    const sidebarContent = (
        <aside className="w-64 h-full bg-gray-50 border-r border-gray-200 flex flex-col select-none shrink-0">
            {/* Sidebar Top */}
            <div className="px-3 py-2.5 flex items-center justify-between border-b border-gray-200/70">
                <div className="flex items-center gap-2">
                    <span className="text-base">🤖</span>
                    <span className="text-xs font-bold text-gray-900">SkillLens AI</span>
                </div>
                <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    title="Close sidebar"
                    className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-200/70 cursor-pointer transition-colors"
                >
                    <SidebarIcon />
                </button>
            </div>

            {/* New Chat + Search */}
            <div className="p-2.5 space-y-2">
                <button
                    type="button"
                    onClick={handleNewChat}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-gray-800 hover:bg-gray-200/70 bg-white border border-gray-200/80 shadow-2xs cursor-pointer transition-colors"
                >
                    <NewChatIcon />
                    <span>New chat</span>
                </button>

                <div className="relative flex items-center">
                    <span className="absolute left-2.5 text-gray-400 pointer-events-none">
                        <SearchIcon />
                    </span>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search chats"
                        className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-xl shadow-none text-gray-800 placeholder-gray-400 focus:outline-indigo-500"
                    />
                </div>
            </div>

            {/* Recents List */}
            <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
                <div className="px-2 py-1 flex items-center justify-between">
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
                    <p className="px-2 py-6 text-center text-[11px] text-gray-400 leading-relaxed">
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
                                    onClick={() => handleSelectSession(session.id)}
                                    title={session.title}
                                    className="flex-1 min-w-0 px-2.5 py-2 text-left text-xs truncate cursor-pointer"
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
            <div className="p-2.5 border-t border-gray-200/80 bg-gray-50 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                    {getInitials(resumeContext?.profile?.fullName)}
                </div>
                <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-gray-900 truncate">{userName}</div>
                    <div className="text-[10px] text-gray-500 flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? "bg-emerald-500" : "bg-amber-400"}`} />
                        <span>{isConnected ? "Ready" : "Offline"}</span>
                    </div>
                </div>
            </div>
        </aside>
    );

    return (
        <>
            <ChatSettingsModal />
            <JobOpportunitiesModal />

            {/* Floating Launcher */}
            {!isOpen && (
                <button
                    type="button"
                    onClick={toggleChat}
                    className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full shadow-lg hover:shadow-xl hover:scale-105 transition-all cursor-pointer font-medium text-xs group print:hidden"
                >
                    <span className="text-base">🤖</span>
                    <span>AI Career Coach</span>
                    <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-emerald-400" : "bg-amber-400"}`} />
                </button>
            )}

            {/* Chat Window */}
            {isOpen && (
                <div
                    className={`fixed z-50 bg-white shadow-2xl border border-gray-200 flex overflow-hidden transition-all duration-200 print:hidden ${
                        isExpanded
                            ? "inset-4 md:inset-8 rounded-2xl"
                            : "bottom-4 right-4 md:bottom-6 md:right-6 w-[92vw] sm:w-[440px] h-[610px] max-h-[88vh] rounded-2xl"
                    }`}
                >
                    {/* Persistent Left Sidebar in Expanded Mode */}
                    {isExpanded && sidebarOpen && sidebarContent}

                    {/* Slide-over Sidebar in Compact Mode */}
                    {!isExpanded && sidebarOpen && (
                        <div className="absolute inset-0 z-20 flex">
                            {sidebarContent}
                            <div
                                className="flex-1 bg-black/25 backdrop-blur-[1px]"
                                onClick={() => setSidebarOpen(false)}
                            />
                        </div>
                    )}

                    {/* Main Chat Area */}
                    <div className="flex-1 flex flex-col min-w-0 bg-white">
                        {/* Header */}
                        <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-gray-100 bg-white">
                            <div className="flex items-center gap-1.5 min-w-0">
                                {(!sidebarOpen || !isExpanded) && (
                                    <button
                                        type="button"
                                        onClick={() => setSidebarOpen((v) => !v)}
                                        title="Chat history"
                                        className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 cursor-pointer transition-colors shrink-0"
                                    >
                                        <SidebarIcon />
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={handleNewChat}
                                    title="New chat"
                                    className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 cursor-pointer transition-colors shrink-0"
                                >
                                    <NewChatIcon />
                                </button>
                                <div className="flex items-center gap-1.5 min-w-0 pl-1">
                                    <span className="text-xs font-bold text-gray-900 truncate">{headerTitle}</span>
                                    <span
                                        title={isConnected ? "Online" : "Offline"}
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${isConnected ? "bg-emerald-500" : "bg-amber-400"}`}
                                    />
                                </div>
                            </div>

                            {/* Controls */}
                            <div className="flex items-center gap-1 text-gray-500 text-xs shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsSettingsOpen(true)}
                                    title="Coaching Mode & Settings"
                                    className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer transition-colors hidden sm:inline-flex items-center"
                                >
                                    {PERSONA_LABELS[systemPreset] || "Assistant"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsSettingsOpen(true)}
                                    title="Settings"
                                    className="p-1.5 rounded-lg hover:bg-gray-100 hover:text-gray-900 cursor-pointer transition-colors"
                                >
                                    ⚙️
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsExpanded(!isExpanded)}
                                    title={isExpanded ? "Restore" : "Expand"}
                                    className="p-1.5 rounded-lg hover:bg-gray-100 hover:text-gray-900 cursor-pointer hidden sm:block transition-colors"
                                >
                                    {isExpanded ? "🗗" : "🗖"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsOpen(false)}
                                    title="Close"
                                    className="p-1.5 rounded-lg hover:bg-gray-100 hover:text-gray-900 font-bold cursor-pointer transition-colors"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        {/* Messages */}
                        <div ref={scrollContainerRef} className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-slate-50/40">
                            {messages.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-center p-3 space-y-3.5">
                                    <div>
                                        <h4 className="text-sm font-bold text-gray-900">What can I help with?</h4>
                                        <p className="text-[11px] text-gray-500 mt-1">
                                            {resumeContext?.profile?.fullName
                                                ? `Tailored to ${resumeContext.profile.fullName}'s resume & career goals.`
                                                : "Personalized resume feedback, job matching, and interview prep."}
                                        </p>
                                    </div>
                                    <div className="flex flex-col gap-1.5 w-full max-w-xs">
                                        {QUICK_PROMPTS.slice(0, 5).map((qp, idx) => (
                                            <button
                                                key={idx}
                                                type="button"
                                                onClick={() => sendMessage(qp.prompt)}
                                                className="flex items-center gap-2 px-3 py-2 bg-white hover:bg-indigo-50/70 border border-gray-200 rounded-xl text-left text-xs text-gray-700 shadow-2xs cursor-pointer transition-colors"
                                            >
                                                <span>{qp.icon}</span>
                                                <span className="font-medium text-gray-800 truncate flex-1">{qp.label}</span>
                                                <span className="text-gray-400 text-[10px]">→</span>
                                            </button>
                                        ))}
                                    </div>
                                    {chatHistory.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setSidebarOpen(true)}
                                            className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                                        >
                                            View {chatHistory.length} previous conversation{chatHistory.length > 1 ? "s" : ""} →
                                        </button>
                                    )}
                                </div>
                            ) : (
                                messages.map((msg) => <ChatMessageItem key={msg.id} message={msg} />)
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* ChatGPT-style Composer */}
                        <div className="p-3 bg-white border-t border-gray-100">
                            <form
                                onSubmit={handleSend}
                                className="flex flex-row items-end gap-2 w-full bg-gray-50 border border-gray-200 focus-within:border-indigo-400 focus-within:bg-white rounded-3xl px-3 py-1.5 transition-colors"
                            >
                                <textarea
                                    ref={textareaRef}
                                    value={input}
                                    onChange={(e) => {
                                        setInput(e.target.value);
                                        e.target.style.height = "auto";
                                        e.target.style.height = `${Math.min(e.target.scrollHeight, 100)}px`;
                                    }}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Ask anything about your resume, jobs, or ATS..."
                                    rows={1}
                                    className="flex-1 min-h-[34px] bg-transparent border-0 px-1 py-1.5 text-xs leading-5 text-gray-800 placeholder-gray-400 shadow-none focus:outline-none resize-none max-h-24"
                                />
                                {isGenerating ? (
                                    <button
                                        type="button"
                                        onClick={stopGenerating}
                                        title="Stop generating"
                                        className="w-8 h-8 mb-0.5 shrink-0 bg-gray-900 hover:bg-gray-800 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer transition-colors"
                                    >
                                        ■
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={!input.trim()}
                                        title="Send message"
                                        className="w-8 h-8 mb-0.5 shrink-0 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white rounded-full flex items-center justify-center cursor-pointer transition-colors"
                                    >
                                        <ArrowUpIcon />
                                    </button>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
