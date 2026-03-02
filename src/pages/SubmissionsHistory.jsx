import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    Package,
    Eye,
    Download,
    Clock,
    User,
    ChevronLeft,
    ChevronRight,
    Github,
    Globe,
    CheckCircle2,
    XCircle,
    X,
    ArrowLeft
} from 'lucide-react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import toast from "react-hot-toast";

export default function SubmissionsHistory() {
    const navigate = useNavigate();
    const [submissions, setSubmissions] = useState([]);
    const [activeTab, setActiveTab] = useState("pending"); // Default to pending for history
    const [loading, setLoading] = useState(true);
    const [viewerContext, setViewerContext] = useState({ images: [], index: 0, open: false });

    // --- Helper: Format Date & Time ---
    const formatDate = (timestamp) => {
        if (!timestamp || !timestamp.toDate) return "Processing...";
        const date = timestamp.toDate();
        return date.toLocaleString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        }).replace(',', '');
    };

    // --- Screenshot Viewer Handlers ---
    const handleOpenViewer = (images, index) => {
        setViewerContext({ images, index, open: true });
    };

    const handleCloseViewer = () => {
        setViewerContext(prev => ({ ...prev, open: false }));
    };

    const handleNextImage = (e) => {
        if (e) e.stopPropagation();
        setViewerContext(prev => ({
            ...prev,
            index: (prev.index + 1) % prev.images.length
        }));
    };

    const handlePrevImage = (e) => {
        if (e) e.stopPropagation();
        setViewerContext(prev => ({
            ...prev,
            index: (prev.index - 1 + prev.images.length) % prev.images.length
        }));
    };

    // --- Navigation Keys ---
    useEffect(() => {
        const handleKeys = (e) => {
            if (!viewerContext.open) return;
            if (e.key === "Escape") handleCloseViewer();
            if (e.key === "ArrowRight") handleNextImage();
            if (e.key === "ArrowLeft") handlePrevImage();
        };
        window.addEventListener("keydown", handleKeys);
        return () => window.removeEventListener("keydown", handleKeys);
    }, [viewerContext.open, viewerContext.images.length]);

    // --- Body Scroll Lock ---
    useEffect(() => {
        if (viewerContext.open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
    }, [viewerContext.open]);

    // --- Real-time Data Fetching ---
    useEffect(() => {
        const q = query(
            collection(db, "projectSubmissions"),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const fetchedSubmissions = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setSubmissions(fetchedSubmissions);
            setLoading(false);
        }, (error) => {
            console.error("Error listening to submissions:", error);
            setLoading(false);
            toast.error("Failed to load history.");
        });

        return () => unsubscribe();
    }, []);


    // Derived Data
    const counts = {
        pending: submissions.filter(s => s.status === "pending").length,
        approved: submissions.filter(s => s.status === "approved" && !s.isPublished).length,
        published: submissions.filter(s => s.status === "published" || (s.status === "approved" && s.isPublished)).length,
        rejected: submissions.filter(s => s.status === "rejected").length
    };

    const filteredSubmissions = activeTab === "published" 
        ? submissions.filter(s => s.status === "published" || (s.status === "approved" && s.isPublished))
        : submissions.filter(s => s.status === activeTab);

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white p-6 md:p-10">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 pb-6 border-b border-white/10">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/dashboard')}
                            className="p-2 hover:bg-white/5 rounded-full transition-colors group"
                            title="Back to Dashboard"
                        >
                            <ArrowLeft className="w-6 h-6 text-gray-400 group-hover:text-white" />
                        </button>
                        <div>
                            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">Submissions History</h1>
                            <p className="text-gray-400 mt-1">Audit and moderation logs</p>
                        </div>
                    </div>

                    <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                        {[
                            { id: 'pending', label: 'Pending', icon: Clock, color: 'text-gray-400', count: counts.pending },
                            { id: 'approved', label: 'Approved', icon: CheckCircle2, color: 'text-green-500', count: counts.approved },
                            { id: 'published', label: 'Published', icon: Globe, color: 'text-purple-500', count: counts.published },
                            { id: 'rejected', label: 'Rejected', icon: XCircle, color: 'text-red-500', count: counts.rejected }
                        ].map((tab) => {
                            const Icon = tab.icon;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all duration-300 ${activeTab === tab.id
                                        ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg"
                                        : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
                                        }`}
                                >
                                    <Icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-white' : tab.color}`} />
                                    {tab.label}
                                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${activeTab === tab.id ? "bg-white/20" : "bg-black/20"
                                        }`}>
                                        {tab.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="bg-[#131313] border border-white/5 rounded-2xl h-80 animate-pulse"></div>
                        ))}
                    </div>
                ) : filteredSubmissions.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredSubmissions.map((sub) => (
                            <div
                                key={sub.id}
                                onClick={() => navigate(`/admin/submissions/${sub.id}`)}
                                className="bg-[#131313] border border-white/5 rounded-2xl overflow-hidden hover:border-purple-500/30 transition-all flex flex-col cursor-pointer group/card"
                            >
                                {sub.screenshots && sub.screenshots.length > 0 && (
                                    <div className="p-5 border-b border-white/5 bg-black/20">
                                        <div className="flex items-center justify-between mb-3 text-[10px] uppercase tracking-wider font-bold text-gray-500">
                                            <span>Screenshots</span>
                                            <span className="text-purple-400">({sub.screenshots.length})</span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            {sub.screenshots.map((url, idx) => (
                                                <div
                                                    key={idx}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleOpenViewer(sub.screenshots, idx);
                                                    }}
                                                    className="aspect-video rounded-lg overflow-hidden border border-white/10 cursor-pointer group/ss relative"
                                                >
                                                    <img
                                                        src={url}
                                                        alt={`${sub.title} ss ${idx + 1}`}
                                                        className="w-full h-full object-cover transition-transform duration-500 group-hover/ss:scale-110"
                                                    />
                                                    <div className="absolute inset-0 bg-purple-600/20 opacity-0 group-hover/ss:opacity-100 transition-opacity flex items-center justify-center">
                                                        <Eye className="w-4 h-4 text-white" />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <div className="p-5 flex-1 flex flex-col">
                                    <div className="mb-4">
                                        <h3 className="font-bold text-xl text-white mb-1 group-hover:text-purple-400 transition-colors" title={sub.title}>
                                            {sub.title}
                                        </h3>
                                        <div className="flex items-center gap-2 text-[11px] text-gray-500 font-medium">
                                            <Clock className="w-3 h-3" />
                                            {formatDate(sub.createdAt)}
                                        </div>
                                    </div>

                                    {/* Author Info */}
                                    <div className="flex items-center gap-3 mb-4 bg-white/5 p-3 rounded-xl border border-white/5">
                                        <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0">
                                            <User className="w-5 h-5 text-purple-400" />
                                        </div>
                                        <div className="flex flex-col min-w-0">
                                            <span className="text-sm text-gray-200 font-bold truncate">{sub.submittedByName || "Unknown Author"}</span>
                                            <span className="text-[11px] text-gray-500 truncate">{sub.submittedByEmail || "No email provided"}</span>
                                        </div>
                                    </div>

                                    {/* Academic & Category */}
                                    <div className="flex flex-wrap gap-2 mb-4">
                                        <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/10 rounded-md">
                                            {sub.academicLevel || "N/A"}
                                        </span>
                                        <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 bg-pink-500/10 text-pink-400 border border-pink-500/10 rounded-md">
                                            {sub.category || "General"}
                                        </span>
                                    </div>

                                    {/* Tech Stack */}
                                    <div className="flex flex-wrap gap-1.5 mb-4">
                                        {sub.techStack && sub.techStack.length > 0 ? (
                                            sub.techStack.map((tech, i) => (
                                                <span key={i} className="text-[10px] bg-purple-500/5 text-purple-300/70 px-2 py-0.5 rounded-md border border-purple-500/10">
                                                    {tech}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-[10px] text-gray-600 italic">No tech stack specified</span>
                                        )}
                                    </div>

                                    {/* Description Preview */}
                                    <div className="mb-6">
                                        <p className="text-sm text-gray-400 leading-relaxed line-clamp-3 italic">
                                            {sub.description || "No description provided."}
                                        </p>
                                    </div>

                                </div>

                                {/* Status Labels */}
                                {sub.status === 'published' || (sub.status === 'approved' && sub.isPublished) ? (
                                    <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-purple-400">
                                        <Globe className="w-4 h-4" />
                                        <span className="text-xs font-bold">Published</span>
                                    </div>
                                ) : sub.status === 'approved' ? (
                                    <div className="bg-green-500/10 border border-green-500/20 rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-green-400">
                                        <CheckCircle2 className="w-4 h-4" />
                                        <span className="text-xs font-bold">Approved</span>
                                    </div>
                                ) : sub.status === 'rejected' ? (
                                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-red-400">
                                        <XCircle className="w-4 h-4" />
                                        <span className="text-xs font-bold">Rejected</span>
                                    </div>
                                ) : (
                                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-yellow-400">
                                        <Clock className="w-4 h-4" />
                                        <span className="text-xs font-bold">Review Required</span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-[#131313] border border-white/5 rounded-2xl p-20 text-center">
                        <div className="bg-purple-500/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Clock className="w-10 h-10 text-purple-400" />
                        </div>
                        <h3 className="text-2xl font-bold text-white mb-2">No {activeTab} history found</h3>
                        <p className="text-gray-400 max-w-sm mx-auto">Moderation records will appear here as you manage submissions.</p>
                    </div>
                )}
            </div>

            {/* SCREENSHOT VIEWER MODAL */}
            {viewerContext.open && (
                <div
                    className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex items-center justify-center select-none"
                    onClick={handleCloseViewer}
                >
                    <button
                        onClick={handleCloseViewer}
                        className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-full z-[110]"
                    >
                        <X className="w-8 h-8" />
                    </button>

                    <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-white/10 px-4 py-1.5 rounded-full border border-white/10 text-xs font-bold text-gray-300 z-[110]">
                        {viewerContext.index + 1} / {viewerContext.images.length}
                    </div>

                    <div
                        className="relative w-full max-w-6xl max-h-[85vh] px-4 flex items-center justify-center"
                        onClick={e => e.stopPropagation()}
                    >
                        {viewerContext.images.length > 1 && (
                            <>
                                <button
                                    onClick={handlePrevImage}
                                    className="absolute left-10 p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-white transition-all hover:scale-110 z-[110]"
                                >
                                    <ChevronLeft className="w-8 h-8" />
                                </button>
                                <button
                                    onClick={handleNextImage}
                                    className="absolute right-10 p-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-white transition-all hover:scale-110 z-[110]"
                                >
                                    <ChevronRight className="w-8 h-8" />
                                </button>
                            </>
                        )}
                        <img
                            src={viewerContext.images[viewerContext.index]}
                            alt="Project Full View"
                            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl animate-in fade-in zoom-in duration-300"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
