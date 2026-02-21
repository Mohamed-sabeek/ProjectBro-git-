import React, { useState } from 'react';
import { ChevronDown, HelpCircle, FileText, Download, Shield, User, Mail, Trash2 } from 'lucide-react';

const faqData = [
    {
        question: "Why do I need to verify my email?",
        answer: "Email verification ensures secure access, prevents misuse, and protects project downloads from abuse.",
        icon: Shield
    },
    {
        question: "Why can’t I download a project?",
        answer: "You must be logged in to download projects. Some downloads may require email verification for security purposes.",
        icon: Download
    },
    {
        question: "Why is my download count increasing?",
        answer: "Each time you download a project, it is tracked in your dashboard to maintain download history and platform analytics.",
        icon: FileText
    },
    {
        question: "How can I become an admin?",
        answer: "Admin access is granted manually by the ProjectBro team based on trust and contribution.",
        icon: User
    },
    {
        question: "Are the projects free to use?",
        answer: "Projects are provided for learning and academic purposes. Redistribution or resale is strictly prohibited.",
        icon: HelpCircle
    },
    {
        question: "Why is the verification email going to spam?",
        answer: "If using a free email service, verification emails may occasionally appear in spam. Please check your spam folder and mark it as \"Not Spam\".",
        icon: Mail
    },
    {
        question: "Can I delete my account?",
        answer: "You can request account deletion by contacting support.",
        icon: Trash2
    }
];

export default function FAQ() {
    const [openIndex, setOpenIndex] = useState(null);

    const toggleFAQ = (index) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    return (
        <div className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-8">
                {/* Header */}
                <section className="text-center space-y-4">
                    <h1 className="text-4xl md:text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight">
                        Frequently Asked Questions
                    </h1>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto">
                        Find answers to common questions about ProjectBro.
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
                                    className={`px-6 text-gray-300 text-lg leading-relaxed overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-48 pb-6 opacity-100' : 'max-h-0 opacity-0'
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
        </div>
    );
}
