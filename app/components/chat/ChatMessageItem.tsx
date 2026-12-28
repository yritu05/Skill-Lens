import React, { memo, useState } from "react";
import type { ChatMessage } from "~/lib/ollamaStore";

export const ChatMessageItem: React.FC<{ message: ChatMessage }> = memo(({ message }) => {
    const isUser = message.role === "user";
    const [copied, setCopied] = useState(false);
    const [showThinking, setShowThinking] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(message.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className={`flex flex-col gap-1 w-full ${isUser ? "items-end" : "items-start"}`}>
            <div className="flex items-center gap-2 px-1 text-[11px] text-gray-400 font-medium">
                <span>{isUser ? "You" : "SkillLens AI"}</span>
                <span>•</span>
                <span>{new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            </div>

            <div
                className={`max-w-[92%] sm:max-w-[88%] rounded-2xl px-4 py-3 text-xs md:text-sm leading-relaxed transition-all shadow-xs ${
                    isUser
                        ? "bg-indigo-600 text-white rounded-tr-xs"
                        : "bg-white text-gray-800 border border-gray-100 rounded-tl-xs shadow-xs"
                }`}
            >
                {/* Deep Thinking Process (e.g. DeepSeek-R1) */}
                {message.thinking && (
                    <div className="mb-2.5 rounded-xl bg-amber-50/80 border border-amber-200 p-2.5 text-xs text-amber-900">
                        <button
                            type="button"
                            onClick={() => setShowThinking(!showThinking)}
                            className="flex items-center justify-between w-full font-semibold text-amber-800 text-[11px] cursor-pointer"
                        >
                            <span className="flex items-center gap-1.5">
                                <span>💭</span>
                                <span>Thought Process</span>
                            </span>
                            <span>{showThinking ? "Hide ▲" : "Show ▼"}</span>
                        </button>
                        {showThinking && (
                            <div className="mt-2 pt-2 border-t border-amber-200 text-[11px] font-mono whitespace-pre-wrap text-amber-900/90 max-h-40 overflow-y-auto leading-relaxed">
                                {message.thinking}
                            </div>
                        )}
                    </div>
                )}

                {isUser ? (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                ) : message.isStreaming && !message.content ? (
                    <div className="flex items-center gap-1.5 py-1 text-gray-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                    </div>
                ) : (
                    <RenderMarkdown text={message.content} />
                )}

                {message.isStreaming && message.content && (
                    <span className="inline-block w-1.5 h-3.5 ml-1 bg-indigo-500 animate-pulse align-middle" />
                )}

                {!message.isStreaming && !isUser && (
                    <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between gap-2 text-[10px] text-gray-400">
                        <button
                            type="button"
                            onClick={handleCopy}
                            className="hover:text-indigo-600 font-medium transition-colors cursor-pointer flex items-center gap-1"
                        >
                            <span>{copied ? "✓" : "📋"}</span>
                            <span>{copied ? "Copied" : "Copy"}</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
});

ChatMessageItem.displayName = "ChatMessageItem";

function RenderMarkdown({ text }: { text: string }) {
    if (!text) return null;
    const blocks = text.split(/(```[\s\S]*?```)/g);

    return (
        <div className="space-y-2">
            {blocks.map((block, i) => {
                if (block.startsWith("```") && block.endsWith("```")) {
                    const lines = block.slice(3, -3).trim().split("\n");
                    const lang = lines[0]?.match(/^[a-z0-9]+/i) ? lines.shift() : "";
                    const code = lines.join("\n");
                    return (
                        <div key={i} className="rounded-xl overflow-hidden bg-slate-900 text-slate-100 font-mono text-xs border border-slate-800">
                            {lang && <div className="px-3 py-1 bg-slate-800 text-[10px] text-slate-400 uppercase">{lang}</div>}
                            <pre className="p-3 overflow-x-auto leading-relaxed"><code>{code}</code></pre>
                        </div>
                    );
                }

                return (
                    <div key={i} className="space-y-1">
                        {block.split("\n").map((line, li) => {
                            const trimmed = line.trim();
                            if (!trimmed) return <div key={li} className="h-1" />;
                            if (/^---+$/.test(trimmed)) return <hr key={li} className="border-gray-200 my-1.5" />;
                            if (trimmed.startsWith("> ")) {
                                return (
                                    <blockquote key={li} className="border-l-2 border-indigo-300 pl-2.5 text-gray-600 italic">
                                        {formatInline(trimmed.slice(2))}
                                    </blockquote>
                                );
                            }
                            if (trimmed.startsWith("#")) {
                                const content = trimmed.replace(/^#+\s*/, "");
                                return <div key={li} className="font-bold text-gray-900 mt-2">{formatInline(content)}</div>;
                            }
                            if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
                                return (
                                    <div key={li} className="flex items-start gap-1.5 pl-1.5">
                                        <span className="text-indigo-500 font-bold">•</span>
                                        <span className="flex-1">{formatInline(trimmed.slice(2))}</span>
                                    </div>
                                );
                            }
                            const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
                            if (numMatch) {
                                return (
                                    <div key={li} className="flex items-start gap-1.5 pl-1">
                                        <span className="text-indigo-600 font-semibold shrink-0">{numMatch[1]}</span>
                                        <span className="flex-1">{formatInline(numMatch[2])}</span>
                                    </div>
                                );
                            }
                            return <p key={li} className="leading-relaxed">{formatInline(line)}</p>;
                        })}
                    </div>
                );
            })}
        </div>
    );
}

function formatInline(str: string): React.ReactNode[] {
    // Matches Markdown links [text](url), bold **text**, inline `code`, and raw https?:// URLs
    const regex = /(\[.*?\]\(https?:\/\/[^\s)]+\)|\*\*.*?\*\*|`.*?`|https?:\/\/[^\s<>]+)/g;
    const parts = str.split(regex);

    return parts.map((chunk, i) => {
        if (!chunk) return null;

        // 1. Markdown Link: [Title](url)
        const mdLinkMatch = chunk.match(/^\[(.*?)\]\((https?:\/\/[^\s)]+)\)$/);
        if (mdLinkMatch) {
            const [, linkText, url] = mdLinkMatch;
            const isLinkedIn = url.includes("linkedin.com");
            const isInternshala = url.includes("internshala.com");
            const isGoogle = url.includes("google.com");
            const isWellfound = url.includes("wellfound.com") || url.includes("angel.co");
            const isRemote = url.includes("remoteok") || url.includes("remotive");
            const isIndeed = url.includes("indeed.com");

            let badgeIcon = "🔗";
            if (isLinkedIn) badgeIcon = "💼";
            else if (isInternshala) badgeIcon = "🎓";
            else if (isGoogle) badgeIcon = "🔍";
            else if (isWellfound) badgeIcon = "⚡";
            else if (isRemote) badgeIcon = "🌍";
            else if (isIndeed) badgeIcon = "📋";

            return (
                <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mx-0.5 px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 hover:text-indigo-950 border border-indigo-200 font-medium text-xs no-underline transition-all shadow-2xs hover:scale-[1.02] active:scale-95 group"
                    title={`Open opportunity: ${url}`}
                >
                    <span className="text-[11px]">{badgeIcon}</span>
                    <span className="underline underline-offset-2 decoration-indigo-300 font-bold group-hover:decoration-indigo-700">
                        {linkText}
                    </span>
                    <span className="text-[10px] text-indigo-500 group-hover:text-indigo-700 font-bold">↗</span>
                </a>
            );
        }

        // 2. Bold text
        if (chunk.startsWith("**") && chunk.endsWith("**") && chunk.length >= 4) {
            return (
                <strong key={i} className="font-semibold text-gray-900">
                    {chunk.slice(2, -2)}
                </strong>
            );
        }

        // 3. Inline code
        if (chunk.startsWith("`") && chunk.endsWith("`") && chunk.length >= 2) {
            return (
                <code
                    key={i}
                    className="font-mono text-xs bg-indigo-50 text-indigo-700 px-1 py-0.5 rounded border border-indigo-100"
                >
                    {chunk.slice(1, -1)}
                </code>
            );
        }

        // 4. Raw URL
        if (/^https?:\/\//.test(chunk)) {
            const displayUrl = chunk.length > 64 ? `${chunk.slice(0, 61)}...` : chunk;
            return (
                <a
                    key={i}
                    href={chunk}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={chunk}
                    className="text-indigo-600 hover:text-indigo-800 underline font-medium break-all text-xs"
                >
                    {displayUrl}
                </a>
            );
        }

        return chunk;
    });
}
