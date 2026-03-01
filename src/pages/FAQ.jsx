import React, { useState } from 'react';
import { ChevronDown, HelpCircle, FileText, Download, Shield, User, Mail, Trash2, Lock, AlertTriangle, Rocket, Clock, CheckCircle, Sparkles, Database, Activity, Eye, School } from 'lucide-react';

const faqData = [
    // GENERAL & PLATFORM
    {
        question: "Is ProjectBro affiliated with universities?",
        answer: "No. ProjectBro is an independent platform built for students and developers. We operate independently and are not officially endorsed by any specific academic institution.",
        icon: School
    },
    {
        question: "Can I submit these projects as my own coursework?",
        answer: "No. The projects hosted here are strictly for educational reference and structural study. Users must adhere to their own institution's academic integrity policies regarding plagiarism.",
        icon: AlertTriangle
    },
    // SECURITY & ACCESS
    {
        question: "Is my data secure?",
        answer: "We use standard industry practices, including HTTPS encryption and secure Google Cloud hosting, to protect user data. While we strive to maintain a secure environment, no system is entirely foolproof.",
        icon: Shield
    },
    {
        question: "Do you store my passwords?",
        answer: "No. Authentication is handled safely by Google Firebase Auth. We do not store, encrypt, or have access to your passwords directly.",
        icon: Lock
    },
    {
        question: "Why do I need to verify my email?",
        answer: "Email verification is a required step to access downloads. This helps us minimize automated bot activity and ensures our resources are accessed by legitimate users.",
        icon: Mail
    },
    {
        question: "Why are my downloads logged?",
        answer: "We temporarily track download counts to monitor platform usage trends and help prevent automated abuse of our storage resources.",
        icon: Activity
    },
    {
        question: "Can admins see my private uploads?",
        answer: "Yes. During the initial pending phase, designated platform moderators have access to your uploaded files strictly for the purpose of reviewing code quality and safety before publication.",
        icon: Eye
    },
    // SUBMISSIONS & MODERATION
    {
        question: "What file types are allowed?",
        answer: "We only accept standard ZIP archives for source code and standard image formats (PNG, JPG, WebP) for screenshots. Executable files are not allowed.",
        icon: FileText
    },
    {
        question: "How long does the moderation review take?",
        answer: "Our team reviews each submission manually. While we aim to process reviews as quickly as possible, timeframes depend on the current volume of community uploads.",
        icon: Clock
    },
    {
        question: "Can I update a project after submitting it?",
        answer: "If your project is approved and you need to release a new version or fix bugs, you can upload a new ZIP file via your dashboard, which will initiate a new brief review cycle.",
        icon: Sparkles
    },
    {
        question: "Why was my project rejected?",
        answer: "Projects may be declined for reasons like incomplete code, lack of documentation, detected plagiarism, or missing screenshots. We usually provide feedback so you can improve and resubmit.",
        icon: HelpCircle
    },
    {
        question: "What happens if a project is reported?",
        answer: "If a published project is flagged for plagiarism, security risks, or inappropriate content, it will be temporarily hidden while our team investigates. Violations may result in project removal or account suspension at our discretion.",
        icon: AlertTriangle
    },
    {
        question: "Can published projects be removed?",
        answer: "Yes. If you wish to remove a published project, you may contact the ProjectBro support team with your request. Removal is subject to administrative review and approval to ensure platform stability and compliance with our policies.",
        icon: Trash2
    },
    // ACCOUNT & DATA
    {
        question: "Can I request an export of my data?",
        answer: "Yes, verified users can request a copy of their personal data and submission history by contacting our support email.",
        icon: Database
    },
    {
        question: "What happens to inactive accounts?",
        answer: "Accounts that remain completely inactive for extended periods may eventually be subject to review or deletion to minimize data storage. We will attempt to notify you via email beforehand.",
        icon: User
    },
    {
        question: "Can I delete my account?",
        answer: "Yes. You can request the permanent deletion of your account and associated data. Once verified by support, this action is irreversible.",
        icon: Trash2
    }
];

export default function FAQ() {
    const [openIndex, setOpenIndex] = useState(null);

    const toggleFAQ = (index) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <main className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-8">
                {/* Header */}
                <section className="text-center space-y-4">
                    <h1 className="text-4xl md:text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight text-center">
                        Frequently Asked Questions
                    </h1>
                    <p className="text-sm text-gray-400 uppercase tracking-widest text-center mt-2">
                        Last Updated: February 2026
                    </p>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto text-center mt-4">
                        Find answers to common questions about ProjectBro's resources, security, and usage policies.
                    </p>
                </section>

                {/* FAQ List */}
                <div className="space-y-4">
                    {faqData.map((item, index) => {
                        const isOpen = openIndex === index;
                        const Icon = item.icon;

                        return (
                            <div
                                key={index}
                                className={`bg-white/5 backdrop-blur-md rounded-2xl border transition-all duration-300 overflow-hidden ${isOpen ? 'border-purple-500/50 shadow-[0_0_15px_rgba(168,85,247,0.15)]' : 'border-purple-500/20 hover:border-purple-500/40'
                                    }`}
                            >
                                <button
                                    onClick={() => toggleFAQ(index)}
                                    className="w-full flex items-center justify-between p-6 text-left focus:outline-none"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`p-2 rounded-lg ${isOpen ? 'bg-purple-500/20 text-purple-400' : 'bg-white/5 text-gray-400'}`}>
                                            <Icon className="w-6 h-6" />
                                        </div>
                                        <span className={`text-lg font-semibold ${isOpen ? 'text-white' : 'text-gray-300'}`}>
                                            {item.question}
                                        </span>
                                    </div>
                                    <ChevronDown
                                        className={`w-6 h-6 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180 text-purple-400' : ''}`}
                                    />
                                </button>

                                <div
                                    className={`px-6 text-gray-300 text-lg leading-relaxed overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-[500px] pb-6 opacity-100' : 'max-h-0 opacity-0'
                                        }`}
                                >
                                    <div className="pl-[3.25rem]">
                                        {item.answer}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </main>
    );
}
