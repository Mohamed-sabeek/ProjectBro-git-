import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, FileText, AlertTriangle, Mail, MessageCircle, Database, HelpCircle, Users, Activity, Scale, Info, RefreshCw, BookOpen } from 'lucide-react';

export default function Privacy() {
    return (
        <main className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-12">
                {/* SECTION 1 – Hero */}
                <section className="text-center space-y-6">
                    <h1 className="text-4xl md:text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight">
                        Privacy Policy & Terms of Service
                    </h1>
                    <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-4 text-sm text-gray-400 font-medium uppercase tracking-widest">
                        <span>Effective Date: February 2026</span>
                        <span className="hidden md:block">•</span>
                        <span>Version: 1.1</span>
                    </div>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
                        ProjectBro is committed to transparency, responsible data practices, and protecting our community members as they share and discover academic projects.
                    </p>
                </section>

                {/* SECTION 2 – Information We Collect */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <FileText className="w-7 h-7 text-purple-400" /> Information Collection & Usage
                    </h2>
                    <div className="space-y-4">
                        <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                            <li><span className="font-semibold text-white">Account Data:</span> We collect your name and email address during registration to establish your profile.</li>
                            <li><span className="font-semibold text-white">Platform Metrics:</span> We record project views and GitHub interaction activities to help us monitor usage and maintain platform integrity.</li>
                            <li><span className="font-semibold text-white">Submission Content:</span> When you upload a project, we temporarily store the source code, screenshots, and metadata, linking them to your account for the moderation process.</li>
                        </ul>
                        <div className="p-4 bg-white/5 border border-white/5 rounded-xl flex items-start gap-3 mt-4">
                            <Info className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                            <p className="text-gray-400 text-sm italic">
                                We utilize secure sessions and essential technical cookies needed for the platform to function properly. We do not sell your personal data.
                            </p>
                        </div>
                    </div>
                </section>

                {/* SECTION 3 – Security & Infrastructure */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Shield className="w-7 h-7 text-green-400" /> Cloud Infrastructure & Security
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-4">
                        We rely on widely used cloud providers to help manage and protect your data.
                    </p>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li><span className="font-semibold text-white">Infrastructure:</span> Application data and file storage are hosted through Google Cloud Platform and Firebase services.</li>
                        <li><span className="font-semibold text-white">Transmission:</span> Data exchanged between your browser and our servers uses industry-standard HTTPS/TLS encryption.</li>
                        <li><span className="font-semibold text-white">Authentication:</span> We do not store plaintext passwords. Credentials are cryptographically handled by Firebase Auth.</li>
                    </ul>
                </section>

                {/* SECTION 4 – User-Generated Content & Moderation */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Users className="w-7 h-7 text-blue-400" /> Content Moderation
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-4">
                        To maintain a helpful repository, user submissions are reviewed by our team before they are published publicly.
                    </p>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li>Submissions undergo a review process to check for completeness, functionality, and adherence to safe community guidelines.</li>
                        <li>An approved status means your project has passed this review and may be featured in our public gallery.</li>
                        <li>If a submission is declined, we may provide feedback to help you improve it. Submissions flagged for serious concerns may be removed.</li>
                        <li>We reserve the right to delist content if it is found to violate our terms or third-party rights at a later date.</li>
                    </ul>
                </section>

                {/* SECTION 5 – Intellectual Property & Rights */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Scale className="w-7 h-7 text-yellow-400" /> Intellectual Property Rights
                    </h2>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li><span className="font-semibold text-white">Your Ownership:</span> You retain all underlying intellectual property rights and title to the original projects and assets you choose to upload.</li>
                        <li><span className="font-semibold text-white">Platform License:</span> By uploading a project, you grant ProjectBro a limited, non-exclusive license to host, format, and display your project within our platform for academic and reference purposes.</li>
                        <li><span className="font-semibold text-white">Usage Expectations:</span> The projects accessed from this platform are intended for personal learning. Commercial resale of community-uploaded assets without the original owner’s permission is prohibited.</li>
                    </ul>
                </section>

                {/* SECTION 6 – Data Retention & Export */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Database className="w-7 h-7 text-blue-400" /> Data Retention & Export
                    </h2>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li><span className="font-semibold text-white">Active Accounts:</span> Account data and projects remain stored while your account is in good standing.</li>
                        <li><span className="font-semibold text-white">Data Export:</span> You may request an export of your personal data. All export requests are subject to identity verification to ensure your privacy.</li>
                        <li><span className="font-semibold text-white">Account Deletion:</span> Once a verified deletion request is processed, personal identifiers are permanently removed from our active databases.</li>
                        <li><span className="font-semibold text-white">Inactive Accounts:</span> Accounts that remain dormant for extended periods may eventually be subject to review or deletion.</li>
                    </ul>
                </section>

                {/* SECTION 7 – Disclaimers & Limitations */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-orange-500/20 hover:border-orange-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <AlertTriangle className="w-7 h-7 text-orange-400" /> Disclaimers & Service Limitations
                    </h2>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li><span className="font-semibold text-white">Age Restriction:</span> Our services are strictly intended for individuals who are 13 years of age or older (or the applicable age of digital consent in your region).</li>
                        <li><span className="font-semibold text-white">Service Availability:</span> ProjectBro is provided on an "as is" and "as available" basis. While we strive to maintain a smooth experience, we cannot guarantee uninterrupted access.</li>
                        <li><span className="font-semibold text-white">Content Accuracy:</span> We cannot warrant the absolute accuracy or security of community-contributed code. Users evaluate and deploy these resources at their own discretion.</li>
                        <li><span className="font-semibold text-white">Academic Integrity:</span> ProjectBro is not responsible for academic plagiarism. You hold sole responsibility for complying with your institution’s policies regarding code reference.</li>
                    </ul>
                </section>

                {/* SECTION 8 – Prohibited Activities */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-red-500/20 hover:border-red-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Lock className="w-7 h-7 text-red-400" /> Platform Usage Rules
                    </h2>
                    <p className="text-gray-300 text-lg leading-relaxed mb-3">
                        Engaging in the following activities may result in account suspension or termination at our discretion:
                    </p>
                    <ul className="space-y-2 text-gray-300 list-disc list-inside">
                        <li>Automated scraping or bulk data extraction.</li>
                        <li>Attempts to bypass authentication or access restrictions.</li>
                        <li>Uploading potentially harmful software, such as projects containing malicious payloads.</li>
                    </ul>
                </section>

                {/* NEW SECTION: Policy Updates & Governing Law */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <RefreshCw className="w-7 h-7 text-teal-400" /> Terms Updates & Jurisdiction
                    </h2>
                    <ul className="space-y-3 text-gray-300 text-lg leading-relaxed list-disc list-inside">
                        <li><span className="font-semibold text-white">Policy Modifications:</span> We may update these terms occasionally to reflect changes in our service format or legal obligations. Your continued use of the platform following any modifications indicates your acceptance of the updated terms.</li>
                        <li><span className="font-semibold text-white">Governing Law:</span> These terms are governed by applicable regional laws. Any formal disputes will be subject to the exclusive jurisdiction of the competent courts in your operating region.</li>
                    </ul>
                </section>

                {/* SECTION 10 – Contact */}
                <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 shadow-xl">
                    <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-3">
                        <Mail className="w-7 h-7 text-purple-400" /> Privacy & Terms Inquiries
                    </h2>
                    <p className="text-gray-300 text-lg mb-4">
                        For institutional questions, data export requests, or intellectual property concerns, please contact our support team at:
                    </p>
                    <a href="mailto:projectbro.web@gmail.com" className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 hover:opacity-80 transition duration-300 inline-block mb-4">
                        projectbro.web@gmail.com
                    </a>
                    <div className="pt-4 border-t border-white/10 mt-2">
                        <p className="text-gray-400 text-sm">
                            For general inquiries, please visit our <Link to="/contact" className="text-purple-400 hover:underline transition-colors">Contact page</Link>.
                        </p>
                    </div>
                </section>
            </div>
        </main>
    );
}
