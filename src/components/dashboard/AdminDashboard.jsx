import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line, CartesianGrid } from 'recharts';
import { Package, Eye, Download, Trophy, Star, Clock, Plus, Search, X, Trash2, Edit2, FileText, Upload, User, Shield, Users } from 'lucide-react';
import { httpsCallable } from "firebase/functions";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { functions, db } from "../../firebase";
import toast from "react-hot-toast";

export default function AdminDashboard({
    stats,
    adminProjects,
    chartData,
    downloadStats,
    searchTerm,
    setSearchTerm,
    openCreateModal,
    openEditModal,
    handleDelete,
    fetchAdminData,
    hasMore,
    isMoreLoading,
    dataLoading,
    isModalOpen,
    setIsModalOpen,
    modalMode,
    modalForm,
    setModalForm,
    handleModalSubmit,
    uploading,
    AVAILABLE_LANGUAGES,
    editingProject,
    updateSnippet,
}) {
    const navigate = useNavigate();

    // --- Unverified Users State ---
    const [unverifiedUsers, setUnverifiedUsers] = useState([]);
    const [loadingUnverified, setLoadingUnverified] = useState(false);
    const [showUnverifiedModal, setShowUnverifiedModal] = useState(false);

    // --- Most Downloads State ---
    const [mostDownloaded, setMostDownloaded] = useState(null);
    const [mostDownloadedLoading, setMostDownloadedLoading] = useState(true);

    const fetchMostDownloaded = async () => {
        setMostDownloadedLoading(true);
        try {
            const q = query(
                collection(db, "projects"),
                orderBy("downloadCount", "desc"),
                limit(1)
            );
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                const projectDoc = querySnapshot.docs[0];
                setMostDownloaded({ id: projectDoc.id, ...projectDoc.data() });
            } else {
                setMostDownloaded(null);
            }
        } catch (error) {
            console.error("Error fetching most downloaded project:", error);
        } finally {
            setMostDownloadedLoading(false);
        }
    };

    useEffect(() => {
        fetchMostDownloaded();
    }, []);


    const handleFetchUnverified = async () => {
        setLoadingUnverified(true);
        const toastId = toast.loading("Fetching unverified users...");
        try {
            const listFn = httpsCallable(functions, "listUnverifiedUsers");
            const result = await listFn();
            setUnverifiedUsers(result.data.users || []);
            setShowUnverifiedModal(true);
            toast.success(`Found ${result.data.totalUnverified} unverified users.`, { id: toastId });
        } catch (error) {
            console.error("Fetch Unverified Error:", error);
            const message = error.code === "permission-denied"
                ? "Access denied. Admin privileges required."
                : "Failed to fetch unverified users.";
            toast.error(message, { id: toastId });
        } finally {
            setLoadingUnverified(false);
        }
    };

    const filteredProjects = adminProjects.filter(p =>
        p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.category && p.category.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white p-6 md:p-10 relative">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-10 border-b border-white/10 pb-6">
                    <div>
                        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">Admin Dashboard</h1>
                        <p className="text-gray-400 mt-2">Platform Overview</p>
                    </div>
                    <div className="flex gap-4">

                        <button
                            onClick={openCreateModal}
                            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-xl font-bold transition duration-300 shadow-lg shadow-purple-500/20 flex items-center gap-2 transform hover:-translate-y-1"
                        >
                            <span className="text-xl">+</span> Add Project
                        </button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                    <div className="bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><Package className="w-16 h-16 text-purple-500" /></div>
                        <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2 flex items-center gap-2"><Package className="w-4 h-4" /> Projects</h3>
                        <p className="text-4xl font-bold text-white">{stats.totalProjects}</p>
                    </div>
                    <div className="bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><Eye className="w-16 h-16 text-blue-500" /></div>
                        <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2 flex items-center gap-2"><Eye className="w-4 h-4" /> Total Views</h3>
                        <p className="text-4xl font-bold text-blue-400">{stats.totalViews}</p>
                    </div>
                    <div className="bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><Download className="w-16 h-16 text-green-500" /></div>
                        <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2 flex items-center gap-2"><Download className="w-4 h-4" /> Downloads</h3>
                        <p className="text-4xl font-bold text-green-400">{stats.totalDownloads}</p>
                    </div>
                    <div className="bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><Trophy className="w-16 h-16 text-yellow-500" /></div>
                        <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2 flex items-center gap-2"><Trophy className="w-4 h-4" /> Most Views</h3>
                        <p className="text-xl font-bold text-yellow-400 truncate" title={stats.mostViewed?.title}>{stats.mostViewed?.title || "N/A"}</p>
                    </div>
                    <div className="bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><Trophy className="w-16 h-16 text-emerald-500" /></div>
                        <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2 flex items-center gap-2"><Trophy className="w-4 h-4" /> Most Downloads</h3>
                        <p className="text-xl font-bold text-emerald-400 truncate" title={mostDownloaded?.title}>
                            {mostDownloadedLoading ? "Loading..." : (mostDownloaded?.title || "N/A")}
                        </p>
                    </div>
                    <div className="bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity"><User className="w-16 h-16 text-purple-500" /></div>
                        <h3 className="text-gray-400 text-sm font-medium uppercase tracking-wider mb-2 flex items-center gap-2"><User className="w-4 h-4" /> Users</h3>
                        <p className="text-4xl font-bold text-purple-400">{stats.totalUsers}</p>
                    </div>
                </div>

                {/* Analytics Section */}
                <div className="grid lg:grid-cols-3 gap-8 mb-10">
                    <div className="lg:col-span-2 bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg">
                        <h3 className="text-xl font-bold mb-6 text-gray-200">Projects by Category</h3>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <XAxis dataKey="name" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} domain={[0, 'dataMax + 1']} tickCount={5} />
                                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px', color: '#fff' }} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={['#8b5cf6', '#ec4899', '#3b82f6', '#10b981'][index % 4]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="lg:col-span-3 bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg mt-8">
                        <h3 className="text-xl font-bold mb-6 text-gray-200">Download Trends (Last 7 Days)</h3>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={downloadStats}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                    <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} domain={[0, 'dataMax + 1']} tickCount={5} />
                                    <Tooltip contentStyle={{ backgroundColor: '#1f2937', border: 'none', borderRadius: '8px', color: '#fff' }} />
                                    <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={3} dot={{ r: 4, fill: '#10b981' }} activeDot={{ r: 8 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="bg-[#131313] border border-white/5 p-6 rounded-2xl shadow-lg flex flex-col">
                        <h3 className="text-xl font-bold mb-4 text-gray-200">Quick Actions</h3>
                        <div className="flex-1 flex flex-col justify-center gap-4">
                            <button onClick={openCreateModal} className="bg-white/5 hover:bg-white/10 p-4 rounded-xl text-left transition flex items-center gap-3 border border-white/5 group">
                                <div className="p-3 bg-purple-500/20 rounded-lg group-hover:bg-purple-500/30 transition-colors">
                                    <Plus className="w-6 h-6 text-purple-400" />
                                </div>
                                <div>
                                    <div className="font-bold text-white">New Project</div>
                                    <div className="text-xs text-gray-400">Add to collection</div>
                                </div>
                            </button>
                            <button
                                onClick={handleFetchUnverified}
                                disabled={loadingUnverified}
                                className="bg-white/5 hover:bg-white/10 p-4 rounded-xl text-left transition flex items-center gap-3 border border-white/5 group disabled:opacity-50"
                            >
                                <div className="p-3 bg-blue-500/20 rounded-lg group-hover:bg-blue-500/30 transition-colors">
                                    <Shield className="w-6 h-6 text-blue-400" />
                                </div>
                                <div>
                                    <div className="font-bold text-white">Unverified Users</div>
                                    <div className="text-xs text-gray-400">Security Audit</div>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Project List */}
                <div className="bg-[#131313] border border-white/5 rounded-2xl shadow-lg overflow-hidden">
                    <div className="p-6 border-b border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
                        <h3 className="text-xl font-bold">Manage Projects</h3>
                        <div className="relative w-full md:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input
                                type="text"
                                placeholder="Search..."
                                className="bg-black/30 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-purple-500 w-full"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-gray-400 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="px-6 py-4 font-semibold">Title</th>
                                    <th className="px-6 py-4 font-semibold">Category</th>
                                    <th className="px-6 py-4 font-semibold">Stats</th>
                                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredProjects.map(project => (
                                    <tr key={project.id} className="hover:bg-white/5 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-white">{project.title}</div>
                                            <div className="text-xs text-gray-500">{project.createdAt?.seconds ? new Date(project.createdAt.seconds * 1000).toLocaleDateString() : "N/A"}</div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="bg-purple-500/10 text-purple-300 text-xs px-2 py-1 rounded-md border border-purple-500/20">{project.category}</span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-400">
                                            <div className="flex gap-4">
                                                <span title="Views" className="flex items-center gap-1.5"><Eye className="w-4 h-4 text-blue-400" /> {project.views || 0}</span>
                                                <span title="Downloads" className="flex items-center gap-1.5"><Download className="w-4 h-4 text-green-400" /> {project.downloadCount || 0}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button onClick={() => navigate(`/project/${project.id}`)} className="text-green-400 hover:text-green-300 mr-4 font-medium transition-colors">View</button>
                                            <button onClick={() => openEditModal(project)} className="text-blue-400 hover:text-blue-300 mr-4 font-medium transition-colors">Edit</button>
                                            <button onClick={() => handleDelete(project)} className="text-red-400 hover:text-red-300 font-medium transition-colors">Delete</button>
                                        </td>
                                    </tr>
                                ))}
                                {filteredProjects.length === 0 && (
                                    <tr><td colSpan="4" className="text-center py-8 text-gray-500 italic">No matching projects found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                {/* Load More Button */}
                {hasMore && !dataLoading && (
                    <div className="flex justify-center mt-6 pb-6">
                        <button
                            onClick={() => fetchAdminData(true)}
                            disabled={isMoreLoading}
                            className={`bg-[#131313] hover:bg-[#1a1a1a] text-gray-300 border border-white/10 font-bold py-3 px-8 rounded-full shadow-lg transition duration-300 hover:text-white hover:border-purple-500/50 ${isMoreLoading ? "opacity-50 cursor-not-allowed" : ""}`}
                        >
                            {isMoreLoading ? "Loading..." : "Load More Projects"}
                        </button>
                    </div>
                )}
            </div>

            {/* MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-labelledby="project-modal-title">
                    <div className="bg-[#1a1033] w-full max-w-4xl rounded-2xl shadow-2xl border border-purple-500/20 flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-purple-500/20 flex justify-between items-center shrink-0">
                            <h2 id="project-modal-title" className="text-2xl font-bold">{modalMode === "create" ? "Add New Project" : "Edit Project"}</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white transition" aria-label="Close modal"><X className="w-6 h-6" /></button>
                        </div>

                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                            <form onSubmit={handleModalSubmit} className="space-y-6">
                                {/* Grid Layout */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label htmlFor="project-title" className="block text-gray-400 mb-2 text-sm font-semibold">Title</label>
                                        <input id="project-title" type="text" className="w-full bg-black/30 border border-purple-500/30 rounded-xl p-3 text-white focus:outline-none focus:border-purple-500 transition-colors" value={modalForm.title} onChange={e => setModalForm({ ...modalForm, title: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label htmlFor="project-category" className="block text-gray-400 mb-2 text-sm font-semibold">Category</label>
                                        <select id="project-category" className="w-full bg-[#0a0a0a] border border-purple-500/30 rounded-xl p-3 text-white focus:outline-none focus:border-purple-500 transition-colors" value={modalForm.category} onChange={e => setModalForm({ ...modalForm, category: e.target.value })}>
                                            <option className="bg-[#1a1033] text-white">Web</option>
                                            <option className="bg-[#1a1033] text-white">AI</option>
                                            <option className="bg-[#1a1033] text-white">Data Structures</option>
                                            <option className="bg-[#1a1033] text-white">Mini Project</option>
                                            <option className="bg-[#1a1033] text-white">Final Year</option>
                                            <option className="bg-[#1a1033] text-white">Other</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="project-description" className="block text-gray-400 mb-2 text-sm font-semibold">Description</label>
                                    <textarea id="project-description" className="w-full bg-black/30 border border-purple-500/30 rounded-xl p-3 text-white h-24 focus:outline-none focus:border-purple-500 transition-colors" value={modalForm.description} onChange={e => setModalForm({ ...modalForm, description: e.target.value })} required></textarea>
                                </div>

                                <div>
                                    <label className="block text-gray-400 mb-2 text-sm font-semibold">Languages Used</label>
                                    <div className="flex flex-wrap gap-2">
                                        {AVAILABLE_LANGUAGES.map(lang => (
                                            <button
                                                key={lang}
                                                type="button"
                                                onClick={() => {
                                                    const current = modalForm.languages || [];
                                                    if (current.includes(lang)) setModalForm({ ...modalForm, languages: current.filter(l => l !== lang) });
                                                    else setModalForm({ ...modalForm, languages: [...current, lang] });
                                                }}
                                                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${(modalForm.languages || []).includes(lang) ? "bg-purple-600 border-purple-500 text-white" : "bg-[#0a0a0a] border-gray-700 text-gray-400 hover:border-gray-500"}`}
                                            >
                                                {lang}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Code Snippets Manager */}
                                <div className="bg-black/20 p-4 rounded-xl border border-white/5">
                                    <div className="flex justify-between items-center mb-4">
                                        <label className="text-gray-300 font-semibold">Code Snippets</label>
                                        <button type="button" onClick={() => setModalForm({ ...modalForm, codeSnippets: [...modalForm.codeSnippets, { title: "", language: "JavaScript", code: "" }] })} className="text-xs bg-purple-600 px-3 py-1.5 rounded-lg hover:bg-purple-500 text-white font-bold transition">
                                            + Add Snippet
                                        </button>
                                    </div>
                                    {modalForm.codeSnippets.map((snippet, index) => (
                                        <div key={index} className="mb-4 bg-black/20 p-4 rounded-lg border border-white/5">
                                            <div className="flex justify-between mb-2">
                                                <input type="text" placeholder="Title (e.g., App.js)" className="bg-transparent border-b border-gray-600 focus:border-purple-500 outline-none text-white text-sm w-1/3" value={snippet.title} onChange={(e) => updateSnippet(index, "title", e.target.value)} />
                                                <select className="bg-[#0a0a0a] border border-gray-700 rounded text-xs text-white" value={snippet.language} onChange={e => updateSnippet(index, "language", e.target.value)}>
                                                    {AVAILABLE_LANGUAGES.map(l => <option key={l} value={l} className="bg-[#1a1033] text-white">{l}</option>)}
                                                </select>
                                                <button type="button" onClick={() => setModalForm({ ...modalForm, codeSnippets: modalForm.codeSnippets.filter((_, i) => i !== index) })} className="text-red-400 text-xs hover:text-red-300">Remove</button>
                                            </div>
                                            <textarea placeholder="Paste code here..." className="w-full bg-black/40 text-green-400 font-mono text-xs p-3 rounded-md h-24 focus:outline-none resize-y" value={snippet.code} onChange={(e) => updateSnippet(index, "code", e.target.value)} />
                                        </div>
                                    ))}
                                    {modalForm.codeSnippets.length === 0 && <p className="text-gray-500 text-sm italic text-center py-2">No code snippets added yet.</p>}
                                </div>

                                {/* File Uploads */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-gray-400 mb-2 text-sm font-semibold">Project ZIP File</label>
                                        <div className="relative border-2 border-dashed border-gray-600 rounded-xl p-6 text-center hover:border-purple-500 transition-colors group cursor-pointer flex flex-col items-center justify-center gap-2">
                                            <input type="file" accept=".zip,.rar,.7z" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={e => setModalForm({ ...modalForm, file: e.target.files[0] })} />
                                            <div className="text-gray-400 group-hover:text-purple-400">
                                                {modalForm.file ? <span className="font-semibold text-green-400 flex items-center gap-2"><FileText className="w-4 h-4" /> {modalForm.file.name}</span> : <>
                                                    <Upload className="w-8 h-8 text-gray-500 group-hover:text-purple-400 mb-2 transition-colors" />
                                                    <span className="text-sm text-gray-400 group-hover:text-purple-300">Drag & Drop or Click</span>
                                                </>}
                                            </div>
                                        </div>
                                        {(editingProject?.fileName || editingProject?.filePath) && !modalForm.file && (
                                            <div className="mt-3 flex items-center justify-between p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg transition-all duration-300 ease-in-out">
                                                <div className="flex items-center gap-2 overflow-hidden">
                                                    <FileText className="w-4 h-4 text-purple-400 shrink-0" />
                                                    <div className="flex flex-col overflow-hidden">
                                                        <span className="text-[10px] text-gray-500 uppercase font-bold tracking-tighter">Current File</span>
                                                        <span className="text-xs text-gray-300 truncate font-medium" title={editingProject?.fileName || editingProject?.filePath}>
                                                            {editingProject?.fileName || editingProject?.filePath?.split('/').pop() || "Project File"}
                                                        </span>
                                                    </div>
                                                </div>
                                                {editingProject?.fileURL && (
                                                    <a
                                                        href={editingProject.fileURL}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-[10px] text-purple-400 hover:text-purple-300 font-bold uppercase border border-purple-500/30 px-2 py-1 rounded-md hover:bg-purple-500/10 transition-colors shrink-0"
                                                    >
                                                        Download
                                                    </a>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-gray-400 mb-2 text-sm font-semibold">Screenshots (Max 3)</label>
                                        <div className="relative border-2 border-dashed border-gray-600 rounded-xl p-6 text-center hover:border-purple-500 transition-colors group cursor-pointer flex flex-col items-center justify-center gap-2">
                                            <input type="file" multiple accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={e => setModalForm(prev => ({ ...prev, screenshots: [...prev.screenshots, ...Array.from(e.target.files)] }))} />
                                            <div className="text-gray-400 group-hover:text-purple-400">
                                                {modalForm.screenshots.length > 0 ? <span className="font-semibold text-green-400 flex items-center gap-2"><FileText className="w-4 h-4" /> {modalForm.screenshots.length} files new</span> : <>
                                                    <Upload className="w-8 h-8 text-gray-500 group-hover:text-purple-400 mb-2 transition-colors" />
                                                    <span className="text-sm text-gray-400 group-hover:text-purple-300">Upload Screenshots</span>
                                                </>}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Existing Screenshots */}
                                {modalForm.existingScreenshots.length > 0 && (
                                    <div>
                                        <label className="block text-gray-400 mb-2 text-xs uppercase tracking-wider">Current Screenshots</label>
                                        <div className="flex flex-wrap gap-3">
                                            {modalForm.existingScreenshots.map((url, i) => (
                                                <div key={i} className="relative group">
                                                    <img src={url} alt="Saved" loading="lazy" className="h-16 w-auto rounded-lg border border-purple-500/20" />
                                                    <button
                                                        type="button"
                                                        onClick={() => setModalForm(prev => ({
                                                            ...prev,
                                                            existingScreenshots: prev.existingScreenshots.filter((_, idx) => idx !== i),
                                                            existingScreenshotPaths: (prev.existingScreenshotPaths || []).filter((_, idx) => idx !== i)
                                                        }))}
                                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center shadow-sm hover:bg-red-600 transition"
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                            </form>
                        </div>

                        <div className="p-6 border-t border-purple-500/20 flex justify-end gap-4 bg-[#1a1033] rounded-b-2xl shrink-0">
                            <button onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 rounded-xl text-gray-300 hover:bg-white/5 transition font-medium">Cancel</button>
                            <button onClick={handleModalSubmit} disabled={uploading} className={`px-8 py-2.5 rounded-xl text-white font-bold shadow-lg transition transform hover:-translate-y-0.5 ${uploading ? "bg-gray-600 cursor-not-allowed" : "bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500"}`}>
                                {uploading ? <span className="flex items-center gap-2"><svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>Saving...</span> : (modalMode === "create" ? "Create Project" : "Save Changes")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Unverified Users Modal */}
            {showUnverifiedModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="bg-[#0f0a1e] border border-purple-500/30 w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col max-h-[85vh]">
                        <div className="p-6 border-b border-purple-500/20 flex justify-between items-center bg-[#1a1033] rounded-t-3xl">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-blue-500/20 rounded-lg">
                                    <Users className="w-6 h-6 text-blue-400" />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-white">Unverified Users</h2>
                                    <p className="text-sm text-gray-400">Total: {unverifiedUsers.length}</p>
                                </div>
                            </div>
                            <button onClick={() => setShowUnverifiedModal(false)} className="p-2 hover:bg-white/10 rounded-full transition text-gray-400 hover:text-white">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                            {unverifiedUsers.length > 0 ? (
                                <div className="space-y-4">
                                    {unverifiedUsers.map((u) => (
                                        <div key={u.uid} className="bg-white/5 p-4 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all group">
                                            <div className="flex justify-between items-start">
                                                <div className="space-y-1">
                                                    <p className="font-medium text-gray-200 group-hover:text-blue-400 transition-colors">{u.email}</p>
                                                    <p className="text-xs text-gray-500 font-mono">UID: {u.uid}</p>
                                                </div>
                                                <p className="text-xs text-blue-400 font-medium">
                                                    Joined: {new Date(u.creationTime).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-20 text-center">
                                    <div className="bg-blue-500/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Shield className="w-8 h-8 text-blue-400" />
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-2">No unverified users</h3>
                                    <p className="text-gray-400">All currently registered users have verified their email addresses.</p>
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t border-purple-500/20 flex justify-end bg-[#1a1033] rounded-b-3xl">
                            <button
                                onClick={() => setShowUnverifiedModal(false)}
                                className="px-8 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl text-white font-bold shadow-lg transition transform hover:-translate-y-0.5"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
