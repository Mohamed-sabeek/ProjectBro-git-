import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
    Package,
    Eye,
    Download,
    Clock,
    User,
    Search,
    ChevronLeft,
    ChevronRight,
    Github,
    Globe,
    Edit,
    Trash2,
    ArrowLeft,
    Filter,
    ChevronDown
} from 'lucide-react';
import { collection, query, orderBy, getDocs, doc, deleteDoc, limit, startAfter } from "firebase/firestore";
import { db } from "../firebase";
import toast from "react-hot-toast";

export default function ProjectsHistory() {
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filtering & Pagination state
    const [searchTerm, setSearchTerm] = useState("");
    const [sourceFilter, setSourceFilter] = useState("all"); // 'all', 'user', 'projectbro'
    const [lastVisible, setLastVisible] = useState(null);
    const [hasMore, setHasMore] = useState(true);
    const [isLoadMoreLoading, setIsLoadMoreLoading] = useState(false);

    // Fetch Initial Projects
    const fetchProjects = async (isLoadMore = false) => {
        if (!isLoadMore) setLoading(true);
        else setIsLoadMoreLoading(true);

        try {
            let q = query(
                collection(db, "projects"),
                orderBy("createdAt", "desc"),
                limit(20)
            );

            if (isLoadMore && lastVisible) {
                q = query(
                    collection(db, "projects"),
                    orderBy("createdAt", "desc"),
                    startAfter(lastVisible),
                    limit(20)
                );
            }

            const snapshot = await getDocs(q);
            const fetchedProjects = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            if (snapshot.docs.length < 20) {
                setHasMore(false);
            } else {
                setHasMore(true);
            }

            if (snapshot.docs.length > 0) {
                setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
                if (isLoadMore) {
                    setProjects(prev => [...prev, ...fetchedProjects]);
                } else {
                    setProjects(fetchedProjects);
                }
            } else if (!isLoadMore) {
                setProjects([]);
            }

        } catch (error) {
            console.error("Error fetching projects:", error);
            toast.error("Failed to load projects.");
        } finally {
            setLoading(false);
            setIsLoadMoreLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Handle Delete
    const handleDelete = async (projectId) => {
        if (!window.confirm("Are you sure you want to delete this project? This action cannot be undone.")) return;

        const toastId = toast.loading("Deleting project...");
        try {
            await deleteDoc(doc(db, "projects", projectId));
            setProjects(prev => prev.filter(p => p.id !== projectId));
            toast.success("Project deleted successfully.", { id: toastId });
        } catch (error) {
            console.error("Error deleting project:", error);
            toast.error("Failed to delete project.", { id: toastId });
        }
    };

    // Derived Data for Filters
    const filteredProjects = projects.filter(project => {
        const matchesSearch = project.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            project.category?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesSource = sourceFilter === 'all' ||
            (sourceFilter === 'user' && project.sourceType === 'user') ||
            (sourceFilter === 'projectbro' && project.sourceType !== 'user');

        return matchesSearch && matchesSource;
    }).sort((a, b) => {
        if (!searchTerm) return 0;

        const term = searchTerm.toLowerCase();
        const aTitle = (a.title || "").toLowerCase();
        const bTitle = (b.title || "").toLowerCase();

        // Exact match
        if (aTitle === term && bTitle !== term) return -1;
        if (bTitle === term && aTitle !== term) return 1;

        // Starts with
        const aStarts = aTitle.startsWith(term);
        const bStarts = bTitle.startsWith(term);

        if (aStarts && !bStarts) return -1;
        if (bStarts && !aStarts) return 1;

        return 0;
    });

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
                            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">All Projects</h1>
                            <p className="text-gray-400 mt-1">Manage the global project gallery</p>
                        </div>
                    </div>
                </div>

                {/* Filters Section */}
                <div className="bg-[#131313] border border-white/5 rounded-2xl shadow-lg p-6 mb-8 flex flex-col md:flex-row gap-6">
                    {/* Search */}
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                        <input
                            type="text"
                            placeholder="Search projects..."
                            className="w-full bg-black/30 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Source Filter */}
                    <div className="w-full md:w-64 relative group">
                        <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-hover:text-purple-400 transition-colors pointer-events-none" />
                        <select
                            className="w-full bg-black/30 hover:bg-white/5 border border-white/10 hover:border-white/20 rounded-xl pl-12 pr-10 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 appearance-none transition-all cursor-pointer [&>option]:bg-[#1a1a1a] [&>option]:text-gray-200"
                            value={sourceFilter}
                            onChange={(e) => setSourceFilter(e.target.value)}
                        >
                            <option value="all">All Sources</option>
                            <option value="user">By Users</option>
                            <option value="projectbro">By ProjectBro</option>
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-hover:text-purple-400 transition-colors pointer-events-none" />
                    </div>
                </div>

                {/* Projects Table */}
                <div className="bg-[#131313] border border-white/5 rounded-2xl shadow-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Title</th>
                                    <th className="px-6 py-4 font-semibold">Category</th>
                                    <th className="px-6 py-4 font-semibold">Source</th>
                                    <th className="px-6 py-4 font-semibold">Stats</th>
                                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {loading ? (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-400">Loading projects...</td>
                                    </tr>
                                ) : filteredProjects.length > 0 ? (
                                    filteredProjects.map(project => (
                                        <tr key={project.id} className="hover:bg-white/5 transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex flex-col">
                                                        <div className="font-medium text-white group-hover:text-purple-400 transition-colors">
                                                            {project.title}
                                                        </div>
                                                        <div className="text-[10px] text-gray-500 flex items-center gap-2 mt-1">
                                                            <Clock className="w-3 h-3" />
                                                            {project.createdAt?.seconds ? new Date(project.createdAt.seconds * 1000).toLocaleDateString() : "N/A"}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="bg-purple-500/10 text-purple-300 text-[10px] font-bold px-2.5 py-1 rounded-md border border-purple-500/10 w-fit">
                                                    {project.category || "General"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                {project.sourceType === "user" ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-md uppercase font-black">User</span>
                                                        <span className="text-xs text-gray-400 truncate max-w-[100px]">{project.authorName || "Unknown"}</span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[10px] bg-pink-500/10 text-pink-400 border border-pink-500/20 px-2 py-0.5 rounded-md uppercase font-black">ProjectBro</span>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-400">
                                                <div className="flex gap-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-[10px] text-gray-500 uppercase font-bold mb-0.5">Views</span>
                                                        <span className="flex items-center gap-1.5 text-blue-400 font-mono"><Eye className="w-3 h-3" /> {project.views || 0}</span>
                                                    </div>
                                                    <div className="flex flex-col">
                                                        <span className="text-[10px] text-gray-500 uppercase font-bold mb-0.5">Downloads</span>
                                                        <span className="flex items-center gap-1.5 text-purple-400 font-mono"><Github className="w-3 h-3" /> {project.totalDownloads ?? project.githubClicks ?? 0}</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => navigate(`/project/${project.id}`)}
                                                        className="p-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-lg transition-colors border border-white/5"
                                                        title="View Publicly"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => navigate(`/admin/projects/edit/${project.id}`)}
                                                        className="p-2 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 rounded-lg transition-colors border border-blue-500/20"
                                                        title="Edit Project"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDelete(project.id)}
                                                        className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg transition-colors border border-red-500/20"
                                                        title="Delete Project"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-gray-400">
                                            <div className="bg-purple-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <Package className="w-8 h-8 text-purple-400" />
                                            </div>
                                            <h3 className="text-xl font-bold text-white mb-2">No projects found</h3>
                                            <p className="text-sm">Try adjusting your filters or search term.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Load More Pagination */}
                {!loading && hasMore && (
                    <div className="mt-8 text-center">
                        <button
                            onClick={() => fetchProjects(true)}
                            disabled={isLoadMoreLoading}
                            className="bg-white/5 hover:bg-white/10 px-8 py-3 rounded-xl border border-white/10 text-sm font-bold text-gray-300 transition-all disabled:opacity-50"
                        >
                            {isLoadMoreLoading ? "Loading..." : "Load More Projects"}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
