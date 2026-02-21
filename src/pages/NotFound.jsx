import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function NotFound() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
            <h1 className="text-6xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 mb-6 drop-shadow-lg">
                404
            </h1>
            <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
                Page Not Found
            </h2>
            <p className="text-gray-400 text-lg mb-8 max-w-md mx-auto">
                The page you are looking for does not exist. It might have been moved or deleted.
            </p>
            <button
                onClick={() => navigate("/")}
                className="bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold py-3 px-8 rounded-xl shadow-lg hover:shadow-purple-500/30 transform hover:-translate-y-1 transition duration-300"
            >
                Go Back Home
            </button>
        </div>
    );
}
