import { useState, useEffect } from "react";
import { collection, query, getDocs, doc, deleteDoc, updateDoc, addDoc, setDoc, serverTimestamp, orderBy, getDoc, limit, startAfter, getCountFromServer, where } from "firebase/firestore";
import { db, auth, storage, functions } from "../firebase";
import { signOut } from "firebase/auth";
import { useAuth } from "../context/AuthContext";
import AdminDashboard from "../components/dashboard/AdminDashboard";
import { useNavigate, Link } from "react-router-dom";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import imageCompression from 'browser-image-compression';
import { httpsCallable } from "firebase/functions";
import toast from "react-hot-toast";
import SkeletonStats from "../components/SkeletonStats";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LineChart, Line, CartesianGrid } from 'recharts';
import { Package, Eye, Download, Trophy, Star, Clock, Plus, Search, X, Trash2, Edit2, FileText, Upload, User, ExternalLink } from 'lucide-react';
import VerifyEmailScreen from "../components/auth/VerifyEmailScreen";
import { debugLog, errorLog } from "../utils/logger";

export default function Dashboard() {
    const { user, role, loading: authLoading, verificationRequired } = useAuth();
    const [dataLoading, setDataLoading] = useState(true);
    const navigate = useNavigate();

    // Admin State
    const [adminProjects, setAdminProjects] = useState([]);
    const [stats, setStats] = useState({ totalProjects: 0, totalViews: 0, totalDownloads: 0, totalUsers: 0 });
    const [adminLoading, setAdminLoading] = useState(false);

    // User State
    const [userData, setUserData] = useState({ recentlyViewed: [], starred: [], downloads: [] });

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalMode, setModalMode] = useState("create"); // "create" or "edit"
    const [editingProject, setEditingProject] = useState(null);

    // Form State
    const [modalForm, setModalForm] = useState({
        title: "",
        description: "",
        category: "Web",
        language: "JavaScript",
        languages: ["JavaScript"],
        file: null,
        code: "",
        codeSnippets: [],
        screenshots: [],
        existingScreenshots: [],
        sourceType: "projectbro",
        authorName: "ProjectBro"
    });

    const [uploading, setUploading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    // Constants
    const AVAILABLE_LANGUAGES = ["JavaScript", "React", "Python", "Java", "C", "C++", "HTML", "CSS", "SQL", "Other"];

    // 1. Redirect if not logged in
    useEffect(() => {
        if (!authLoading && !user) {
            navigate("/login");
        }
    }, [authLoading, user, navigate]);

    // 2. Data Fetching Effect
    useEffect(() => {
        if (!user || !role || verificationRequired) return;

        const fetchData = async () => {
            setDataLoading(true);
            try {
                if (role === "admin") {
                    await fetchAdminData();
                } else {
                    await fetchUserData(user.uid);
                }
            } catch (error) {
                if (import.meta.env.DEV) {
                    errorLog("Data Fetch Error:", error);
                }
                toast.error("Failed to load dashboard data.");
            } finally {
                setDataLoading(false);
            }
        };

        fetchData();
    }, [user, role]);

    // --- Admin Data Fetching ---
    const [downloadStats, setDownloadStats] = useState([]);
    const [lastVisible, setLastVisible] = useState(null);
    const [hasMore, setHasMore] = useState(true);
    const [isMoreLoading, setIsMoreLoading] = useState(false);

    const fetchAdminData = async (isLoadMore = false) => {
        debugLog(`fetchAdminData called. isLoadMore: ${isLoadMore}, role: "${role}", uid: "${user?.uid}"`);
        if (isLoadMore && isMoreLoading) return;
        if (!isLoadMore && adminLoading) return;

        if (isLoadMore) setIsMoreLoading(true);
        else setAdminLoading(true);

        try {
            // 1. Fetch Projects (Paginated)
            debugLog("Constructing projects query...");
            let q = query(collection(db, "projects"), orderBy("createdAt", "desc"), limit(10));

            if (isLoadMore && lastVisible) {
                debugLog("Using pagination (startAfter)");
                q = query(collection(db, "projects"), orderBy("createdAt", "desc"), startAfter(lastVisible), limit(10));
            }

            debugLog(`Executing getDocs(projects). Path: "projects"`);
            const snapshot = await getDocs(q);
            const newProjects = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

            debugLog(`Received ${snapshot.docs.length} project docs.`);

            if (snapshot.docs.length < 10) setHasMore(false);
            else setHasMore(true);

            if (snapshot.docs.length > 0) {
                setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
                if (isLoadMore) {
                    setAdminProjects(prev => [...prev, ...newProjects]);
                } else {
                    setAdminProjects(newProjects);
                }
            } else {
                if (!isLoadMore) setAdminProjects([]);
            }

            // 2. Fetch Stats (Only on initial load)
            if (!isLoadMore) {
                debugLog(`Fetching counts for projects...`);
                const countSnap = await getCountFromServer(collection(db, "projects"));
                const totalProjects = countSnap.data().count;
                debugLog(`totalProjects count: ${totalProjects}`);

                debugLog(`Constructing users query (role == 'user')...`);
                const usersQuery = query(
                    collection(db, "users"),
                    where("role", "==", "user")
                );
                debugLog(`Executing getCountFromServer(users). Request contains where clause.`);
                const usersCountSnap = await getCountFromServer(usersQuery);
                const totalUsers = usersCountSnap.data().count;
                debugLog(`totalUsers count: ${totalUsers}`);

                const today = new Date();
                const last7Days = [];
                for (let i = 6; i >= 0; i--) {
                    const d = new Date(today);
                    d.setDate(today.getDate() - i);
                    last7Days.push(d.toISOString().split('T')[0]); // YYYY-MM-DD
                }

                debugLog(`Fetching daily download stats for:`, last7Days);
                const statsPromises = last7Days.map(date => {
                    const path = `stats/downloads/daily/${date}`;
                    debugLog(`getDoc path: "${path}"`);
                    return getDoc(doc(db, "stats", "downloads", "daily", date));
                });
                const statsSnapshots = await Promise.all(statsPromises);

                const trendData = statsSnapshots.map((snap, index) => ({
                    date: last7Days[index],
                    count: snap.exists() ? snap.data().totalDownloads || snap.data().count || 0 : 0
                }));

                setDownloadStats(trendData);

                // --- LIFETIME TOTALS FROM GLOBAL STATS DOC ---
                const globalSnap = await getDoc(doc(db, "stats", "global"));
                const globalData = globalSnap.data() || {};
                const totalDownloads = globalData.totalDownloads || 0;
                const totalViews = globalData.totalViews || 0;
                debugLog(`Global Stats Read - Total Views: ${totalViews}, Total Downloads: ${totalDownloads}`);

                // Fetch Most Viewed Project separately
                debugLog(`Fetching most viewed project...`);
                const mostViewedSnap = await getDocs(query(collection(db, "projects"), orderBy("views", "desc"), limit(1)));
                const mostViewedProject = mostViewedSnap.empty ? null : { id: mostViewedSnap.docs[0].id, ...mostViewedSnap.docs[0].data() };


                setStats({
                    totalProjects,
                    totalViews: totalViews,
                    totalDownloads: totalDownloads,
                    totalUsers: totalUsers,
                    mostViewed: mostViewedProject
                });
            }

        } catch (error) {
            errorLog("Dashboard Fetch Error:", error);
            throw error;
        } finally {
            if (isLoadMore) setIsMoreLoading(false);
            else setAdminLoading(false);
        }
    };

    // --- User Data Fetching ---
    const fetchUserData = async (uid) => {
        try {
            // 1. Fetch Recently Viewed
            const viewedSnap = await getDocs(query(collection(db, "users", uid, "recentlyViewed"), orderBy("viewedAt", "desc"), limit(6)));
            const viewedIds = viewedSnap.docs.map(d => d.data().projectId);
            let recentlyViewed = [];

            if (viewedIds.length > 0) {
                const viewedProjectsSnap = await getDocs(query(collection(db, "projects"), where("__name__", "in", viewedIds)));
                const viewedMap = {};
                viewedProjectsSnap.forEach(doc => {
                    viewedMap[doc.id] = { projectId: doc.id, ...doc.data() };
                });
                recentlyViewed = viewedIds.map(id => viewedMap[id]).filter(Boolean);
            }

            // 2. Fetch Downloads
            const downloadsSnap = await getDocs(query(collection(db, "users", uid, "downloads"), orderBy("downloadedAt", "desc"), limit(10)));
            const downloads = downloadsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

            // 3. Fetch Starred
            const starredSnap = await getDocs(query(collection(db, "users", uid, "starred"), orderBy("starredAt", "desc")));
            const starredIds = starredSnap.docs.map(d => d.data().projectId);
            let starred = [];

            if (starredIds.length > 0) {
                // Firestore "in" queries support max 10 IDs per batch
                const batches = [];
                for (let i = 0; i < starredIds.length; i += 10) {
                    const batch = starredIds.slice(i, i + 10);
                    batches.push(getDocs(query(collection(db, "projects"), where("__name__", "in", batch))));
                }
                const batchResults = await Promise.all(batches);
                const starredMap = {};
                batchResults.forEach(snap => {
                    snap.forEach(doc => {
                        starredMap[doc.id] = { projectId: doc.id, ...doc.data() };
                    });
                });
                starred = starredIds.map(id => starredMap[id]).filter(Boolean);
            }

            setUserData({ recentlyViewed, downloads, starred });

        } catch (error) {
            if (error.code !== 'permission-denied') {
                if (import.meta.env.DEV) {
                    errorLog("User Fetch Error:", error);
                }
                throw error;
            } else {

            }
        }
    };

    // --- Chart Data Preparation ---
    const chartData = adminProjects.reduce((acc, project) => {
        const category = project.category || "Uncategorized";
        const existing = acc.find(item => item.name === category);
        if (existing) {
            existing.value += 1;
        } else {
            acc.push({ name: category, value: 1 });
        }
        return acc;
    }, []);

    // --- Modal Handlers ---
    const openCreateModal = () => {
        setModalMode("create");
        setModalForm({
            title: "", description: "", category: "Web", language: "JavaScript", languages: ["JavaScript"], file: null, code: "", codeSnippets: [], screenshots: [], existingScreenshots: [], existingScreenshotPaths: [],
            sourceType: "projectbro",
            authorName: "ProjectBro"
        });
        setIsModalOpen(true);
    };

    const openEditModal = (project) => {
        setModalMode("edit");
        setEditingProject(project);
        setModalForm({
            title: project.title,
            description: project.description,
            category: project.category || "Web",
            language: project.language || "JavaScript",
            languages: project.languages || [project.language || "JavaScript"],
            file: null,
            code: project.code || "",
            codeSnippets: project.codeSnippets || [],
            screenshots: [],
            existingScreenshots: project.screenshots || [],
            existingScreenshotPaths: project.screenshotPaths || [],
            sourceType: project.sourceType || "projectbro",
            authorName: project.authorName || "ProjectBro"
        });
        setIsModalOpen(true);
    };

    // Helper for snippets
    const updateSnippet = (idx, field, val) => {
        const newSnippets = [...modalForm.codeSnippets];
        newSnippets[idx][field] = val;
        setModalForm({ ...modalForm, codeSnippets: newSnippets });
    };

    const handleModalSubmit = async (e) => {
        if (e) e.preventDefault();
        if (!user) {
            toast.error("You must be logged in to perform this action.");
            return;
        }

        setUploading(true);
        const toastId = toast.loading(modalMode === "create" ? "Creating project..." : "Updating project...");

        try {
            let fileURL = modalMode === "edit" ? editingProject.fileURL : "";
            let filePath = modalMode === "edit" ? editingProject.filePath : null;
            let fileName = modalMode === "edit" ? editingProject.fileName : null;
            let screenshotURLs = modalMode === "edit" ? [...modalForm.existingScreenshots] : [];
            let screenshotPaths = modalMode === "edit" ? [...(modalForm.existingScreenshotPaths || [])] : [];
            const pathsToCleanup = [];

            // 1. Identify Removed Screenshots (EDIT MODE ONLY)
            if (modalMode === "edit") {
                const originalURLs = editingProject.screenshots || [];
                const originalPaths = editingProject.screenshotPaths || [];
                const remainingURLsSet = new Set(modalForm.existingScreenshots || []);

                // Helper to extract path from Firebase Storage URL if path is missing
                const getPathFromURL = (url) => {
                    try {
                        const bucketName = storage.app.options.storageBucket;
                        const marker = `/b/${bucketName}/o/`;
                        if (url.includes(marker)) {
                            let path = url.split(marker)[1].split("?")[0];
                            return decodeURIComponent(path);
                        }
                        return null;
                    } catch (e) { return null; }
                };

                // Track which indices we might need to cleanup
                originalURLs.forEach((url, idx) => {
                    if (!remainingURLsSet.has(url)) {
                        // This screenshot was removed. Find its path.
                        let pathToRemove = originalPaths[idx] || getPathFromURL(url);
                        if (pathToRemove) {
                            pathsToCleanup.push(pathToRemove);
                        }
                    }
                });

                if (import.meta.env.DEV) {
                    debugLog("Original URLs:", originalURLs);
                    debugLog("Remaining URLs:", Array.from(remainingURLsSet));
                    debugLog("Identified for physical deletion:", pathsToCleanup);
                }
            }

            // 2. Upload Project File (ZIP)
            if (modalForm.file) {
                // Cleanup OLD ZIP if it exists (EDIT MODE)
                if (modalMode === "edit" && editingProject.filePath) {
                    try {
                        const oldFileRef = ref(storage, editingProject.filePath);
                        await deleteObject(oldFileRef);
                        debugLog("Successfully cleaned up OLD ZIP file:", editingProject.filePath);
                    } catch (cleanupErr) {
                        // 404 is okay, but log other storage errors
                        if (cleanupErr.code !== 'storage/object-not-found') {
                            errorLog("Non-fatal error cleaning up old ZIP:", cleanupErr);
                        }
                    }
                }

                try {
                    const fullPath = `project-files/${Date.now()}_${modalForm.file.name}`;
                    const fileRef = ref(storage, fullPath);
                    const snapshot = await uploadBytes(fileRef, modalForm.file);
                    fileURL = await getDownloadURL(snapshot.ref);
                    filePath = snapshot.ref.fullPath;
                    fileName = modalForm.file.name;
                } catch (storageErr) {
                    errorLog("ZIP Upload Failed:", storageErr);
                    throw storageErr;
                }
            }

            // 3. Upload New Screenshots
            if (modalForm.screenshots && modalForm.screenshots.length > 0) {
                const options = { maxSizeMB: 0.3, maxWidthOrHeight: 1280, useWebWorker: true, fileType: 'image/webp' };
                const newUploads = await Promise.all(modalForm.screenshots.map(async (file) => {
                    try {
                        const compressedFile = await imageCompression(file, options);
                        const cleanName = file.name.split('.')[0] + ".webp";
                        // Standardize folder naming
                        const ssPath = `project-screenshots/${Date.now()}_${cleanName}`;
                        const ssRef = ref(storage, ssPath);
                        const snapshot = await uploadBytes(ssRef, compressedFile);
                        const url = await getDownloadURL(snapshot.ref);
                        return { url, path: snapshot.ref.fullPath };
                    } catch (err) {
                        errorLog("Screenshot Upload Error:", err);
                        return null;
                    }
                }));

                const successfulUploads = newUploads.filter(u => u !== null);
                screenshotURLs = [...screenshotURLs, ...successfulUploads.map(u => u.url)];
                screenshotPaths = [...screenshotPaths, ...successfulUploads.map(u => u.path)];
            }

            const projectData = {
                title: modalForm.title,
                description: modalForm.description,
                category: modalForm.category,
                languages: modalForm.languages,
                language: modalForm.languages[0] || "JavaScript",
                codeSnippets: modalForm.codeSnippets,
                code: modalForm.codeSnippets[0]?.code || "",
                fileURL,
                fileName,
                filePath,
                screenshots: screenshotURLs,
                screenshotPaths,
                sourceType: modalForm.sourceType,
                authorName: modalForm.sourceType === "projectbro" ? "ProjectBro" : modalForm.authorName,
                updatedAt: serverTimestamp(),
            };

            if (modalMode === "create") {
                projectData.createdAt = serverTimestamp();
                projectData.views = 0;
                projectData.downloadCount = 0;
                await addDoc(collection(db, "projects"), projectData);
                toast.success("Project created successfully!", { id: toastId });
            } else {
                // 4. Physical Storage Cleanup BEFORE Firestore Update
                if (pathsToCleanup.length > 0) {
                    toast.loading(`Cleaning up ${pathsToCleanup.length} orphaned files...`, { id: "cleanup-status" });
                    await Promise.all(pathsToCleanup.map(async (path) => {
                        if (!path) return;
                        try {
                            const cleanPath = path.startsWith('/') ? path.substring(1) : path;
                            const fileRef = ref(storage, cleanPath);
                            await deleteObject(fileRef);
                            debugLog("Successfully deleted storage file:", cleanPath);
                        } catch (err) {
                            if (err.code === 'storage/object-not-found') {
                                debugLog("File already deleted or missing in storage:", path);
                            } else {
                                errorLog("Direct Deletion Error:", path, err);
                                toast.error(`Cleanup failed for: ${path.split('/').pop()}`, { duration: 3000 });
                            }
                        }
                    }));
                    toast.dismiss("cleanup-status");
                }

                await updateDoc(doc(db, "projects", editingProject.id), projectData);
                toast.success("Project updated successfully!", { id: toastId });
            }

            setIsModalOpen(false);
            fetchAdminData();

        } catch (error) {
            errorLog("Submit Error:", error);
            toast.error(`Error: ${error.message}`, { id: toastId });
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (project) => {
        if (!window.confirm(`Are you sure you want to delete "${project.title}"?`)) return;

        const toastId = toast.loading("Deleting project...");
        try {
            const deleteProjectFn = httpsCallable(functions, 'deleteProject');
            await deleteProjectFn({ projectId: project.id });

            setAdminProjects(prev => prev.filter(p => p.id !== project.id));
            toast.success("Project deleted.", { id: toastId });
        } catch (error) {
            if (import.meta.env.DEV) {
                errorLog("Delete Error:", error);
            }
            toast.error("Error deleting project.", { id: toastId });
        }
    };

    const handleDeleteDownload = async (downloadId) => {
        if (!window.confirm("Remove from history?")) return;
        try {
            await deleteDoc(doc(db, "users", user.uid, "downloads", downloadId));
            setUserData(prev => ({
                ...prev,
                downloads: prev.downloads.filter(d => d.id !== downloadId)
            }));
            toast.success("Removed from history");
        } catch (error) {
            if (import.meta.env.DEV) {
                console.error("Error deleting download history item:", error);
            }
            toast.error("Failed to remove item");
        }
    };

    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate("/");
            toast.success("Logged out successfully");
        } catch (e) {
            if (import.meta.env.DEV) {
                errorLog(e);
            }
        }
    };

    // --- Render Loading ---
    // If auth is loading, we ALWAYS show skeleton.
    // If data is loading, we show skeleton UNLESS verification is required (in which case we show verification screen)
    if (authLoading || (dataLoading && !verificationRequired)) {
        return (
            <div className="min-h-screen bg-[#0a0a0a] text-white p-8 max-w-7xl mx-auto">
                <SkeletonStats />
                <div className="grid md:grid-cols-2 gap-8 mb-8 animate-pulse">
                    <div className="h-64 bg-white/5 rounded-2xl"></div>
                    <div className="h-64 bg-white/5 rounded-2xl"></div>
                </div>
            </div>
        );
    }

    // --- Admin View ---
    if (role === "admin") {
        if (verificationRequired) {
            return <VerifyEmailScreen />;
        }

        return (
            <AdminDashboard
                stats={stats}
                adminProjects={adminProjects}
                chartData={chartData}
                downloadStats={downloadStats}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                openCreateModal={openCreateModal}
                openEditModal={openEditModal}
                handleDelete={handleDelete}
                fetchAdminData={fetchAdminData}
                hasMore={hasMore}
                isMoreLoading={isMoreLoading}
                dataLoading={dataLoading}
                isModalOpen={isModalOpen}
                setIsModalOpen={setIsModalOpen}
                modalMode={modalMode}
                modalForm={modalForm}
                setModalForm={setModalForm}
                handleModalSubmit={handleModalSubmit}
                uploading={uploading}
                AVAILABLE_LANGUAGES={AVAILABLE_LANGUAGES}
                editingProject={editingProject}
                updateSnippet={updateSnippet}
            />
        );
    }

    // --- User View ---
    return (
        <div className="min-h-screen p-8 bg-[#0a0a0a]">
            {/* User Dashboard Header */}
            <div className="max-w-7xl mx-auto mb-10 flex justify-between items-center">
                <div>
                    <h1 className="text-4xl font-bold text-white mb-2">Welcome back, {user?.displayName || "User"}</h1>
                    <p className="text-gray-400">Your learning dashboard.</p>
                </div>

            </div>

            <div className="max-w-7xl mx-auto space-y-12">
                {/* Favorites Section */}
                <section>
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3"><Star className="w-6 h-6 text-yellow-500" /> Your Favorites</h2>
                    {userData.starred.length > 0 ? (
                        <>
                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {userData.starred.slice(0, 3).map(project => (
                                    <div key={project.projectId} onClick={() => navigate(`/project/${project.projectId}`)} className="bg-[#131313] border border-white/5 p-6 rounded-2xl hover:border-purple-500/50 hover:shadow-lg transition cursor-pointer group">
                                        <h3 className="font-bold text-lg mb-2 group-hover:text-purple-400 transition-colors">{project.title}</h3>
                                        <p className="text-gray-400 text-sm line-clamp-2">{project.description}</p>
                                    </div>
                                ))}
                            </div>
                            {userData.starred.length >= 3 && (
                                <div className="flex justify-center mt-8">
                                    <Link to="/favorites" className="px-8 py-2.5 bg-purple-600/10 text-purple-400 border border-purple-500/20 rounded-xl hover:bg-purple-600/20 hover:border-purple-500/40 transition duration-300 text-sm font-bold tracking-wide">
                                        View All Favorites
                                    </Link>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="bg-[#131313] border border-white/5 rounded-2xl p-10 text-center">
                            <p className="text-gray-500">You have no starred projects yet.</p>
                            <button onClick={() => navigate("/")} className="mt-4 text-purple-400 hover:text-purple-300 font-medium">Browse Projects &rarr;</button>
                        </div>
                    )}
                </section>

                {/* Recently Viewed Section */}
                <section>
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3"><Clock className="w-6 h-6 text-blue-500" /> Recently Viewed</h2>
                    {userData.recentlyViewed.length > 0 ? (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {userData.recentlyViewed.map(project => (
                                <div key={project.projectId} onClick={() => navigate(`/project/${project.projectId}`)} className="bg-[#131313] border border-white/5 p-6 rounded-2xl hover:border-blue-500/50 hover:shadow-lg transition cursor-pointer group">
                                    <h3 className="font-bold text-lg mb-2 group-hover:text-blue-400 transition-colors">{project.title}</h3>
                                    <p className="text-gray-400 text-sm line-clamp-2">{project.description}</p>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-gray-500 italic">No recent history.</p>}
                </section>

                {/* Downloads Section */}
                <section>
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold text-white flex items-center gap-3"><Download className="w-6 h-6 text-green-500" /> Download History</h2>
                        {userData.downloads.length >= 5 && (
                            <Link to="/download-history" className="text-sm font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors">
                                View All History <ExternalLink className="w-3 h-3" />
                            </Link>
                        )}
                    </div>
                    <div className="bg-white/5 rounded-2xl border border-purple-500/20 overflow-hidden backdrop-blur-md">
                        {userData.downloads.length > 0 ? (
                            <div className="divide-y divide-purple-500/20">
                                {userData.downloads.slice(0, 5).map((d, i) => (
                                    <div key={d.id || i} className="p-4 flex justify-between items-center hover:bg-white/5 transition-colors group">
                                        <div>
                                            <h4 className="font-semibold text-green-400">{d.title || "Untitled"}</h4>
                                            <div className="flex flex-col gap-1 mt-1">
                                                <p className="text-xs text-gray-500">
                                                    Last Downloaded: {d.lastDownloadedAt?.toDate ? d.lastDownloadedAt.toDate().toLocaleDateString() : (d.downloadedAt?.toDate ? d.downloadedAt.toDate().toLocaleDateString() : "Just now")}
                                                </p>
                                                <p className="text-xs font-medium text-blue-400">
                                                    Download Count: {d.downloadCount || 1}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <Link to={`/project/${d.projectId}`} className="text-sm text-purple-400 hover:text-purple-300 underline">View</Link>
                                            <button onClick={() => handleDeleteDownload(d.id)} className="text-gray-500 hover:text-red-500 p-2 opacity-50 group-hover:opacity-100 transition-all" title="Remove"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="text-gray-500 p-8 text-center">No downloads yet.</p>}
                    </div>
                </section>
            </div>
        </div>
    );
}
