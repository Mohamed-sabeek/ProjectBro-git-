import React, { useState } from 'react';
import { Mail, MessageCircle, Send, CheckCircle, AlertTriangle, Loader2, ChevronDown } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export default function Contact() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        subject: '',
        message: ''
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [status, setStatus] = useState(null); // 'success' or 'error'
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);

    const subjectOptions = [
        "Technical Issue",
        "Project Removal Request",
        "Data Export Request",
        "Report a Project",
        "General Inquiry"
    ];

    const handleSubjectSelect = (option) => {
        setFormData({ ...formData, subject: option });
        setIsDropdownOpen(false);
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Basic validation
        if (!formData.name || !formData.email || !formData.subject || !formData.message) {
            setStatus('error');
            return;
        }

        setIsSubmitting(true);
        setStatus(null);

        try {
            await addDoc(collection(db, 'contactMessages'), {
                name: formData.name,
                email: formData.email,
                subject: formData.subject,
                message: formData.message,
                createdAt: serverTimestamp(),
                status: "unread",
                repliedAt: null
            });
            setStatus('success');
            setFormData({ name: '', email: '', subject: '', message: '' });
        } catch (error) {
            console.error("Error submitting contact form:", error);
            setStatus('error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen py-10 px-4">
            <div className="max-w-4xl mx-auto space-y-12">

                {/* SECTION 1 – Hero */}
                <section className="text-center space-y-4">
                    <h1 className="text-4xl md:text-5xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 drop-shadow-lg leading-tight">
                        Contact ProjectBro
                    </h1>
                    <p className="text-xl text-gray-300 max-w-2xl mx-auto leading-relaxed">
                        Have a question, need technical support, or want to request data export or project removal? Reach out to our team below.
                    </p>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* SECTION 2 – Contact Form */}
                    <section className="bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-purple-500/20 hover:border-purple-500/40 transition duration-300 shadow-xl">
                        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                            <Send className="w-6 h-6 text-purple-400" /> Send a Message
                        </h2>

                        {status === 'success' && (
                            <div className="mb-6 p-4 bg-green-500/20 border border-green-500/50 rounded-xl flex items-start gap-3 text-green-200">
                                <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
                                <p>Message sent successfully! Our team will get back to you shortly.</p>
                            </div>
                        )}

                        {status === 'error' && (
                            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-xl flex items-start gap-3 text-red-200">
                                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                                <p>Failed to send message. Please ensure all fields are filled or try again later.</p>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div>
                                <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                                    placeholder="Enter Your Full Name"
                                />
                            </div>

                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                                    placeholder="Enter Your Email"
                                />
                            </div>

                            <div className="relative">
                                <label htmlFor="subject" className="block text-sm font-medium text-gray-300 mb-1">Subject</label>
                                <div
                                    className={`w-full bg-black/30 border ${isDropdownOpen ? 'border-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.2)]' : 'border-white/10 hover:border-white/20'} rounded-lg px-4 py-3 flex justify-between items-center cursor-pointer transition-all duration-300`}
                                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                >
                                    <span className={formData.subject ? "text-white" : "text-gray-500"}>
                                        {formData.subject || "Select a subject"}
                                    </span>
                                    <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180 text-purple-400' : ''}`} />
                                </div>

                                {isDropdownOpen && (
                                    <>
                                        {/* Overlay to handle capturing clicks outside the dropdown to close it */}
                                        <div
                                            className="fixed inset-0 z-10"
                                            onClick={() => setIsDropdownOpen(false)}
                                        ></div>
                                        <div className="absolute z-20 w-full mt-2 bg-gray-900 border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                            {subjectOptions.map((option, index) => (
                                                <div
                                                    key={index}
                                                    onClick={() => handleSubjectSelect(option)}
                                                    className={`px-4 py-3 cursor-pointer text-sm transition-colors ${formData.subject === option ? 'bg-purple-500/20 text-purple-300 font-medium' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}
                                                >
                                                    {option}
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>

                            <div>
                                <label htmlFor="message" className="block text-sm font-medium text-gray-300 mb-1">Message</label>
                                <textarea
                                    id="message"
                                    name="message"
                                    value={formData.message}
                                    onChange={handleChange}
                                    required
                                    rows="4"
                                    className="w-full bg-black/30 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors resize-y"
                                    placeholder="How can we help you?"
                                ></textarea>
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full py-3 px-4 rounded-lg font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:shadow-[0_0_25px_rgba(168,85,247,0.6)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Submitting...
                                    </>
                                ) : (
                                    <>
                                        <Send className="w-5 h-5" />
                                        Send Message
                                    </>
                                )}
                            </button>

                            <p className="text-xs text-center text-gray-500 mt-4 leading-relaxed">
                                By submitting this form, you consent to being contacted regarding your inquiry in accordance with our Privacy Policy.
                            </p>
                        </form>
                    </section>

                    {/* SECTION 3 – Direct Contact Card */}
                    <div className="space-y-8 h-full flex flex-col">
                        <section className="text-center bg-gradient-to-r from-purple-900/40 to-blue-900/40 rounded-2xl p-8 border border-white/10 relative overflow-hidden group flex-grow flex flex-col justify-center items-center">
                            <div className="absolute inset-0 bg-purple-500/10 opacity-0 group-hover:opacity-100 transition duration-500"></div>

                            <h2 className="text-3xl font-bold text-white mb-4 relative z-10 flex justify-center items-center gap-3">
                                <Mail className="w-8 h-8 text-purple-300" /> Direct Support
                            </h2>
                            <p className="text-gray-300 text-base mb-8 relative z-10">
                                Need to escalate an issue or prefer direct communication? Use our official channels.
                            </p>

                            <div className="flex flex-col items-center gap-8 w-full">
                                <div className="flex flex-col items-center gap-2">
                                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Email Support</span>
                                    <a href="mailto:projectbro.web@gmail.com" className="relative z-10 text-xl md:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 hover:opacity-80 transition duration-300">
                                        projectbro.web@gmail.com
                                    </a>
                                </div>

                                <div className="flex flex-col items-center gap-6 w-full">
                                    <div className="flex flex-col items-center gap-1">
                                        <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Primary Channel</span>
                                        <a href="https://wa.me/916383028607?text=Hi%20ProjectBro%20Support" target="_blank" rel="noopener noreferrer" className="relative z-10 flex items-center gap-2 text-xl font-bold text-green-400 hover:text-green-300 transition duration-300">
                                            <MessageCircle className="w-6 h-6" /> +91 63830 28607
                                        </a>
                                    </div>

                                    <div className="flex flex-col items-center gap-1">
                                        <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Secondary Channel</span>
                                        <a href="https://wa.me/919345821590?text=Hi%20ProjectBro%20Support" target="_blank" rel="noopener noreferrer" className="relative z-10 flex items-center gap-2 text-xl font-bold text-green-400 hover:text-green-300 transition duration-300">
                                            <MessageCircle className="w-6 h-6" /> +91 93458 21590
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </main>
    );
}
