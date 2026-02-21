import React from 'react';
import { Shield, Lock, Eye, FileText, AlertTriangle, Mail, MessageCircle } from 'lucide-react';

export default function Privacy() {
    return (
        <div className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-12">
                {/* SECTION 1 – Hero */}
                <section className="text-center space-y-6">
                    <h1 className="text-4xl md:text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight">
                        Privacy Policy & Terms
                    </h1>
                    <p className="text-sm text-gray-400 font-medium">Last Updated: February 18, 2026</p>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
                        Your privacy and security are our top priorities. Please read our terms carefully.
                    </p>
                </section>

                {/* SECTION 2 – Information We Collect */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <FileText className="w-7 h-7 text-purple-400" /> Information We Collect
                    </h2>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li><span className="font-semibold text-white">Account Information:</span> Name, Email address.</li>
                        <li><span className="font-semibold text-white">Usage Data:</span> Download activity, project views, and interactions.</li>
                        <li><span className="font-semibold text-white">Authentication Data:</span> Secure login credentials managed via Firebase.</li>
                    </ul>
                </section>

                {/* SECTION 3 – How We Use Your Information */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Eye className="w-7 h-7 text-blue-400" /> How We Use Your Information
                    </h2>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li>To provide secure authentication and access control.</li>
                        <li>To track project downloads and limit unauthorized access.</li>
                        <li>We retain user data only as long as necessary to provide and improve our platform services.</li>
                        <li>To improve the platform experience and fix issues.</li>
                        <li>To communicate important updates regarding your account.</li>
                    </ul>
                </section>

                {/* SECTION 4 – Firebase Usage */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Shield className="w-7 h-7 text-green-400" /> Security & Firebase Usage
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed">
                        We use <span className="text-yellow-400 font-semibold">Google Firebase (Authentication & Firestore)</span> for secure authentication and data storage.
                        All sensitive data is encrypted and securely managed by Google's infrastructure.
                        We do not sell or share your personal data with third parties.
                    </p>
                </section>

                {/* SECTION 5 – User Responsibilities */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Lock className="w-7 h-7 text-orange-400" /> User Responsibilities
                    </h2>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li>Do not redistribute downloaded projects as your own.</li>
                        <li>Do not use the platform for any illegal activities.</li>
                        <li>Keep your login credentials secure.</li>
                        <li>Respect the intellectual property rights of project creators.</li>
                    </ul>
                </section>

                {/* SECTION 5.5 – Account Deletion */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Lock className="w-7 h-7 text-red-500" /> Account Deletion
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed">
                        Users may request account deletion by contacting our support team via email or WhatsApp.
                    </p>
                </section>

                {/* SECTION 6 – Prohibited Activities */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-red-500/20 hover:border-red-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <AlertTriangle className="w-7 h-7 text-red-400" /> Prohibited Activities
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-3">
                        Users found engaging in the following will have their accounts permanently banned:
                    </p>
                    <ul className="space-y-2 text-gray-300 list-disc list-inside">
                        <li>Scraping data or assets from the platform.</li>
                        <li>Attempting to bypass security or authentication measures.</li>
                        <li>Publicly sharing direct download links.</li>
                    </ul>
                </section>

                {/* SECTION 7 – Contact */}
                <section className="text-center bg-gradient-to-r from-purple-900/40 to-blue-900/40 rounded-2xl p-10 border border-white/10 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 transition duration-500"></div>
                    <h2 className="text-3xl font-bold text-white mb-4 relative z-10 flex justify-center items-center gap-3">
                        <Mail className="w-8 h-8 text-purple-300" /> Contact Us
                    </h2>
                    <p className="text-gray-300 text-lg mb-6 relative z-10">
                        For privacy-related inquiries, contact us at:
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
