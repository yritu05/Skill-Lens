import React from 'react'
import {Link} from "react-router";

const Navbar = () => {
    return (
        <nav className="navbar">
            <Link to="/" className="flex items-center gap-2">
                <p className="text-2xl font-bold text-gradient">SkillLens</p>
            </Link>
            <div className="flex items-center gap-2.5 sm:gap-3">
                <Link
                    to="/assistant"
                    className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs md:text-sm font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-full border border-purple-200 shadow-2xs transition-all"
                >
                    <span>🤖 AI Assistant</span>
                </Link>
                <Link
                    to="/builder"
                    className="flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs md:text-sm font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-full border border-indigo-200 shadow-2xs transition-all"
                >
                    <span>✨ Build Resume</span>
                </Link>
                <Link to="/upload" className="primary-button w-fit text-xs md:text-sm font-semibold">
                    Upload Resume
                </Link>
            </div>
        </nav>
    )
}
export default Navbar
