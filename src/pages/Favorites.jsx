import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, getDocs, query, orderBy, doc, where, getDoc, deleteDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Star, ArrowLeft } from 'lucide-react';
import { errorLog } from "../utils/logger";
import toast from "react-hot-toast";

export default function Favorites() {
    const { user, loading: authLoading } = useAuth();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            navigate("/login");
            return;
        }

        const fetchFavorites = async () => {
            setLoading(true);
            try {
                // 1. Fetch Starred Project IDs from user's subcollection
                const starredSnap = await getDocs(query(collection(db, "users", user.uid, "starred"), orderBy("starredAt", "desc")));
                const starredIds = starredSnap.docs.map(d => d.data().projectId);

                let fetchedProjects = [];

                if (starredIds.length > 0) {
                    // 2. Fetch Project Details in batches of 10 (Firestore limitation)
                    const batches = [];
                    for (let i = 0; i < starredIds.length; i += 10) {
                        const batch = starredIds.slice(i, i + 10);
                        batches.push(getDocs(query(collection(db, "projects"), where("__name__", "in", batch))));
                    }

                    const batchResults = await Promise.all(batches);
                    const projectsMap = {};

                    batchResults.forEach(snap => {
                        snap.forEach(doc => {
                            projectsMap[doc.id] = { projectId: doc.id, ...doc.data() };
                        });
                    });

                    // 3. Re-order projects based on starredAt order
                    fetchedProjects = starredIds.map(id => projectsMap[id]).filter(Boolean);
                }

                setProjects(fetchedProjects);
            } catch (error) {
                if (import.meta.env.DEV) {
                    errorLog("Error fetching favorites:", error);
                }
                toast.error("Failed to load your favorites.");
            } finally {
                setLoading(false);
            }
        };

        fetchFavorites();
    }, [user, authLoading, navigate]);

    const toggleStar = async (e, projectId) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) return;

        try {
            const starRef = doc(db, "users", user.uid, "starred", projectId);
            const starSnap = await getDoc(starRef);

            if (starSnap.exists()) {
                await deleteDoc(starRef);
                setProjects(prev => prev.filter(p => p.projectId !== projectId));
                toast.success("Removed from favorites");
            } else {
                // This shouldn't really happen on the Favorites page, but for safety
                await setDoc(starRef, {
                    projectId,
                    starredAt: serverTimestamp()
                });
                toast.success("Added to favorites ⭐");
            }
        } catch (error) {
            if (import.meta.env.DEV) {
                errorLog("Star Error:", error);
            }
            toast.error("Failed to update favorite.");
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
                <Link to="/dashboard" className="text-gray-400 hover:text-white transition-colors flex items-center gap-2 mb-6 w-fit">
                    <ArrowLeft className="w-4 h-4" /> Back to Dashboard
                </Link>
                <div className="flex items-center justify-between border-b border-white/5 pb-6">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-4">
                            <Star className="w-8 h-8 text-yellow-500 fill-yellow-500" /> Your Favorites
                        </h1>
                        <p className="text-gray-400">All your bookmarked academic resources in one place.</p>
                    </div>
                    <span className="px-4 py-1.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-full text-sm font-bold">
                        {projects.length} Projects
                    </span>
                </div>
            </div>

            <div className="max-w-7xl mx-auto">
                {projects.length > 0 ? (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {projects.map(project => (
                            <div
                                key={project.projectId}
                                onClick={() => navigate(`/project/${project.projectId}`)}
                                className="bg-[#131313] border border-white/5 p-6 rounded-2xl hover:border-purple-500/50 hover:shadow-lg transition cursor-pointer group"
                            >
                                <div className="flex justify-between items-start mb-4">
                                    <button
                                        onClick={(e) => toggleStar(e, project.projectId)}
                                        className="p-2 rounded-lg bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 transition-colors group/star"
                                        title="Remove from favorites"
                                    >
                                        <Star className="w-5 h-5 fill-yellow-500 group-hover/star:scale-110 transition-transform" />
                                    </button>
                                    <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">{project.category || "General"}</span>
                                </div>
                                <h3 className="font-bold text-xl mb-3 group-hover:text-purple-400 transition-colors line-clamp-1">{project.title}</h3>
                                <p className="text-gray-400 text-sm line-clamp-3 leading-relaxed">{project.description}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-[#131313] border border-white/5 rounded-3xl p-16 text-center max-w-2xl mx-auto">
                        <div className="w-20 h-20 bg-yellow-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Star className="w-10 h-10 text-yellow-500/50" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-3">You have no starred projects yet.</h2>
                        <p className="text-gray-400 mb-8 max-w-md mx-auto leading-relaxed">
                            Discover and bookmark high-quality projects to easily access them later from your dashboard.
                        </p>
                        <button
                            onClick={() => navigate("/")}
                            className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-bold hover:opacity-90 transition duration-300 shadow-lg shadow-purple-500/20"
                        >
                            Explore Projects
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
