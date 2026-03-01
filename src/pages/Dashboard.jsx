import { useState, useEffect } from "react";
import { collection, query, getDocs, doc, deleteDoc, updateDoc, addDoc, setDoc, serverTimestamp, orderBy, getDoc, limit, startAfter, getCountFromServer, where, onSnapshot } from "firebase/firestore";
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
import { Package, Eye, Download, Trophy, Star, Clock, Plus, PlusCircle, Search, X, Trash2, Edit2, FileText, Upload, User, ExternalLink, CheckCircle, XCircle, ChevronRight, AlertCircle, Globe } from 'lucide-react';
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
    const [userSubmissions, setUserSubmissions] = useState([]);
    const [submissionsLoading, setSubmissionsLoading] = useState(true);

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
        console: "",
        screenshots: [],
        existingScreenshots: [],
        sourceType: "projectbro",
        authorName: "ProjectBro",
        githubUrl: "",
        liveDemoUrl: "",
        removeExistingFile: false
    });

    const [uploading, setUploading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    // Constants
    const AVAILABLE_LANGUAGES = [
        "JavaScript", "TypeScript", "React", "Next.js", "Vue", "Angular",
        "HTML", "CSS", "Tailwind CSS", "Bootstrap",
        "Node.js", "Express", "Python", "Django", "Flask",
        "Java", "Spring", "C", "C++", "C#", ".NET",
        "PHP", "Laravel", "Ruby", "Ruby on Rails",
        "Go", "Rust", "Swift", "Kotlin",
        "Dart", "Flutter", "React Native",
        "SQL", "MySQL", "PostgreSQL", "MongoDB", "Firebase",
        "AWS", "Docker", "Other"
    ];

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

    // 3. Submissions Fetching Effect (Limited to 3 for Dashboard)
    useEffect(() => {
        if (!user || role === "admin" || verificationRequired) return;

        const q = query(
            collection(db, "projectSubmissions"),
            where("submittedBy", "==", user.uid),
            orderBy("createdAt", "desc"),
            limit(3)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setUserSubmissions(data);
            setSubmissionsLoading(false);
        }, (error) => {
            console.error("Error fetching submissions:", error);
            setSubmissionsLoading(false);
        });

        // Effect to fetch total count separately for stats
        const fetchTotalCount = async () => {
            const countQ = query(collection(db, "projectSubmissions"), where("submittedBy", "==", user.uid));
            const countSnap = await getDocs(countQ);
            const allSubmissions = countSnap.docs.map(doc => doc.data());

            setSubmissionStats({
                total: allSubmissions.length,
                approved: allSubmissions.filter(s => s.status === 'approved').length,
                published: allSubmissions.filter(s => s.isPublished === true).length,
                pending: allSubmissions.filter(s => s.status === 'pending').length,
                rejected: allSubmissions.filter(s => s.status === 'rejected').length
            });
        };
        fetchTotalCount();

        return () => unsubscribe();
    }, [user, role, verificationRequired]);

    const [submissionStats, setSubmissionStats] = useState({
        total: 0,
        approved: 0,
        published: 0,
        pending: 0,
        rejected: 0
    });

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
            // 1. Fetch User Profile for Recently Viewed
            const userRef = doc(db, "users", uid);
            const userSnap = await getDoc(userRef);

            let recentlyViewed = [];
            let starred = [];
            let downloads = [];

            if (userSnap.exists()) {
                const userData = userSnap.data();
                const viewedIds = userData.recentlyViewed || [];

                if (viewedIds.length > 0) {
                    const viewedProjectsSnap = await getDocs(query(collection(db, "projects"), where("__name__", "in", viewedIds)));
                    const viewedMap = {};
                    viewedProjectsSnap.forEach(doc => {
                        viewedMap[doc.id] = { projectId: doc.id, ...doc.data() };
                    });
                    // IMPORTANT: Map back to maintain the order from viewedIds array
                    recentlyViewed = viewedIds.map(id => viewedMap[id]).filter(Boolean);
                }
            }

            // 2. Fetch Downloads
            const downloadsSnap = await getDocs(query(collection(db, "users", uid, "downloads"), orderBy("lastDownloadedAt", "desc"), limit(5)));
            downloads = downloadsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

            // 3. Fetch Starred (Favorites) preview for dashboard
            const starredSnap = await getDocs(query(collection(db, "users", uid, "starred"), orderBy("starredAt", "desc"), limit(3)));
            const starredIds = starredSnap.docs.map(d => d.data().projectId);

            if (starredIds.length > 0) {
                const starredProjectsSnap = await getDocs(query(collection(db, "projects"), where("__name__", "in", starredIds)));
                const starredMap = {};
                starredProjectsSnap.forEach(doc => {
                    starredMap[doc.id] = { projectId: doc.id, ...doc.data() };
                });
                starred = starredIds.map(id => starredMap[id]).filter(Boolean);
            }

            setUserData({ recentlyViewed, downloads, starred });

        } catch (error) {
            if (error.code !== 'permission-denied') {
                if (import.meta.env.DEV) {
                    errorLog("User Fetch Error:", error);
                }
                toast.error("Failed to load your history.");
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
            title: "", description: "", category: "Web", language: "JavaScript", languages: ["JavaScript"], file: null, screenshots: [], existingScreenshots: [], existingScreenshotPaths: [],
            sourceType: "projectbro",
            authorName: "ProjectBro",
            githubUrl: "",
            liveDemoUrl: "",
            removeExistingFile: false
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

            screenshots: [],
            existingScreenshots: project.screenshots || [],
            existingScreenshotPaths: project.screenshotPaths || [],
            sourceType: project.sourceType || "projectbro",
            authorName: project.authorName || "ProjectBro",
            githubUrl: project.githubUrl || "",
            liveDemoUrl: project.liveDemoUrl || "",
            removeExistingFile: false
        });
        setIsModalOpen(true);
    };



    const handleModalSubmit = async (e) => {
        if (e) e.preventDefault();
        if (!user) {
            toast.error("You must be logged in to perform this action.");
            return;
        }

        setUploading(true);
        const toastId = toast.loading(modalMode === "create" ? "Creating project..." : "Updating project...");
        setUploading(true);

        try {
            // 0. Initial Size Validation
            if (modalForm.file && modalForm.file.size > 20 * 1024 * 1024) {
                toast.error("ZIP file must be less than 20MB.", { id: toastId });
                setUploading(false);
                return;
            }
            if (modalForm.screenshots && modalForm.screenshots.some(s => s.size > 2 * 1024 * 1024)) {
                toast.error("Each screenshot must be less than 2MB.", { id: toastId });
                setUploading(false);
                return;
            }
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
                    // Standardize path for manual creation too: project-files/{id}/{name}
                    const fileId = modalMode === "create" ? `manual_${Date.now()}` : editingProject.id;
                    const fullPath = `project-files/${fileId}/${modalForm.file.name}`;
                    const fileRef = ref(storage, fullPath);
                    const snapshot = await uploadBytes(fileRef, modalForm.file);
                    fileURL = await getDownloadURL(snapshot.ref);
                    filePath = snapshot.ref.fullPath;
                    fileName = modalForm.file.name;
                } catch (storageErr) {
                    errorLog("ZIP Upload Failed:", storageErr);
                    throw storageErr;
                }
            } else if (modalMode === "edit" && modalForm.removeExistingFile && editingProject.filePath) {
                // 2b. Cleanup OLD ZIP if marked for removal and NO new file uploaded
                try {
                    const oldFileRef = ref(storage, editingProject.filePath);
                    await deleteObject(oldFileRef);
                    debugLog("Successfully removed existing ZIP file:", editingProject.filePath);
                } catch (cleanupErr) {
                    if (cleanupErr.code !== 'storage/object-not-found') {
                        errorLog("Non-fatal error removing existing ZIP:", cleanupErr);
                    }
                }
                fileURL = "";
                filePath = null;
                fileName = null;
            }

            // 3. Upload New Screenshots
            if (modalForm.screenshots && modalForm.screenshots.length > 0) {
                const options = { maxSizeMB: 0.3, maxWidthOrHeight: 1280, useWebWorker: true, fileType: 'image/webp' };
                const newUploads = await Promise.all(modalForm.screenshots.map(async (file, index) => {
                    try {
                        const compressedFile = await imageCompression(file, options);
                        const fileId = modalMode === "create" ? `manual_${Date.now()}` : editingProject.id;
                        // Standardize folder naming: project-screenshots/{id}/screenshot-{i}.webp
                        const ssPath = `project-screenshots/${fileId}/screenshot-${Date.now()}_${index}.webp`;
                        const ssRef = ref(storage, ssPath);
                        const metadata = { customMetadata: { processed: "true" } };
                        const snapshot = await uploadBytes(ssRef, compressedFile, metadata);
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

                fileURL,
                fileName,
                filePath,
                zipUrl: fileURL, // Standardized field
                zipPath: filePath, // Standardized field
                screenshots: screenshotURLs,
                screenshotPaths,
                sourceType: modalForm.sourceType,
                authorName: modalForm.sourceType === "projectbro" ? "ProjectBro" : modalForm.authorName,
                githubUrl: modalForm.githubUrl || "",
                liveDemoUrl: modalForm.liveDemoUrl || "",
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
            />
        );
    }

    // --- User View ---
    const getStatusColor = (status, isPublished) => {
        if (status === "approved" && isPublished) return "bg-purple-500/20 text-purple-400 border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.1)]";
        switch (status) {
            case "approved": return "bg-green-500/10 text-green-400 border-green-500/20";
            case "rejected": return "bg-red-500/10 text-red-400 border-red-500/20";
            default: return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
        }
    };

    const getStatusIcon = (status, isPublished) => {
        if (status === "approved" && isPublished) return <Globe className="w-4 h-4" />;
        switch (status) {
            case "approved": return <CheckCircle className="w-4 h-4" />;
            case "rejected": return <XCircle className="w-4 h-4" />;
            default: return <Clock className="w-4 h-4" />;
        }
    };

    const getStatusLabel = (status, isPublished) => {
        if (status === "approved" && isPublished) return "Published";
        switch (status) {
            case "approved": return "Approved";
            case "rejected": return "Rejected";
            default: return "Under Review";
        }
    };

    return (
        <div className="min-h-screen p-8 bg-[#0a0a0a]">
            {/* User Dashboard Header */}
            <div className="max-w-7xl mx-auto mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-bold text-white mb-2 text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-500">Welcome back, {user?.displayName || "User"}</h1>
                    <p className="text-gray-400">Manage your projects and track submission status.</p>
                </div>
                <Link to="/upload" className="flex items-center gap-3 bg-gradient-to-r from-purple-600 via-purple-500 to-blue-600 hover:from-purple-500 hover:via-purple-400 hover:to-blue-500 text-white px-8 py-4.5 rounded-[1.25rem] font-extrabold transition-all shadow-2xl shadow-purple-900/40 hover:shadow-purple-500/50 hover:-translate-y-1.5 active:scale-[0.98] w-fit ring-1 ring-white/10 group">
                    <div className="bg-white/10 p-1.5 rounded-lg group-hover:bg-white/20 transition-colors">
                        <Plus className="w-5 h-5" />
                    </div>
                    <span className="text-lg tracking-tight">Upload Project</span>
                </Link>
            </div>

            <div className="max-w-7xl mx-auto space-y-16">
                {/* Section 2: Submission Stats Cards */}
                <section>
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                        {[
                            { label: "Total", value: submissionStats.total, icon: Package, color: "text-purple-400", bg: "bg-purple-500/10" },
                            { label: "Approved", value: submissionStats.approved, icon: CheckCircle, color: "text-green-400", bg: "bg-green-500/10" },
                            { label: "Published", value: submissionStats.published, icon: Globe, color: "text-blue-400", bg: "bg-blue-500/10" },
                            { label: "Pending", value: submissionStats.pending, icon: Clock, color: "text-yellow-400", bg: "bg-yellow-500/10" },
                            { label: "Rejected", value: submissionStats.rejected, icon: XCircle, color: "text-red-400", bg: "bg-red-500/10" }
                        ].map((stat, i) => (
                            <div key={i} className="bg-[#131313] border border-white/5 rounded-2xl p-4 flex flex-col items-center text-center group hover:border-white/10 transition-colors shadow-lg">
                                <div className={`${stat.bg} ${stat.color} p-3 rounded-xl mb-3 group-hover:scale-110 transition-transform`}>
                                    <stat.icon className="w-5 h-5" />
                                </div>
                                <span className="text-3xl font-extrabold text-white mb-1">{stat.value}</span>
                                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">{stat.label}</span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Section 3: My Submissions (PRIMARY SECTION) */}
                <section>
                    <div className="mb-8 flex justify-between items-end">
                        <div>
                            <h2 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                                <PlusCircle className="w-8 h-8 text-purple-500" />
                                My Submissions
                            </h2>
                            <p className="text-gray-400">Track the status of your uploaded projects.</p>
                        </div>
                        <Link to="/dashboard/submissions" className="text-sm font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors">
                            View All Submissions <ChevronRight className="w-4 h-4" />
                        </Link>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {submissionsLoading ? (
                            Array(3).fill(0).map((_, i) => (
                                <div key={i} className="bg-[#131313] border border-white/5 rounded-2xl p-6 h-48 animate-pulse"></div>
                            ))
                        ) : userSubmissions.length === 0 ? (
                            <div className="md:col-span-2 lg:col-span-3 bg-[#131313] border border-white/5 rounded-[2.5rem] p-16 text-center border-dashed">
                                <div className="bg-purple-500/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <AlertCircle className="w-10 h-10 text-gray-600" />
                                </div>
                                <h3 className="text-white font-bold text-2xl mb-2">No Submissions Found</h3>
                                <p className="text-gray-500 max-w-sm mx-auto mb-8 leading-relaxed text-sm">You haven't submitted any projects yet. Share your work with the community today!</p>
                                <button onClick={() => navigate("/upload")} className="px-8 py-3 bg-white/5 border border-white/10 rounded-xl text-purple-400 hover:bg-white/10 font-bold flex items-center gap-2 mx-auto transition-all">
                                    Submit Your First Project <ChevronRight className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <>
                                {userSubmissions.slice(0, 3).map((item) => (
                                    <div
                                        key={item.id}
                                        onClick={() => navigate(`/dashboard/submissions/${item.id}`)}
                                        className="bg-[#131313] border border-white/5 rounded-2xl p-6 hover:border-purple-500/30 transition-all group relative overflow-hidden flex flex-col h-full shadow-lg hover:shadow-purple-500/5 cursor-pointer"
                                    >
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/5 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2"></div>

                                        <div className="flex items-start gap-4 mb-4">
                                            {item.status !== 'rejected' && item.screenshots && item.screenshots.length > 0 ? (
                                                <div className="w-14 h-14 rounded-xl overflow-hidden border border-white/5 bg-black/20 shrink-0">
                                                    <img src={item.screenshots[0]} alt={item.title} className="h-full w-full object-cover" />
                                                </div>
                                            ) : (
                                                <div className="w-14 h-14 rounded-xl border border-white/5 bg-white/5 flex items-center justify-center shrink-0">
                                                    <FileText className="w-6 h-6 text-gray-600" />
                                                </div>
                                            )}
                                            <div className="min-w-0">
                                                <h3 className="font-bold text-white group-hover:text-purple-400 transition-colors mb-1 truncate" title={item.title}>{item.title}</h3>
                                                <div className="flex items-center gap-2 text-gray-500 text-[10px] font-mono">
                                                    <span>{item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString() : 'Just now'}</span>
                                                    {item.category && (
                                                        <>
                                                            <span className="w-1 h-1 rounded-full bg-gray-700"></span>
                                                            <span className="text-purple-400/80">{item.category}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5 mb-6">
                                            {item.techStack?.slice(0, 3).map((tech, i) => (
                                                <span key={i} className="text-[10px] bg-white/5 text-gray-400 px-2.5 py-1 rounded-md border border-white/5">{tech}</span>
                                            ))}
                                            {item.techStack?.length > 3 && <span className="text-[10px] text-gray-600 flex items-center font-bold">+{item.techStack.length - 3}</span>}
                                        </div>

                                        <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-4">
                                            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all duration-500 ${getStatusColor(item.status, item.isPublished)}`}>
                                                {getStatusIcon(item.status, item.isPublished)}
                                                <span>{getStatusLabel(item.status, item.isPublished)}</span>
                                            </div>
                                            <p className="text-[9px] text-gray-500 italic text-right max-w-[140px]">
                                                {item.status === 'pending' ? 'Review in 24-48h' : (item.status === 'approved' && item.isPublished) ? 'Published to Gallery' : (item.status === 'approved' && !item.isPublished) ? 'Yet to Publish' : 'See rejection details'}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </section>

                <hr className="border-white/5" />

                {/* Section 4: Favorites (SECONDARY) */}
                <section>
                    <div className="flex justify-between items-end mb-6">
                        <h2 className="text-2xl font-bold text-white flex items-center gap-3"><Star className="w-6 h-6 text-yellow-500" /> Your Favorites</h2>
                        {userData.starred.length >= 3 && (
                            <Link to="/favorites" className="text-sm font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors">
                                View All Favorites <ChevronRight className="w-4 h-4" />
                            </Link>
                        )}
                    </div>
                    {userData.starred.length > 0 ? (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {userData.starred.slice(0, 3).map(project => (
                                <div key={project.projectId} onClick={() => navigate(`/project/${project.projectId}`)} className="bg-[#131313] border border-white/5 p-6 rounded-2xl hover:border-purple-500/50 hover:shadow-lg transition cursor-pointer group">
                                    <h3 className="font-bold text-lg mb-2 group-hover:text-purple-400 transition-colors">{project.title}</h3>
                                    <p className="text-gray-400 text-sm line-clamp-2">{project.description}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-[#131313] border border-white/5 rounded-2xl p-10 text-center">
                            <p className="text-gray-500">You have no starred projects yet.</p>
                            <button onClick={() => navigate("/")} className="mt-4 text-purple-400 hover:text-purple-300 font-medium font-bold">Browse Projects &rarr;</button>
                        </div>
                    )}
                </section>

                {/* Section 5: Recently Viewed (SECONDARY) */}
                <section>
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3"><Clock className="w-6 h-6 text-blue-500" /> Recently Viewed</h2>
                    {userData.recentlyViewed.length > 0 ? (
                        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {userData.recentlyViewed.slice(0, 3).map(project => (
                                <div key={project.projectId} onClick={() => navigate(`/project/${project.projectId}`)} className="bg-[#131313] border border-white/5 p-6 rounded-2xl hover:border-blue-500/50 hover:shadow-lg transition cursor-pointer group">
                                    <h3 className="font-bold text-lg mb-2 group-hover:text-blue-400 transition-colors">{project.title}</h3>
                                    <p className="text-gray-400 text-sm line-clamp-2">{project.description}</p>
                                </div>
                            ))}
                        </div>
                    ) : <p className="text-gray-500 italic">No recent history.</p>}
                </section>

                {/* Section 6: Download History (TERTIARY) */}
                <section>
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold text-white flex items-center gap-3"><Download className="w-6 h-6 text-green-500" /> Download History</h2>
                        {userData.downloads.length >= 5 && (
                            <Link to="/download-history" className="text-sm font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 transition-colors">
                                View All History <ExternalLink className="w-4 h-4" />
                            </Link>
                        )}
                    </div>
                    <div className="bg-[#131313]/50 rounded-2xl border border-white/5 overflow-hidden backdrop-blur-md">
                        {userData.downloads.length > 0 ? (
                            <div className="divide-y divide-white/5">
                                {userData.downloads.slice(0, 5).map((d, i) => (
                                    <div key={d.id || i} className="p-4 flex justify-between items-center hover:bg-white/5 transition-colors group">
                                        <div>
                                            <h4 className="font-semibold text-gray-300 group-hover:text-white transition-colors">{d.title || "Untitled"}</h4>
                                            <div className="flex items-center gap-4 mt-1">
                                                <p className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">
                                                    {d.lastDownloadedAt?.toDate ? d.lastDownloadedAt.toDate().toLocaleDateString() : (d.downloadedAt?.toDate ? d.downloadedAt.toDate().toLocaleDateString() : "Just now")}
                                                </p>
                                                <div className="flex items-center gap-1 text-[10px] text-purple-400 font-bold bg-purple-500/5 px-2 py-0.5 rounded-full border border-purple-500/10">
                                                    <Download className="w-3 h-3" /> {d.downloadCount || 1}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <Link to={`/project/${d.projectId}`} className="text-xs font-bold text-purple-400 hover:text-white transition-colors underline underline-offset-4 decoration-purple-500/30">View</Link>
                                            <button onClick={() => handleDeleteDownload(d.id)} className="text-gray-600 hover:text-red-500 p-2 opacity-50 hover:opacity-100 transition-all" title="Remove"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="text-gray-500 p-8 text-center italic">No downloads yet.</p>}
                    </div>
                </section>
            </div>
        </div>
    );
}
