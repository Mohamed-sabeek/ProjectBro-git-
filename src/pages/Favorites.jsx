import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, getDocs, query, orderBy, doc, where, getDoc, deleteDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Star, ArrowLeft, Search, FolderOpen, Eye, Download } from 'lucide-react';
import { errorLog } from "../utils/logger";
import toast from "react-hot-toast";

export default function Favorites() {
    const { user, loading: authLoading } = useAuth();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All");
    const [selectedLanguage, setSelectedLanguage] = useState("All");
    const [sortBy, setSortBy] = useState("Newest");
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

    // Filter & Sort Logic
    const filteredProjects = projects
        .filter(project => {
            const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                (project.description && project.description.toLowerCase().includes(searchTerm.toLowerCase()));
            const matchesCategory = selectedCategory === "All" || project.category === selectedCategory;
            const matchesLanguage = selectedLanguage === "All" ||
                (project.languages && project.languages.includes(selectedLanguage)) ||
                project.language === selectedLanguage;
            return matchesSearch && matchesCategory && matchesLanguage;
        })
        .sort((a, b) => {
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                const getScore = (p) => {
                    const title = p.title.toLowerCase();
                    const desc = (p.description || "").toLowerCase();
                    if (title.startsWith(term)) return 3;
                    if (title.includes(term)) return 2;
                    if (desc.includes(term)) return 1;
                    return 0;
                };
                const scoreA = getScore(a);
                const scoreB = getScore(b);
                if (scoreA !== scoreB) return scoreB - scoreA;
            }

            if (sortBy === "Newest") return b.createdAt?.toMillis() - a.createdAt?.toMillis();
            if (sortBy === "Most Viewed") return (b.views || 0) - (a.views || 0);
            if (sortBy === "Most Downloaded") return (b.totalDownloads || 0) - (a.totalDownloads || 0);
            return 0;
        });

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
                {/* Filter Bar */}
                <div className="mb-10 relative z-20">
                    <div className="bg-[#131313]/90 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-2xl flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                            <input
                                id="favorites-search"
                                type="text"
                                placeholder="Search favorites..."
                                className="w-full bg-black/20 text-white border border-white/10 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-purple-500 transition-colors placeholder-gray-500"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                aria-label="Search favorites"
                            />
                        </div>

                        <select
                            id="favorites-category-filter"
                            className="bg-[#131313] text-gray-300 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 cursor-pointer hover:border-purple-500/50 transition-colors"
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            aria-label="Filter by category"
                        >
                            <option value="All" className="bg-[#131313] text-white">All Categories</option>
                            <option value="Web" className="bg-[#131313] text-white">Web Development</option>
                            <option value="AI" className="bg-[#131313] text-white">AI & ML</option>
                            <option value="Data Structures" className="bg-[#131313] text-white">Data Structures</option>
                            <option value="Mini Project" className="bg-[#131313] text-white">Mini Projects</option>
                            <option value="Final Year" className="bg-[#131313] text-white">Final Year</option>
                            <option value="Other" className="bg-[#131313] text-white">Other</option>
                        </select>

                        <select
                            id="favorites-language-filter"
                            className="bg-[#131313] text-gray-300 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 cursor-pointer hover:border-purple-500/50 transition-colors"
                            value={selectedLanguage}
                            onChange={(e) => setSelectedLanguage(e.target.value)}
                            aria-label="Filter by language"
                        >
                            <option value="All" className="bg-[#131313] text-white">All Languages</option>
                            <option value="JavaScript" className="bg-[#131313] text-white">JavaScript</option>
                            <option value="TypeScript" className="bg-[#131313] text-white">TypeScript</option>
                            <option value="React" className="bg-[#131313] text-white">React</option>
                            <option value="Node.js" className="bg-[#131313] text-white">Node.js</option>
                            <option value="Python" className="bg-[#131313] text-white">Python</option>
                            <option value="Java" className="bg-[#131313] text-white">Java</option>
                            <option value="C++" className="bg-[#131313] text-white">C++</option>
                            <option value="HTML" className="bg-[#131313] text-white">HTML</option>
                            <option value="CSS" className="bg-[#131313] text-white">CSS</option>
                            <option value="Other" className="bg-[#131313] text-white">Other</option>
                        </select>

                        <select
                            id="favorites-sort"
                            className="bg-[#131313] text-gray-300 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 cursor-pointer hover:border-purple-500/50 transition-colors"
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            aria-label="Sort projects"
                        >
                            <option value="Newest" className="bg-[#131313] text-white">Newest First</option>
                            <option value="Most Viewed" className="bg-[#131313] text-white">Most Viewed</option>
                            <option value="Most Downloaded" className="bg-[#131313] text-white">Most Downloaded</option>
                        </select>
                    </div>
                </div>

                {projects.length > 0 ? (
                    filteredProjects.length > 0 ? (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {filteredProjects.map(project => (
                                <Link
                                    key={project.projectId}
                                    to={`/project/${project.projectId}`}
                                    className="bg-[#131313] border border-white/5 p-6 rounded-2xl hover:-translate-y-2 hover:shadow-2xl hover:shadow-purple-900/10 hover:border-purple-500/30 transition-all duration-300 group flex flex-col justify-between h-full hover:cursor-pointer"
                                >
                                    <div>
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex gap-2 mb-2 flex-wrap">
                                                {project.category && <span className="bg-purple-500/10 text-purple-300 text-[10px] uppercase font-bold px-2.5 py-1 rounded-md tracking-wider border border-purple-500/20">{project.category}</span>}
                                                {project.languages?.map((lang, index) => (
                                                    <span
                                                        key={index}
                                                        className="px-3 py-1 text-sm bg-blue-900/30 text-blue-400 rounded-full"
                                                    >
                                                        {lang}
                                                    </span>
                                                ))}
                                            </div>
                                            <button
                                                onClick={(e) => toggleStar(e, project.projectId)}
                                                className="p-2 -mr-2 -mt-2 rounded-full hover:bg-white/5 transition-colors focus:outline-none z-10 relative group/star"
                                                title="Remove from favorites"
                                            >
                                                <Star className="w-6 h-6 text-yellow-500 fill-yellow-500 group-hover/star:scale-110 transition-transform" />
                                            </button>
                                        </div>

                                        <h2 className="text-xl font-bold text-white group-hover:text-purple-400 transition-colors mb-2 line-clamp-1">
                                            {project.title}
                                        </h2>

                                        <p className="text-gray-400 line-clamp-2 text-sm leading-relaxed mb-6 h-10">
                                            {project.description}
                                        </p>
                                    </div>

                                    <div className="pt-4 border-t border-white/5 flex justify-between items-center text-xs font-medium text-gray-500">
                                        <div className="flex gap-4">
                                            <span className="flex items-center gap-1.5">
                                                <Eye className="w-3.5 h-3.5" />
                                                {project.views || 0}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                <Download className="w-3.5 h-3.5" />
                                                {project.totalDownloads || 0}
                                            </span>
                                        </div>
                                        <span>{project.createdAt?.toDate().toLocaleDateString()}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-20 flex flex-col items-center justify-center bg-[#131313] border border-white/5 rounded-3xl">
                            <FolderOpen className="w-16 h-16 text-gray-600 mb-4" />
                            <p className="text-gray-500 text-xl font-medium">No projects found matching your filters.</p>
                            <button onClick={() => { setSearchTerm(""); setSelectedCategory("All"); setSelectedLanguage("All"); }} className="mt-4 text-purple-400 hover:text-purple-300 underline font-bold">Clear Filters</button>
                        </div>
                    )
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
