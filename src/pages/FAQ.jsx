import React, { useState } from 'react';
import { ChevronDown, HelpCircle, FileText, Download, Shield, User, Mail, Trash2, Lock, AlertTriangle, Rocket, Clock, CheckCircle, Sparkles } from 'lucide-react';

const faqData = [
    {
        question: "Is my data secure on ProjectBro?",
        answer: "Yes. ProjectBro utilizes secure Google Cloud infrastructure, HTTPS encryption for data transmission, and Google Firebase for authentication. We implement role-based access controls to ensure your data is protected against unauthorized access.",
        icon: Shield
    },
    {
        question: "Why do I need to verify my email?",
        answer: "Email verification is a mandatory security measure to ensure legitimate access and protect our resources. Users must complete email verification before they are granted access to download project files.",
        icon: Lock
    },
    {
        question: "Why can’t I download a project?",
        answer: "Project downloads are restricted to registered and verified users. To access downloads, please ensure you are logged in to your account and have successfully verified your email address.",
        icon: Download
    },
    {
        question: "Can I submit these projects as my own?",
        answer: "No. All projects are provided strictly for educational and reference purposes. Users are expected to maintain academic integrity; plagiarism or the redistribution of source code as original work is strictly prohibited.",
        icon: AlertTriangle
    },
    {
        question: "Why is my download count increasing?",
        answer: "Each time you download a project, it is recorded in your dashboard for audit logs and platform analytics. This helps us ensure that the resource is used responsibly.",
        icon: FileText
    },
    {
        question: "How can I become an admin?",
        answer: "Admin status is a managed role restricted to the platform development and quality assurance team. This ensures that every project uploaded to ProjectBro meets our high quality and security standards.",
        icon: User
    },
    {
        question: "Are the projects free to use?",
        answer: "Projects are provided freely for personal learning and academic research. Any commercial redistribution, resale, or unauthorized sharing of direct download links is strictly prohibited.",
        icon: HelpCircle
    },
    {
        question: "Why is the verification email going to spam?",
        answer: "Occasionally, automated emails may be flagged by your provider. Please check your spam folder and mark our communications as 'Not Spam' to receive future account updates.",
        icon: Mail
    },
    {
        question: "Can I delete my account?",
        answer: "Users may request the permanent deletion of their account and associated data at any time. To proceed, please contact our support team via email or our official WhatsApp channels for verification.",
        icon: Trash2
    },
    {
        question: "How do I submit my own project?",
        answer: "Navigate to the 'My Projects' page from the navbar. Click 'Upload New Project' and provide the required details, including a title, description, tech stack, source code (ZIP), and screenshots. Ensure your project meets our quality standards before submitting.",
        icon: Rocket
    },
    {
        question: "What happens after I submit a project?",
        answer: "Your submission will appear as 'Pending' in your dashboard. Our administrators will manually review the code and documentation. Once the initial review is complete, the status will update to 'Approved' or 'Rejected'. Approval confirms the submission has passed initial quality checks.",
        icon: Clock
    },
    {
        question: "Does approval mean my project is published?",
        answer: "No. Approval is a confirmation that your resource has cleared the moderation review. Officially publishing a project to the public gallery involves a final technical audit and category placement by our team to maintain platform integrity.",
        icon: CheckCircle
    },
    {
        question: "Why was my project rejected?",
        answer: "Projects may be rejected for several reasons: incomplete source code, lack of proper documentation, plagiarism, security concerns (e.g., hardcoded credentials), or low technical quality. If rejected, a specific reason may be provided in your submission history.",
        icon: AlertTriangle
    },
    {
        question: "Can I resubmit a rejected project?",
        answer: "Yes. If your project was rejected, we encourage you to address the feedback or fix the identified issues and resubmit. We value high-quality contributions and are happy to review improved versions of your work.",
        icon: Sparkles
    },
    {
        question: "Who can see my uploaded project files?",
        answer: "Until a project is officially published, your uploaded ZIP files and screenshots are only accessible to you and authorized platform administrators. We treat submission data with high confidentiality during the moderation process.",
        icon: Shield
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
