import React, { useState } from "react";
import { useOllamaStore } from "~/lib/ollamaStore";
import { ragEngine } from "~/lib/rag/ragEngine";
import type { RetrievedChunk } from "~/lib/rag/vectorStore";

export const RagKnowledgeModal: React.FC = () => {
    const {
        isRagModalOpen,
        setIsRagModalOpen,
        ragDocuments,
        ragChunksCount,
        ragEnabled,
        setRagEnabled,
        ragEmbeddingModel,
        setRagEmbeddingModel,
        ragTopK,
        setRagTopK,
        ragMinSimilarity,
        setRagMinSimilarity,
        ragSourceFilter,
        setRagSourceFilter,
        addCustomRagDoc,
        deleteCustomRagDoc,
        toggleRagDoc,
        availableModels,
        isIndexing,
    } = useOllamaStore();

    const [activeTab, setActiveTab] = useState<"sources" | "add" | "test" | "config">("sources");

    // Add Doc State
    const [docTitle, setDocTitle] = useState("");
    const [docContent, setDocContent] = useState("");
    const [docType, setDocType] = useState<"job_description" | "custom_doc">("job_description");
    const [isSaving, setIsSaving] = useState(false);

    // Test Search State
    const [testQuery, setTestQuery] = useState("");
    const [testResults, setTestResults] = useState<RetrievedChunk[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    if (!isRagModalOpen) return null;

    const handleAddDocument = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!docTitle.trim() || !docContent.trim() || isSaving) return;

        setIsSaving(true);
        await addCustomRagDoc(docTitle.trim(), docContent.trim(), docType);
        setDocTitle("");
        setDocContent("");
        setIsSaving(false);
        setActiveTab("sources");
    };

    const handleRunTestSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!testQuery.trim() || isSearching) return;

        setIsSearching(true);
        const results = await ragEngine.retrieve(testQuery.trim(), {
            topK: ragTopK,
            minSimilarity: ragMinSimilarity,
            sourceTypes: ragSourceFilter === "all" ? undefined : [ragSourceFilter],
        });
        setTestResults(results);
        setIsSearching(false);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white rounded-3xl shadow-2xl border border-gray-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-slate-900 text-white">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-lg font-bold shadow-xs">
                            📚
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm sm:text-base font-bold">RAG Knowledge Base & Index</h3>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ragEnabled ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-gray-700 text-gray-400"}`}>
                                    {ragEnabled ? "⚡ RAG Active" : "Disabled"}
                                </span>
                            </div>
                            <p className="text-xs text-gray-400 font-mono">
                                {ragChunksCount} semantic chunks indexed across {ragDocuments.length} knowledge sources
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsRagModalOpen(false)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-slate-800 cursor-pointer font-bold"
                    >
                        ✕
                    </button>
                </div>

                {/* Tab Navigation */}
                <div className="flex items-center gap-1 px-6 pt-3 border-b border-gray-200 bg-gray-50 text-xs font-semibold text-gray-600 overflow-x-auto">
                    <button
                        type="button"
                        onClick={() => setActiveTab("sources")}
                        className={`px-3.5 py-2.5 rounded-t-xl transition-colors cursor-pointer flex items-center gap-1.5 ${
                            activeTab === "sources"
                                ? "bg-white text-indigo-600 border-t-2 border-indigo-600 font-bold shadow-2xs"
                                : "hover:text-gray-900"
                        }`}
                    >
                        <span>📂 Indexed Sources</span>
                        <span className="px-1.5 py-0.2 bg-gray-200 text-gray-700 rounded-full text-[10px]">
                            {ragDocuments.length}
                        </span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("add")}
                        className={`px-3.5 py-2.5 rounded-t-xl transition-colors cursor-pointer flex items-center gap-1.5 ${
                            activeTab === "add"
                                ? "bg-white text-indigo-600 border-t-2 border-indigo-600 font-bold shadow-2xs"
                                : "hover:text-gray-900"
                        }`}
                    >
                        <span>➕ Add Job / Document</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("test")}
                        className={`px-3.5 py-2.5 rounded-t-xl transition-colors cursor-pointer flex items-center gap-1.5 ${
                            activeTab === "test"
                                ? "bg-white text-indigo-600 border-t-2 border-indigo-600 font-bold shadow-2xs"
                                : "hover:text-gray-900"
                        }`}
                    >
                        <span>🔍 Retrieval Playground</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("config")}
                        className={`px-3.5 py-2.5 rounded-t-xl transition-colors cursor-pointer flex items-center gap-1.5 ${
                            activeTab === "config"
                                ? "bg-white text-indigo-600 border-t-2 border-indigo-600 font-bold shadow-2xs"
                                : "hover:text-gray-900"
                        }`}
                    >
                        <span>⚙️ RAG Settings</span>
                    </button>
                </div>

                {/* Tab Content */}
                <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs">
                    {/* 1. SOURCES TAB */}
                    {activeTab === "sources" && (
                        <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-indigo-50/60 rounded-2xl border border-indigo-100">
                                <div>
                                    <h4 className="font-bold text-indigo-950 text-xs">Dynamic RAG Vector Store</h4>
                                    <p className="text-[11px] text-indigo-700">
                                        Documents are split into semantic chunks and embedded for instant similarity retrieval.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-bold text-gray-600">Master RAG:</span>
                                    <button
                                        type="button"
                                        onClick={() => setRagEnabled(!ragEnabled)}
                                        className={`px-3 py-1 rounded-full font-bold text-xs cursor-pointer transition-colors ${
                                            ragEnabled ? "bg-indigo-600 text-white" : "bg-gray-300 text-gray-700"
                                        }`}
                                    >
                                        {ragEnabled ? "Enabled ✓" : "Disabled"}
                                    </button>
                                </div>
                            </div>

                            {isIndexing && (
                                <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 text-amber-900 flex items-center gap-2 animate-pulse">
                                    <span>⏳</span>
                                    <span>Vectorizing and indexing documents...</span>
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-2.5">
                                {ragDocuments.map((doc) => {
                                    const isCustom = doc.sourceType === "job_description" || doc.sourceType === "custom_doc";
                                    const isKB = doc.sourceType === "ats_knowledge";
                                    const isBuilder = doc.sourceType === "builder_resume";

                                    return (
                                        <div
                                            key={doc.id}
                                            className={`p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                                                doc.enabled ? "bg-white border-gray-200 shadow-2xs" : "bg-gray-50 border-gray-200 opacity-60"
                                            }`}
                                        >
                                            <div className="flex items-start gap-3 min-w-0 flex-1">
                                                <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 text-sm">
                                                    {isBuilder ? "📄" : isKB ? "📖" : isCustom ? "🎯" : "📊"}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="font-bold text-gray-900 truncate">{doc.title}</span>
                                                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full text-[10px] font-semibold uppercase">
                                                            {doc.sourceType.replace("_", " ")}
                                                        </span>
                                                        <span className="text-[10px] font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                                            {doc.chunkCount} chunks
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] text-gray-500 line-clamp-2 mt-1 leading-relaxed">
                                                        {doc.content.slice(0, 180)}...
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                <label className="flex items-center gap-1 cursor-pointer" title="Enable/Disable in search">
                                                    <input
                                                        type="checkbox"
                                                        checked={doc.enabled}
                                                        onChange={(e) => toggleRagDoc(doc.id, e.target.checked)}
                                                        className="accent-indigo-600 rounded cursor-pointer"
                                                    />
                                                </label>
                                                {isCustom && (
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteCustomRagDoc(doc.id)}
                                                        className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded-lg cursor-pointer"
                                                        title="Delete Document"
                                                    >
                                                        🗑️
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* 2. ADD JOB / DOCUMENT TAB */}
                    {activeTab === "add" && (
                        <form onSubmit={handleAddDocument} className="space-y-4">
                            <div>
                                <h4 className="font-bold text-gray-900 text-sm">Index Custom Job Description or Knowledge</h4>
                                <p className="text-[11px] text-gray-500">
                                    Paste a target job posting, interview prep notes, or company requirements. The RAG engine will chunk and index it for vector retrieval.
                                </p>
                            </div>

                            <div className="space-y-1">
                                <label className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">Document Type</label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setDocType("job_description")}
                                        className={`flex-1 py-2 rounded-xl font-semibold border cursor-pointer ${
                                            docType === "job_description"
                                                ? "bg-indigo-50 border-indigo-600 text-indigo-900"
                                                : "bg-gray-50 border-gray-200 text-gray-600"
                                        }`}
                                    >
                                        🎯 Target Job Description
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDocType("custom_doc")}
                                        className={`flex-1 py-2 rounded-xl font-semibold border cursor-pointer ${
                                            docType === "custom_doc"
                                                ? "bg-indigo-50 border-indigo-600 text-indigo-900"
                                                : "bg-gray-50 border-gray-200 text-gray-600"
                                        }`}
                                    >
                                        📝 Custom Guide / Notes
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">Title</label>
                                <input
                                    type="text"
                                    value={docTitle}
                                    onChange={(e) => setDocTitle(e.target.value)}
                                    placeholder="e.g. Senior Frontend Engineer @ Stripe or System Design Notes"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-indigo-500 bg-gray-50 text-xs"
                                    required
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">Content / Text</label>
                                <textarea
                                    value={docContent}
                                    onChange={(e) => setDocContent(e.target.value)}
                                    rows={8}
                                    placeholder="Paste the full job description text or document content here..."
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-indigo-500 bg-gray-50 text-xs leading-relaxed font-mono resize-y"
                                    required
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("sources")}
                                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-semibold cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!docTitle.trim() || !docContent.trim() || isSaving}
                                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-50 shadow-sm"
                                >
                                    {isSaving ? "Vectorizing..." : "⚡ Index into Vector Store"}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* 3. TEST RETRIEVAL PLAYGROUND */}
                    {activeTab === "test" && (
                        <div className="space-y-4">
                            <div>
                                <h4 className="font-bold text-gray-900 text-sm">Semantic Retrieval Sandbox</h4>
                                <p className="text-[11px] text-gray-500">
                                    Test queries against the vector store to preview matching chunks and similarity confidence scores.
                                </p>
                            </div>

                            <form onSubmit={handleRunTestSearch} className="flex gap-2">
                                <input
                                    type="text"
                                    value={testQuery}
                                    onChange={(e) => setTestQuery(e.target.value)}
                                    placeholder="e.g. What are the missing React keywords? or Google XYZ bullet formula"
                                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-300 focus:outline-indigo-500 bg-gray-50 text-xs"
                                />
                                <button
                                    type="submit"
                                    disabled={!testQuery.trim() || isSearching}
                                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer disabled:opacity-50"
                                >
                                    {isSearching ? "Searching..." : "🔍 Search"}
                                </button>
                            </form>

                            {testResults.length > 0 && (
                                <div className="space-y-3 pt-2">
                                    <div className="flex items-center justify-between text-[11px] font-bold text-gray-500 uppercase">
                                        <span>Retrieved Chunks ({testResults.length})</span>
                                        <span>Hybrid Score</span>
                                    </div>
                                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                                        {testResults.map((res, i) => {
                                            const matchPct = Math.round(res.similarity * 100);
                                            return (
                                                <div key={i} className="p-3 bg-gray-50 rounded-2xl border border-gray-200 space-y-1.5">
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-bold text-gray-900 text-xs truncate max-w-[80%]">
                                                            #{i + 1} {res.chunk.sourceTitle}
                                                        </span>
                                                        <span className="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-indigo-100 text-indigo-800">
                                                            {matchPct}% Match
                                                        </span>
                                                    </div>
                                                    <p className="text-[11px] text-gray-700 whitespace-pre-wrap font-mono bg-white p-2.5 rounded-xl border border-gray-100 leading-relaxed">
                                                        {res.chunk.content}
                                                    </p>
                                                    <div className="flex items-center gap-3 text-[10px] text-gray-400 font-mono">
                                                        <span>Vector: {(res.vectorScore * 100).toFixed(1)}%</span>
                                                        <span>BM25 Keyword: {(res.keywordScore * 100).toFixed(1)}%</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* 4. RAG SETTINGS TAB */}
                    {activeTab === "config" && (
                        <div className="space-y-5">
                            {/* Embedding Engine */}
                            <div className="space-y-2">
                                <label className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">Embedding Engine</label>
                                <select
                                    value={ragEmbeddingModel}
                                    onChange={(e) => setRagEmbeddingModel(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-gray-50 text-xs font-semibold focus:outline-indigo-500 cursor-pointer"
                                >
                                    <option value="auto">✨ Auto Hybrid Dense Vectorizer (Zero-latency & Offline Ready)</option>
                                    {availableModels.map((m) => (
                                        <option key={m.name} value={m.name}>
                                            Ollama Model: {m.name}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-[11px] text-gray-500">
                                    The Auto Hybrid Vectorizer combines sublinear TF-IDF, N-gram feature hashing, and BM25 ranking for instantaneous local retrieval.
                                </p>
                            </div>

                            {/* Top-K Chunks */}
                            <div className="space-y-1">
                                <div className="flex justify-between font-bold text-gray-700 uppercase tracking-wider text-[10px]">
                                    <span>Top-K Retrieved Context Chunks</span>
                                    <span className="font-mono text-indigo-600 font-bold">{ragTopK} Chunks</span>
                                </div>
                                <input
                                    type="range"
                                    min="1"
                                    max="8"
                                    step="1"
                                    value={ragTopK}
                                    onChange={(e) => setRagTopK(parseInt(e.target.value, 10))}
                                    className="w-full accent-indigo-600 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-gray-400">
                                    <span>1 (Focused)</span>
                                    <span>4 (Balanced)</span>
                                    <span>8 (Deep Context)</span>
                                </div>
                            </div>

                            {/* Min Similarity Threshold */}
                            <div className="space-y-1">
                                <div className="flex justify-between font-bold text-gray-700 uppercase tracking-wider text-[10px]">
                                    <span>Minimum Similarity Threshold</span>
                                    <span className="font-mono text-indigo-600 font-bold">{Math.round(ragMinSimilarity * 100)}%</span>
                                </div>
                                <input
                                    type="range"
                                    min="0.05"
                                    max="0.60"
                                    step="0.05"
                                    value={ragMinSimilarity}
                                    onChange={(e) => setRagMinSimilarity(parseFloat(e.target.value))}
                                    className="w-full accent-indigo-600 cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-gray-400">
                                    <span>5% (Broad Recall)</span>
                                    <span>20% (Default)</span>
                                    <span>60% (Strict Match)</span>
                                </div>
                            </div>

                            {/* Source Filter */}
                            <div className="space-y-1.5">
                                <label className="font-bold text-gray-700 uppercase tracking-wider text-[10px]">Active Knowledge Filter</label>
                                <select
                                    value={ragSourceFilter}
                                    onChange={(e) => setRagSourceFilter(e.target.value)}
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 bg-gray-50 text-xs font-semibold focus:outline-indigo-500 cursor-pointer"
                                >
                                    <option value="all">All Knowledge Sources (Resume + ATS Base + Job Descriptions)</option>
                                    <option value="builder_resume">Active Builder Resume Only</option>
                                    <option value="ats_knowledge">ATS Knowledge Base Only</option>
                                    <option value="job_description">Job Descriptions Only</option>
                                    <option value="uploaded_resume">Uploaded Resume Scans Only</option>
                                </select>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[11px] text-gray-500 font-mono">
                        Vector Engine: <strong className="text-indigo-600">{ragEmbeddingModel === "auto" ? "Hybrid Dense/BM25" : ragEmbeddingModel}</strong>
                    </span>
                    <button
                        type="button"
                        onClick={() => setIsRagModalOpen(false)}
                        className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
};
