import React, { useState, useEffect } from 'react';
import { Mail, Trash2, CheckCircle, ChevronDown, Loader2, MessageSquare, AlertTriangle } from 'lucide-react';
import { db } from '../firebase';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';

export default function AdminMessages() {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [updatingId, setUpdatingId] = useState(null);
    const [filter, setFilter] = useState("all");

    useEffect(() => {
        const q = query(
            collection(db, 'contactMessages'),
            orderBy('createdAt', 'desc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const msgs = [];
            snapshot.forEach((doc) => {
                msgs.push({ id: doc.id, ...doc.data() });
            });
            setMessages(msgs);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching messages:", error);
            toast.error("Failed to load messages.");
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    const toggleExpand = (id) => {
        setExpandedId(expandedId === id ? null : id);
    };

    const handleMarkReplied = async (id, currentStatus, e) => {
        e.stopPropagation();
        if (currentStatus === 'replied') return;

        setUpdatingId(id);
        try {
            const messageRef = doc(db, 'contactMessages', id);
            await updateDoc(messageRef, { status: 'replied' });
            toast.success('Message marked as replied.');
        } catch (error) {
            console.error("Error updating status:", error);
            toast.error('Failed to update status.');
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDelete = async (id, e) => {
        e.stopPropagation();
        if (!window.confirm("Are you sure you want to delete this message? This action cannot be undone.")) {
            return;
        }

        setDeletingId(id);
        try {
            await deleteDoc(doc(db, 'contactMessages', id));
            toast.success('Message deleted permanently.');
        } catch (error) {
            console.error("Error deleting message:", error);
            toast.error('Failed to delete message.');
        } finally {
            setDeletingId(null);
        }
    };

    const handleReplyViaEmail = async (msg, e) => {
        e.stopPropagation();

        const bodyTemplate = `Hello ${msg.name},

Thank you for contacting ProjectBro regarding:

"${msg.subject}"

We have received your message:

"${msg.message}"

[Write your response here]

Best regards,
ProjectBro Support Team`;

        const mailtoLink = `mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}&body=${encodeURIComponent(bodyTemplate)}`;

        // Open default mail client
        window.location.href = mailtoLink;

        // Automatically mark as replied
        if (msg.status !== 'replied') {
            try {
                const messageRef = doc(db, 'contactMessages', msg.id);
                await updateDoc(messageRef, {
                    status: 'replied',
                    repliedAt: serverTimestamp()
                });
                toast.success('Automatically marked as replied.');
            } catch (error) {
                console.error("Error auto-updating status:", error);
                // Non-critical, so we might just quietly fail or show minor toast
            }
        }
    };

    const unreadCount = messages.filter(m => m.status === 'unread').length;

    const filteredMessages = messages.filter((msg) => {
        if (filter === "all") return true;
        return msg.status === filter;
    });

    if (loading) {
        return (
            <main className="min-h-screen py-10 px-4 flex justify-center items-center">
                <Loader2 className="w-10 h-10 animate-spin text-purple-500" />
            </main>
        );
    }

    return (
        <main className="min-h-screen py-10 px-4">
            <div className="max-w-5xl mx-auto space-y-8">

                {/* Header Section */}
                <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold pb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-500">
                            Support Messages
                        </h1>
                        <p className="text-gray-400">
                            Manage user inquiries, removal requests, and technical support tickets.
                        </p>
                    </div>

                    <div className="bg-white/5 border border-purple-500/20 px-4 py-2 rounded-xl flex items-center gap-3 backdrop-blur-md">
                        <Mail className="w-5 h-5 text-purple-400" />
                        <span className="font-semibold text-white">
                            {unreadCount} {unreadCount === 1 ? 'Unread Message' : 'Unread Messages'}
                        </span>
                    </div>
                </section>

                {/* Filter Tabs Section */}
                <div className="flex flex-wrap items-center gap-2 mb-6 p-1.5 bg-white/5 backdrop-blur-md rounded-2xl border border-white/5 inline-flex">
                    {[
                        { id: 'all', label: 'All', count: messages.length },
                        { id: 'unread', label: 'Unread', count: unreadCount },
                        { id: 'replied', label: 'Replied', count: messages.length - unreadCount }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setFilter(tab.id)}
                            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 flex items-center gap-2 ${filter === tab.id
                                    ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-[0_0_15px_rgba(168,85,247,0.4)]'
                                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                                }`}
                        >
                            {tab.label}
                            <span className={`px-2 py-0.5 rounded-full text-xs ${filter === tab.id
                                    ? 'bg-black/20 text-white'
                                    : 'bg-white/10 text-gray-300'
                                }`}>
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Messages List Area */}
                {filteredMessages.length === 0 ? (
                    <div className="bg-white/5 backdrop-blur-md rounded-2xl p-12 border border-white/5 text-center flex flex-col items-center justify-center">
                        <MessageSquare className="w-12 h-12 text-gray-500 mb-4 opacity-50" />
                        <h3 className="text-xl font-bold text-gray-400">No Messages Found</h3>
                        <p className="text-gray-500 mt-2">There are no {filter !== 'all' ? filter : ''} messages here.</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredMessages.map((msg) => {
                            const isExpanded = expandedId === msg.id;
                            const isUnread = msg.status === 'unread';
                            const date = msg.createdAt ? msg.createdAt.toDate().toLocaleDateString(undefined, {
                                year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                            }) : 'Just now';

                            return (
                                <div
                                    key={msg.id}
                                    className={`bg-white/5 backdrop-blur-md rounded-2xl border transition-all duration-300 overflow-hidden ${isUnread ? 'border-purple-500/30' : 'border-white/5 opacity-80'
                                        } hover:border-purple-500/50`}
                                >
                                    {/* Card Header (Clickable for expand/collapse) */}
                                    <div
                                        onClick={() => toggleExpand(msg.id)}
                                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                                    >
                                        <div className="flex items-start gap-4 flex-1">
                                            <div className="mt-1">
                                                {isUnread ? (
                                                    <div className="w-3 h-3 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)] animate-pulse"></div>
                                                ) : (
                                                    <CheckCircle className="w-4 h-4 text-gray-500" />
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
                                                    <h3 className={`font-semibold truncate pr-4 ${isUnread ? 'text-white' : 'text-gray-300'}`}>
                                                        {msg.subject}
                                                    </h3>
                                                    <span className="text-xs text-gray-500 whitespace-nowrap">
                                                        {date}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-gray-400">
                                                    From: <span className="font-medium text-gray-300">{msg.name}</span> ({msg.email})
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex sm:flex-row-reverse items-center justify-between sm:justify-start gap-4 w-full sm:w-auto mt-2 sm:mt-0 pt-3 sm:pt-0 border-t sm:border-0 border-white/5">
                                            <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />

                                            <div className="flex items-center gap-2">
                                                {isUnread && (
                                                    <button
                                                        onClick={(e) => handleMarkReplied(msg.id, msg.status, e)}
                                                        disabled={updatingId === msg.id}
                                                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 transition-colors flex items-center gap-1"
                                                    >
                                                        {updatingId === msg.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}
                                                        Mark Replied
                                                    </button>
                                                )}

                                                <button
                                                    onClick={(e) => handleReplyViaEmail(msg, e)}
                                                    className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-colors"
                                                    title="Reply via Email"
                                                >
                                                    <Mail className="w-4 h-4" />
                                                </button>

                                                <button
                                                    onClick={(e) => handleDelete(msg.id, e)}
                                                    disabled={deletingId === msg.id}
                                                    className="p-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-colors"
                                                    title="Delete Message"
                                                >
                                                    {deletingId === msg.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Expanded Body Content */}
                                    <div
                                        className={`px-5 text-gray-300 text-base leading-relaxed overflow-hidden transition-all duration-300 ease-in-out bg-black/20 ${isExpanded ? 'max-h-[800px] border-t border-white/5 py-5 opacity-100' : 'max-h-0 py-0 border-t-0 opacity-0'
                                            }`}
                                    >
                                        <div className="pl-6 border-l-2 border-purple-500/30 whitespace-pre-wrap">
                                            {msg.message}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <div className="flex justify-center pt-8">
                    <p className="text-sm text-gray-500 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" /> Ensure you evaluate and reply to sensitive requests securely.
                    </p>
                </div>
            </div>
        </main>
    );
}
