import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Home } from 'lucide-react';

export default function NotFound() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center bg-[#0a0a0a]">
            {/* Background Glow */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] -z-10 opacity-50 pointer-events-none"></div>

            <div className="space-y-6 max-w-lg animate-in fade-in zoom-in duration-500">
                <div className="flex justify-center">
                    <div className="bg-purple-500/10 p-4 rounded-full border border-purple-500/20">
                        <AlertCircle className="w-16 h-16 text-purple-400" />
                    </div>
                </div>

                <h1 className="text-7xl md:text-9xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg">
                    404
                </h1>

                <div className="space-y-2">
                    <h2 className="text-3xl md:text-4xl font-bold text-white">
                        Page Not Found
                    </h2>
                    <p className="text-gray-400 text-lg">
                        The resource you're looking for might have been moved, deleted, or never existed in the first place.
                    </p>
                </div>

                <div className="pt-8">
                    <button
                        onClick={() => navigate("/")}
                        className="group flex items-center justify-center gap-2 mx-auto bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white font-bold py-4 px-10 rounded-2xl shadow-[0_0_20px_rgba(139,92,246,0.2)] hover:shadow-[0_0_30px_rgba(139,92,246,0.4)] transition-all duration-300 transform hover:-translate-y-1"
                    >
                        <Home className="w-5 h-5 transition-transform group-hover:scale-110" />
                        Go Back Home
                    </button>
                </div>
            </div>
        </div>
    );
}
