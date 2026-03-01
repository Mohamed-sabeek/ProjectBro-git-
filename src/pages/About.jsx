import React from 'react';
import { Link } from 'react-router-dom';
import { Rocket, Users, Sparkles, Mail, CheckCircle, Shield, Download, Folder, Monitor, MessageCircle, Lock, GitMerge } from 'lucide-react';

export default function About() {
    return (
        <main className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-12">
                {/* SECTION 1 – Hero */}
                <section className="text-center space-y-6">
                    <h1 className="text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight text-center">
                        A Dedicated Hub for Academic Projects
                    </h1>
                    <p className="text-sm text-gray-400 uppercase tracking-widest text-center mt-2">
                        Last Updated: February 2026
                    </p>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed text-center">
                        ProjectBro is a specialized platform designed to help students and developers access structured project source code and comprehensive documentation.
                    </p>

                    <div className="max-w-3xl mx-auto bg-white/5 border border-white/10 p-6 rounded-2xl text-left shadow-lg">
                        <p className="text-gray-300 leading-relaxed">
                            Unlike open file-sharing directories, ProjectBro focuses on quality and consistency. Every project hosted on our platform goes through a manual review process. By providing structured, ready-to-use resources that follow standard technical practices, we aim to accelerate your learning curve and encourage better software engineering habits.
                        </p>
                    </div>

                    <p className="text-sm text-gray-500 font-medium mt-2 uppercase tracking-widest">
                        Built on Reliable Infrastructure. Focused on Quality Content.
                    </p>
                </section>

                {/* SECTION 2 – Mission */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
                        <Rocket className="w-8 h-8 text-purple-400" /> Our Mission
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed">
                        We aim to bridge the gap between theoretical classroom concepts and practical software implementation. By providing access to clean, verified source code, we want to help the next generation of developers understand and build digital systems more effectively.
                    </p>
                </section>

                {/* REFINED SECTION: Development & Infrastructure Workflow */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <GitMerge className="w-8 h-8 text-gray-400" /> Development & Infrastructure
                    </h2>
                    <div className="space-y-4 text-gray-300 leading-relaxed">
                        <p>
                            ProjectBro is built using standard modern web development practices to ensure a reliable experience for our users:
                        </p>
                        <ul className="space-y-2">
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                                <span><strong>Version Control:</strong> Our application codebase is maintained on GitHub, using structured review and merge workflows.</span>
                            </li>
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                                <span><strong>Cloud Hosting:</strong> We use Google Firebase to host and serve our platform efficiently.</span>
                            </li>
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                                <span><strong>Data Management:</strong> User-uploaded files and screenshots are stored securely and delivered through authenticated links.</span>
                            </li>
                        </ul>
                    </div>
                </section>

                {/* REFINED SECTION: Community Submissions & Review Process */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <Users className="w-8 h-8 text-blue-400" /> Community Submission Guidelines
                    </h2>
                    <div className="space-y-4 text-gray-300 leading-relaxed">
                        <p>
                            We encourage users to contribute their projects to the platform. To maintain a helpful and organized environment, all submissions go through a straightforward moderation process.
                        </p>
                        <ul className="space-y-2">
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                                <span><strong>Content Review:</strong> Submissions are reviewed to ensure they include necessary basic documentation, complete source code, and match the selected categories.</span>
                            </li>
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                                <span><strong>Safety Checks:</strong> We check projects for obvious issues like exposed credentials or inappropriate content before allowing them to be published.</span>
                            </li>
                            <li className="flex gap-2">
                                <CheckCircle className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                                <span><strong>Intellectual Property:</strong> You retain full ownership of the original work you upload. By submitting, you grant ProjectBro a limited, non-exclusive right to host and display your project for the community.</span>
                            </li>
                        </ul>
                    </div>
                </section>

                {/* SECTION 4 – Platform Features and Security */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-3xl font-bold text-white mb-6 flex items-center gap-3">
                        <Shield className="w-8 h-8 text-red-400" /> Platform Features
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[
                            { icon: Lock, text: "Role-based account access" },
                            { icon: CheckCircle, text: "Email verification requirement" },
                            { icon: Folder, text: "Categorized project discovery" },
                            { icon: Monitor, text: "Admin management tools" },
                            { icon: Users, text: "Reviewed community uploads" },
                            { icon: Download, text: "Download activity tracking" }
                        ].map((feature, index) => (
                            <div key={index} className="flex items-center gap-3 text-gray-300 p-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition">
                                <feature.icon className="w-5 h-5 text-green-400 flex-shrink-0" />
                                <span>{feature.text}</span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* SECTION 5 – Support */}
                <section className="text-center bg-white/5 backdrop-blur-md rounded-2xl p-10 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl relative overflow-hidden group">
                    <h2 className="text-3xl font-bold text-white mb-4 relative z-10 flex justify-center items-center gap-3">
                        Need Assistance?
                    </h2>
                    <p className="text-gray-300 text-lg mb-8 relative z-10 max-w-xl mx-auto">
                        For general questions, technical support, data export requests, or project escalations, please visit our dedicated Contact page.
                    </p>
                    <Link
                        to="/contact"
                        className="inline-flex relative z-10 px-8 py-3 rounded-xl font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:shadow-[0_0_25px_rgba(168,85,247,0.6)] transition-all items-center justify-center cursor-pointer"
                    >
                        Go to Contact Page
                    </Link>
                </section>
            </div>
        </main>
    );
}
