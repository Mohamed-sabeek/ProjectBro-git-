import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
    return (
        <footer className="w-full text-center text-gray-500 text-sm mt-16 py-6 border-t border-gray-800 bg-[#0a0a0a]">
            <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
                <p>© 2026 ProjectBro. All rights reserved.</p>
                <div className="flex gap-6">
                    <Link to="/about" className="hover:text-purple-400 transition-colors">About</Link>
                    <Link to="/privacy" className="hover:text-purple-400 transition-colors">Privacy</Link>
                    <Link to="/faq" className="hover:text-purple-400 transition-colors">FAQ</Link>
                    <a href="mailto:safeeofficial1730@gmail.com" className="hover:text-purple-400 transition-colors">Contact</a>
                </div>
            </div>
        </footer>
    );
}
