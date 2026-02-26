import React from 'react';
import { Shield, Lock, Eye, FileText, AlertTriangle, Mail, MessageCircle, Database, HelpCircle, HardDrive, Users } from 'lucide-react';

export default function Privacy() {
    return (
        <main className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-12">
                {/* SECTION 1 – Hero */}
                <section className="text-center space-y-6">
                    <h1 className="text-4xl md:text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight">
                        Privacy Policy & Terms of Use
                    </h1>
                    <p className="text-sm text-gray-400 font-medium uppercase tracking-widest">Last Updated: February 25, 2026</p>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
                        At ProjectBro, we are committed to protecting your data and providing a transparent environment for academic resource sharing.
                    </p>
                </section>

                {/* SECTION 2 – Information We Collect */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <FileText className="w-7 h-7 text-purple-400" /> Information Collection
                    </h2>
                    <div className="space-y-4">
                        <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                            <li><span className="font-semibold text-white">Account Data:</span> We collect your name and email address during registration.</li>
                            <li><span className="font-semibold text-white">Usage Metrics:</span> We track project views and download activity for security and statistics.</li>
                            <li><span className="font-semibold text-white">Authentication:</span> Authentication credentials are securely managed through Google Firebase Authentication services.</li>
                            <li><span className="font-semibold text-white">Submission Data:</span> When you submit a project, we collect project files (ZIP), screenshots, metadata (title, description, tech stack), and your associated account email for moderation and communication purposes.</li>
                        </ul>
                        <p className="text-gray-400 text-sm italic">
                            Tracking & Cookies: We only use essential technical cookies required for platform functionality and session management. We do not use third-party advertising or tracking cookies.
                        </p>
                    </div>
                </section>

                {/* SECTION 3 – Security & Infrastructure */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Shield className="w-7 h-7 text-green-400" /> Infrastructure & Security
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-4">
                        Our platform is built on professional cloud infrastructure to ensure your data is handled with the highest standards of safety.
                    </p>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li><span className="font-semibold text-white">Google Cloud:</span> All data is hosted on secure Google Cloud and Firebase servers.</li>
                        <li><span className="font-semibold text-white">Encryption:</span> Data transmission is protected via end-to-end HTTPS/TLS encryption.</li>
                        <li><span className="font-semibold text-white">Access Control:</span> Granular role-based security rules prevent unauthorized backend access.</li>
                        <li><span className="font-semibold text-white">No Data Selling:</span> We never sell or share your personal information with third parties.</li>
                    </ul>
                </section>

                {/* NEW SECTION: User-Generated Content & Moderation */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Users className="w-7 h-7 text-blue-400" /> User-Generated Content & Moderation
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-4">
                        To maintain a high-quality academic environment, all user-contributed content is subjected to administrative oversight.
                    </p>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li>Users may upload project source code and visual demonstrations (screenshots).</li>
                        <li>All submissions are manually reviewed for technical accuracy and platform compliance.</li>
                        <li>Approval confirms a submission has passed review, but does not guarantee public publication.</li>
                        <li>Rejected submissions may be retained for security auditing and to prevent resubmission of malicious content.</li>
                        <li>Your account email is never displayed publicly but is accessible to authorized administrators for moderation tracking.</li>
                    </ul>
                </section>

                {/* SECTION 4 – Data Retention */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Database className="w-7 h-7 text-blue-400" /> Data Retention
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-4">
                        We believe in data minimization and only hold what is necessary for platform operations.
                    </p>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li><span className="font-semibold text-white">Active Accounts:</span> Your personal data is retained as long as your account remains active.</li>
                        <li><span className="font-semibold text-white">Security Logs:</span> System logs are retained temporarily for security auditing and abuse prevention.</li>
                        <li><span className="font-semibold text-white">Project Submissions:</span> Submitted files and related metadata may be retained for moderation, security, and audit purposes, even if not published.</li>
                        <li><span className="font-semibold text-white">Deletion:</span> All personal records are permanently deleted upon a verified account removal request.</li>
                    </ul>
                </section>

                {/* SECTION 5 – Your Rights */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <HelpCircle className="w-7 h-7 text-yellow-400" /> Your Rights
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-4">
                        You maintain full control over your personal information on ProjectBro.
                    </p>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li>You have the right to access the personal data we hold about you.</li>
                        <li>You have the right to request corrections to any inaccurate information.</li>
                        <li>You have the right to request the permanent deletion of your account and data.</li>
                        <li>Contact our support advisory team for any data-related concerns or requests.</li>
                    </ul>
                </section>

                {/* SECTION 6 – Limitation of Liability */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-orange-500/20 hover:border-orange-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <AlertTriangle className="w-7 h-7 text-orange-400" /> Limitation of Liability
                    </h2>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li>The projects provided are intended strictly for educational and reference purposes.</li>
                        <li>ProjectBro is not liable for any misuse, academic plagiarism, or deployment-related risks.</li>
                        <li>Users are responsible for compliance with their institutional academic rules.</li>
                        <li>We reserve the right to approve, reject, remove, or modify any user-submitted content at our discretion.</li>
                        <li>We do not guarantee the absolute accuracy or error-free nature of all community-contributed code.</li>
                    </ul>
                </section>

                {/* SECTION 7 – Prohibited Activities */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-red-500/20 hover:border-red-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Lock className="w-7 h-7 text-red-400" /> Prohibited Activities
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-3">
                        To maintain platform integrity, the following actions will lead to a permanent account ban:
                    </p>
                    <ul className="space-y-2 text-gray-300 list-disc list-inside">
                        <li>Automated scraping or bulk extraction of platform data.</li>
                        <li>Attempts to compromise the security or authentication layer.</li>
                        <li>Unauthorized distribution of direct project download links.</li>
                    </ul>
                </section>

                {/* SECTION 8 – Contact */}
                <section className="text-center bg-gradient-to-r from-purple-900/40 to-blue-900/40 rounded-2xl p-10 border border-white/10 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 transition duration-500"></div>
                    <h2 className="text-3xl font-bold text-white mb-4 relative z-10 flex justify-center items-center gap-3">
                        <Mail className="w-8 h-8 text-purple-300" /> Contact & Support
                    </h2>
                    <p className="text-gray-300 text-lg mb-6 relative z-10">
                        For institutional inquiries or privacy-related requests, please contact our relations team.
                    </p>
                    <div className="flex flex-col items-center gap-8 mt-4">
                        <a href="mailto:projectbro.web@gmail.com" className="relative z-10 text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 hover:opacity-80 transition duration-300">
                            projectbro.web@gmail.com
                        </a>

                        <div className="flex flex-col items-center gap-6 w-full">
                            <div className="flex flex-col items-center gap-1">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Primary Advisory</span>
                                <a href="https://wa.me/916383028607?text=Hi%20ProjectBro%20Support" target="_blank" rel="noopener noreferrer" className="relative z-10 flex items-center gap-2 text-xl font-bold text-green-400 hover:text-green-300 transition duration-300">
                                    <MessageCircle className="w-6 h-6" /> +91 63830 28607
                                </a>
                            </div>

                            <div className="flex flex-col items-center gap-1">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Secondary Advisory</span>
                                <a href="https://wa.me/919345821590?text=Hi%20ProjectBro%20Support" target="_blank" rel="noopener noreferrer" className="relative z-10 flex items-center gap-2 text-xl font-bold text-green-400 hover:text-green-300 transition duration-300">
                                    <MessageCircle className="w-6 h-6" /> +91 93458 21590
                                </a>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
