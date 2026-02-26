import React from 'react';
import { Rocket, Users, Sparkles, Mail, CheckCircle, Zap, Shield, Download, Folder, Monitor, MessageCircle, Lock } from 'lucide-react';

export default function About() {
    return (
        <main className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-12">
                {/* SECTION 1 – Hero */}
                <section className="text-center space-y-6">
                    <h1 className="text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight text-center">
                        A Secure Hub for Academic Projects
                    </h1>
                    <p className="text-sm text-gray-400 uppercase tracking-widest text-center mt-2">
                        Last Updated: February 2026
                    </p>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed text-center">
                        ProjectBro is a dedicated platform for students and developers to access high-quality, verified project source code and documentation.
                    </p>

                    {/* New Core Explanation Paragraph */}
                    <div className="max-w-3xl mx-auto bg-white/5 border border-white/10 p-6 rounded-2xl text-left">
                        <p className="text-gray-300 leading-relaxed">
                            On ProjectBro, you can browse structured project categories, view live screenshots, and download full source code once your email is verified. Unlike public file-sharing sites, every project here is reviewed for quality and integrity. We ensure that you get ready-to-use resources that follow standard academic and technical requirements, helping you learn faster and build better.
                        </p>
                    </div>

                    <p className="text-sm text-gray-500 font-medium mt-2 uppercase tracking-widest">
                        Built on Secure Infrastructure with Verified Content Standards.
                    </p>
                </section>

                {/* SECTION 2 – Mission */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
                        <Rocket className="w-8 h-8 text-purple-400" /> Our Mission
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed">
                        We aim to help students bridge the gap between classroom theory and real-world implementation. By providing access to clean, well-documented source code, we empower the next generation of developers to understand complex systems through hands-on reference.
                    </p>
                </section>

                {/* NEW SECTION: Community Submissions & Review Process */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <Users className="w-8 h-8 text-blue-400" /> Community Submissions & Review Process
                    </h2>
                    <div className="space-y-4 text-gray-300 leading-relaxed">
                        <p>
                            ProjectBro now allows users to submit their own projects for consideration. We believe in fostering a community of learners who share high-quality academic and technical resources.
                        </p>
                        <ul className="space-y-2">
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0" />
                                <span><strong>Manual Review:</strong> Every community submission undergoes a rigorous manual review by our administrators to ensure it meets our quality and security standards.</span>
                            </li>
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0" />
                                <span><strong>Conditional Publication:</strong> Approval of a submission confirms it has passed initial review, but publishing to the public gallery occurs only after a final security audit.</span>
                            </li>
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0" />
                                <span><strong>Content Discretion:</strong> We reserve the right to reject or remove any submission that does not align with our originality, documentation, or safety policies.</span>
                            </li>
                        </ul>
                    </div>
                </section>

                {/* New SECTION: Security & Infrastructure */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <Shield className="w-8 h-8 text-red-400" /> Security & Infrastructure
                    </h2>
                    <p className="text-gray-300 mb-6 leading-relaxed">
                        Trust and safety are our top priorities. We implement strict backend controls to ensure that every interaction on the platform is secure and tracked.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            { icon: Lock, title: "Access Control", text: "Role-based permissions ensure only verified users can access downloads." },
                            { icon: Shield, title: "Secure Authentication", text: "Authentication powered by secure cloud-based identity systems." },
                            { icon: Monitor, title: "Managed Content", text: "Community submissions and admin uploads are manually reviewed before publication." },
                            { icon: Download, title: "Download Tracking", text: "Clear audit logs for every download to prevent abuse and ensure integrity." }
                        ].map((item, index) => (
                            <div key={index} className="bg-white/5 p-4 rounded-xl border border-white/5">
                                <div className="flex items-center gap-2 mb-2">
                                    <item.icon className="w-4 h-4 text-purple-400" />
                                    <span className="font-bold text-white text-sm">{item.title}</span>
                                </div>
                                <p className="text-gray-400 text-sm">{item.text}</p>
                            </div>
                        ))}
                    </div>
                    <div className="mt-6 p-4 bg-white/5 rounded-xl border border-white/5">
                        <p className="text-gray-400 text-sm italic">
                            When users submit projects, associated metadata such as name and email are securely stored for moderation and communication purposes.
                        </p>
                    </div>
                </section>

                {/* SECTION 2.5 – The ProjectBro Value */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <CheckCircle className="w-8 h-8 text-yellow-400" /> Why Use ProjectBro?
                    </h2>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            "Account security and data protection",
                            "Verified source code and project files",
                            "Clear categories for easy discovery",
                            "Regular updates to platform features"
                        ].map((item, index) => (
                            <li key={index} className="flex items-center gap-3 text-gray-300 bg-white/5 p-4 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                                <span className="w-2 h-2 bg-yellow-400 rounded-full flex-shrink-0"></span>
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* SECTION 3 – Target Audience */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <Users className="w-8 h-8 text-blue-400" /> Who Can Benefit?
                    </h2>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                            "Students exploring foundational academic projects",
                            "Beginners seeking practical coding examples",
                            "Learners needing structured project references",
                            "Developers studying clean and verified implementations"
                        ].map((item, index) => (
                            <li key={index} className="flex items-center gap-3 text-gray-300 bg-white/5 p-4 rounded-xl border border-white/5 hover:bg-white/10 transition-colors">
                                <CheckCircle className="w-5 h-5 text-purple-400 flex-shrink-0" />
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* SECTION 4 – Technical Features */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <Sparkles className="w-8 h-8 text-green-400" /> Platform Features
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[
                            { icon: Shield, text: "Secure user accounts" },
                            { icon: CheckCircle, text: "Verified email delivery" },
                            { icon: Folder, text: "Simple project search" },
                            { icon: Monitor, text: "Admin upload portal" },
                            { icon: Users, text: "Community project submissions" },
                            { icon: Download, text: "User download history" }
                        ].map((feature, index) => (
                            <div key={index} className="flex items-center gap-3 text-gray-300 p-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition">
                                <feature.icon className="w-5 h-5 text-green-400 flex-shrink-0" />
                                <span>{feature.text}</span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Continuous Improvement Statement */}
                <section className="text-center py-6">
                    <p className="text-gray-400 italic">
                        We are committed to the continuous improvement of ProjectBro, regularly updating our project library and platform security to ensure the best experience for our community.
                    </p>
                </section>

                {/* SECTION 5 – Support */}
                <section className="text-center bg-gradient-to-r from-purple-900/40 to-blue-900/40 rounded-2xl p-10 border border-white/10 relative overflow-hidden group">
                    <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 transition duration-500"></div>
                    <h2 className="text-3xl font-bold text-white mb-4 relative z-10 flex justify-center items-center gap-3">
                        <Mail className="w-8 h-8 text-purple-300" /> Contact Support
                    </h2>
                    <p className="text-gray-300 text-lg mb-6 relative z-10">
                        For any technical support or general inquiries, please reach out via our official channels.
                    </p>
                    <div className="flex flex-col items-center gap-8 mt-4">
                        <a href="mailto:projectbro.web@gmail.com" className="relative z-10 text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 hover:opacity-80 transition duration-300">
                            projectbro.web@gmail.com
                        </a>

                        <div className="flex flex-col items-center gap-6 w-full">
                            <div className="flex flex-col items-center gap-1">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Primary Contact</span>
                                <a href="https://wa.me/916383028607?text=Hi%20ProjectBro%20Support" target="_blank" rel="noopener noreferrer" className="relative z-10 flex items-center gap-2 text-xl font-bold text-green-400 hover:text-green-300 transition duration-300">
                                    <MessageCircle className="w-6 h-6" /> +91 63830 28607
                                </a>
                            </div>

                            <div className="flex flex-col items-center gap-1">
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Secondary Contact</span>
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
