import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { usePuterStore } from "~/lib/puter";

export const meta = () => [
    { title: "SkillLens | Sign In" },
    { name: "description", content: "Sign in with Puter to access AI resume building, ATS evaluation, and career insights." }
];

export default function Auth() {
    const { isLoading, auth } = usePuterStore();
    const location = useLocation();
    const navigate = useNavigate();
    const next = location.search.split("next=")[1] || "/";

    useEffect(() => {
        if (auth.isAuthenticated) {
            navigate(next);
        }
    }, [auth.isAuthenticated, next, navigate]);

    return (
        <main className="min-h-screen bg-[url('/images/bg-auth.svg')] bg-cover bg-center flex flex-col justify-center items-center p-4 sm:p-6 relative pt-0">
            {/* Ambient decorative blur */}
            <div className="absolute inset-0 bg-slate-900/5 backdrop-blur-[1px] pointer-events-none" />

            <div className="relative z-10 w-full max-w-md mx-auto">
                {/* Brand Header */}
                <div className="text-center mb-6">
                    <Link to="/" className="inline-flex items-center gap-2 group">
                        <span className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white text-xl shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
                            ✨
                        </span>
                        <span className="text-3xl font-extrabold text-gradient tracking-tight">SkillLens</span>
                    </Link>
                    <p className="text-xs font-medium text-gray-500 mt-1">AI-Powered Resume Builder & ATS Intelligence</p>
                </div>

                {/* Login Card with Gradient Border */}
                <div className="gradient-border shadow-2xl rounded-3xl p-1 bg-gradient-to-b from-indigo-200/60 via-purple-100/40 to-indigo-100/60">
                    <section className="bg-white/95 backdrop-blur-xl rounded-[22px] p-6 sm:p-8 text-center flex flex-col gap-6 shadow-sm relative overflow-hidden">
                        {/* Top subtle highlight */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

                        <div className="space-y-2 pt-2">
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight leading-snug">
                                {auth.isAuthenticated ? "Welcome Back!" : "Get Started"}
                            </h1>
                            <p className="text-xs sm:text-sm text-gray-500 max-w-sm mx-auto leading-relaxed">
                                {auth.isAuthenticated
                                    ? `Signed in as ${auth.user?.username || "Authenticated User"}`
                                    : "Sign in with Puter to save resumes, get AI ATS scores, and access the Career Studio."}
                            </p>
                        </div>

                        {/* Feature Badges */}
                        <div className="space-y-2.5 text-left bg-indigo-50/50 border border-indigo-100/80 rounded-2xl p-4">
                            <div className="flex items-center gap-2.5 text-xs text-gray-700">
                                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[11px] shrink-0 font-bold">✓</span>
                                <span className="font-medium">Instant ATS scoring & smart optimization</span>
                            </div>
                            <div className="flex items-center gap-2.5 text-xs text-gray-700">
                                <span className="w-5 h-5 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-[11px] shrink-0 font-bold">✓</span>
                                <span className="font-medium">5 Professional ATS-ready resume layouts</span>
                            </div>
                            <div className="flex items-center gap-2.5 text-xs text-gray-700">
                                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[11px] shrink-0 font-bold">✓</span>
                                <span className="font-medium">Private, serverless cloud storage via Puter</span>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="space-y-3 pt-1">
                            {isLoading ? (
                                <button
                                    className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-sm shadow-md cursor-not-allowed opacity-80"
                                    disabled
                                >
                                    <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                                    </svg>
                                    <span>Connecting to Puter...</span>
                                </button>
                            ) : auth.isAuthenticated ? (
                                <div className="flex flex-col gap-2">
                                    <button
                                        onClick={() => navigate(next)}
                                        className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-sm shadow-md shadow-indigo-500/25 hover:shadow-lg transition-all cursor-pointer"
                                    >
                                        <span>Continue to Dashboard</span>
                                        <span>→</span>
                                    </button>
                                    <button
                                        onClick={auth.signOut}
                                        className="w-full py-2.5 px-4 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium text-xs transition-colors cursor-pointer"
                                    >
                                        Sign Out
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={auth.signIn}
                                    className="w-full flex items-center justify-center gap-3 py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-sm sm:text-base shadow-lg shadow-indigo-500/25 hover:shadow-xl hover:shadow-indigo-500/35 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer group"
                                >
                                    {/* Cloud / Puter Icon */}
                                    <svg className="w-5 h-5 text-indigo-200 group-hover:text-white transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
                                    </svg>
                                    <span>Log In with Puter</span>
                                    <span className="text-indigo-200 group-hover:translate-x-1 transition-transform">→</span>
                                </button>
                            )}
                        </div>

                        {/* Security / Privacy reassurance */}
                        <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
                            <svg className="w-3.5 h-3.5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                            <span>Free & secure • Powered by Puter Cloud OS</span>
                        </div>
                    </section>
                </div>

                {/* Return to Home link */}
                <div className="text-center mt-6">
                    <Link
                        to="/"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-indigo-600 transition-colors"
                    >
                        <span>←</span>
                        <span>Return to SkillLens Home</span>
                    </Link>
                </div>
            </div>
        </main>
    );
}