import React from 'react';
import { Rocket, Users, Sparkles, Mail, CheckCircle, Zap, Shield, Download, Folder, Monitor, MessageCircle } from 'lucide-react';

export default function About() {
    return (
        <div className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-12">
                {/* SECTION 1 – Hero */}
                <section className="text-center space-y-6">
                    <h1 className="text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight">
                        About ProjectBro
                    </h1>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
                        ProjectBro helps students and developers discover, explore, and download ready-to-use academic and practical projects.
                    </p>
                    <p className="text-sm text-gray-500 font-medium mt-2">
                        Built with secure Firebase infrastructure and structured academic project standards.
                    </p>
                </section>

                {/* SECTION 2 – Mission */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
                        <Rocket className="w-8 h-8 text-purple-400" /> Our Mission
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed">
                        Our mission is to simplify project discovery for students by providing structured, ready-to-use project resources with clear descriptions, screenshots, and downloadable source code.
                    </p>
                </section>

                {/* SECTION 2.5 – Why Choose ProjectBro? */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <CheckCircle className="w-8 h-8 text-yellow-400" /> Why Choose ProjectBro?
                    </h2>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            "Secure authentication system",
                            "Verified downloadable project files",
                            "Structured and categorized listings",
                            "Continuous improvements and updates"
                        ].map((item, index) => (
                            <li key={index} className="flex items-center gap-3 text-gray-300 bg-white/5 p-4 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                                <span className="w-2 h-2 bg-yellow-400 rounded-full flex-shrink-0"></span>
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* SECTION 3 – Who It's For */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <Users className="w-8 h-8 text-blue-400" /> Who Is ProjectBro For?
                    </h2>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            "College students looking for academic projects",
                            "Beginners learning web development",
                            "Developers exploring sample implementations",
                            "Anyone seeking structured project references"
                        ].map((item, index) => (
                            <li key={index} className="flex items-center gap-3 text-gray-300 bg-white/5 p-4 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                                <CheckCircle className="w-5 h-5 text-purple-400 flex-shrink-0" />
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* SECTION 4 – Key Features */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <Sparkles className="w-8 h-8 text-green-400" /> Key Features
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[
                            { icon: Shield, text: "Secure user authentication" },
                            { icon: CheckCircle, text: "Verified email-based download system" },
                            { icon: Folder, text: "Organized project categories" },
                            { icon: Monitor, text: "Admin-managed project uploads" },
                            { icon: Download, text: "Download tracking and user dashboard" }
                        ].map((feature, index) => (
                            <div key={index} className="flex items-center gap-3 text-gray-300 p-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition">
                                <feature.icon className="w-5 h-5 text-green-400 flex-shrink-0" />
                                <span>{feature.text}</span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* SECTION 5 – Contact */}
                <section className="text-center bg-gradient-to-r from-purple-900/40 to-blue-900/40 rounded-2xl p-10 border border-white/10 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 transition duration-500"></div>
                    <h2 className="text-3xl font-bold text-white mb-4 relative z-10 flex justify-center items-center gap-3">
                        <Mail className="w-8 h-8 text-purple-300" /> Contact Us
                    </h2>
                    <p className="text-gray-300 text-lg mb-6 relative z-10">
                        For support or inquiries, contact us at:
                    </p>
                    <div className="flex flex-col items-center gap-8 mt-4">
                        <a href="mailto:safeeofficial1730@gmail.com" className="relative z-10 text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 hover:opacity-80 transition duration-300">
                            safeeofficial1730@gmail.com
                        </a>

                        <div className="flex flex-col items-center gap-6 w-full">
                            <div className="flex flex-col items-center gap-1">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Primary Support</span>
                                <a href="https://wa.me/916383028607?text=Hi%20ProjectBro%20Support" target="_blank" rel="noopener noreferrer" className="relative z-10 flex items-center gap-2 text-xl font-bold text-green-400 hover:text-green-300 transition duration-300">
                                    <MessageCircle className="w-6 h-6" /> +91 63830 28607
                                </a>
                            </div>

                            <div className="flex flex-col items-center gap-1">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Secondary Support</span>
                                <a href="https://wa.me/919345821590?text=Hi%20ProjectBro%20Support" target="_blank" rel="noopener noreferrer" className="relative z-10 flex items-center gap-2 text-xl font-bold text-green-400 hover:text-green-300 transition duration-300">
                                    <MessageCircle className="w-6 h-6" /> +91 93458 21590
                                </a>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
