import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, getDocs, query, orderBy, doc, deleteDoc } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Download, ArrowLeft, Trash2, ExternalLink } from 'lucide-react';
import { errorLog } from "../utils/logger";
import toast from "react-hot-toast";

export default function DownloadHistory() {
    const { user, loading: authLoading } = useAuth();
    const [downloads, setDownloads] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            navigate("/login");
            return;
        }

        const fetchDownloads = async () => {
            setLoading(true);
            try {
                const downloadsSnap = await getDocs(query(
                    collection(db, "users", user.uid, "downloads"),
                    orderBy("downloadedAt", "desc")
                ));
                const fetchedDownloads = downloadsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
                setDownloads(fetchedDownloads);
            } catch (error) {
                if (import.meta.env.DEV) {
                    errorLog("Error fetching download history:", error);
                }
                toast.error("Failed to load your download history.");
            } finally {
                setLoading(false);
            }
        };

        fetchDownloads();
    }, [user, authLoading, navigate]);

    const handleDeleteDownload = async (downloadId) => {
        if (!window.confirm("Remove this item from your history?")) return;

        const toastId = toast.loading("Removing...");
        try {
            await deleteDoc(doc(db, "users", user.uid, "downloads", downloadId));
            setDownloads(prev => prev.filter(d => d.id !== downloadId));
            toast.success("Removed from history", { id: toastId });
        } catch (error) {
            if (import.meta.env.DEV) {
                errorLog("Error deleting download history item:", error);
            }
            toast.error("Failed to remove item", { id: toastId });
        }
    };

    if (authLoading || loading) {
        return (
            <div className="min-h-screen bg-[#0a0a0a] flex justify-center items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen p-8 bg-[#0a0a0a]">
            {/* Header */}
            <div className="max-w-7xl mx-auto mb-10">
                <Link to="/dashboard" className="text-gray-400 hover:text-purple-500 transition-colors flex items-center gap-2 mb-6 w-fit group">
                    <ArrowLeft className="w-4 h-4 group-hover:text-purple-500" /> <span className="group-hover:text-purple-500">Back to Dashboard</span>
                </Link>
                <div className="flex items-center justify-between border-b border-white/5 pb-6">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-4">
                            <Download className="w-8 h-8 text-blue-500" /> Interaction History
                        </h1>
                        <p className="text-gray-400">Keep track of the projects you've explored and interacted with.</p>
                    </div>
                    <span className="px-4 py-1.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full text-sm font-bold">
                        {downloads.length} Total interactions
                    </span>
                </div>
            </div>

            <div className="max-w-4xl mx-auto">
                {downloads.length > 0 ? (
                    <div className="bg-white/5 rounded-3xl border border-white/5 overflow-hidden backdrop-blur-md shadow-2xl">
                        <div className="divide-y divide-white/5 text-sm">
                            {downloads.map((d, i) => (
                                <div key={d.id || i} className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center hover:bg-white/5 transition-all group gap-4">
                                    <div className="flex-1 min-w-0">
                                        <h4 className="font-bold text-lg text-white truncate mb-2">{d.title || "Untitled Project"}</h4>
                                        <div className="flex flex-wrap items-center gap-3 text-xs">
                                            <span className="flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold px-2 py-1 bg-blue-500/10 text-blue-400 rounded-md border border-blue-500/20">
                                                <ExternalLink className="w-3 h-3" /> Interacted
                                            </span>
                                            <span className="flex items-center gap-1.5 text-gray-500 font-medium bg-white/5 border border-white/5 px-2.5 py-1 rounded-md">
                                                Date: <span className="text-gray-300 font-bold">{d.lastDownloadedAt?.toDate ? d.lastDownloadedAt.toDate().toLocaleDateString() : (d.downloadedAt?.toDate ? d.downloadedAt.toDate().toLocaleDateString() : "Just now")}</span>
                                            </span>
                                            <span className="flex items-center gap-1.5 text-gray-500 font-medium bg-white/5 border border-white/5 px-2.5 py-1 rounded-md">
                                                Interactions: <span className="text-gray-300 font-bold">{d.downloadCount || 1}</span>
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 w-full sm:w-auto justify-end border-t sm:border-t-0 pt-4 sm:pt-0 border-white/5">
                                        <Link
                                            to={`/project/${d.projectId}`}
                                            className="px-4 py-2 bg-purple-600/10 text-purple-400 hover:bg-purple-600/20 rounded-xl font-bold transition-all flex items-center gap-2"
                                        >
                                            View Project <ExternalLink className="w-3 h-3" />
                                        </Link>
                                        <button
                                            onClick={() => handleDeleteDownload(d.id)}
                                            className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                                            title="Remove from history"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="bg-[#131313] border border-white/5 rounded-3xl p-16 text-center shadow-inner">
                        <div className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Download className="w-10 h-10 text-blue-500/50" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-3">Your interaction history is empty.</h2>
                        <p className="text-gray-400 mb-8 max-w-sm mx-auto leading-relaxed">
                            Once you start interacting with projects, they will automatically appear here for your reference.
                        </p>
                        <button
                            onClick={() => navigate("/")}
                            className="px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition duration-300 shadow-xl shadow-purple-900/20"
                        >
                            Start Exploring
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
