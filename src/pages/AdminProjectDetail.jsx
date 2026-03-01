import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { db, functions, auth } from "../firebase";
import { doc, updateDoc, serverTimestamp, onSnapshot, setDoc, collection } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import {
    ArrowLeft,
    Clock,
    User,
    Mail,
    GraduationCap,
    Tag,
    Layers,
    FileText,
    Image as ImageIcon,
    Github,
    Globe,
    Download,
    CheckCircle2,
    XCircle,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    X,
    Eye,
    Edit2,
    Save
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { debugLog } from "../utils/logger";

export default function AdminProjectDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { role } = useAuth();
    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [downloading, setDownloading] = useState(false);
    const [rejectionModal, setRejectionModal] = useState(false);
    const [rejectionReason, setRejectionReason] = useState("");
    const [viewerContext, setViewerContext] = useState({ images: [], index: 0, open: false });

    // --- Edit Mode State ---
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({
        title: "",
        description: "",
        githubUrl: "",
        liveDemoUrl: "",
        category: "",
        academicLevel: "",
        techStack: []
    });
    const [errors, setErrors] = useState({});

    useEffect(() => {
        // Strict Security Check: Redirect if not admin
        if (!loading && (!role || role !== "admin")) {
            toast.error("Unauthorized: Admin access required");
            navigate("/dashboard");
            return;
        }

        const docRef = doc(db, "projectSubmissions", id);

        // Use onSnapshot for real-time updates
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = { id: docSnap.id, ...docSnap.data() };
                setProject(data);

                // Initialize edit form only if NOT currently editing or if project data changed significantly
                setEditForm(prev => {
                    if (isEditing) return prev;
                    return {
                        title: data.title || "",
                        description: data.description || "",
                        githubUrl: data.githubUrl || "",
                        liveDemoUrl: data.liveDemoUrl || "",
                        category: data.category || "",
                        academicLevel: data.academicLevel || "",
                        techStack: data.techStack || []
                    };
                });
            } else {
                toast.error("Project not found");
                navigate("/admin/submissions-history");
            }
            setLoading(false);
        }, (error) => {
            console.error("Error listening to project:", error);
            toast.error("Failed to load project details");
            setLoading(false);
        });

        return () => unsubscribe();
    }, [id, navigate, role, loading]);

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

    const handleApprove = async () => {
        if (!window.confirm("Are you sure you want to approve this project? The developer will be notified to wait 24-48 hours.")) return;
        setProcessing(true);
        const toastId = toast.loading("Approving project...");
        try {
            await updateDoc(doc(db, "projectSubmissions", id), {
                status: "approved",
                isPublished: false,
                approvedAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            });
            setProject(prev => ({ ...prev, status: "approved", isPublished: false }));
            toast.success("Project approved!", { id: toastId });
        } catch (error) {
            console.error("Approval error:", error);
            toast.error("Failed to approve project", { id: toastId });
        } finally {
            setProcessing(false);
        }
    };

    const handlePublish = async () => {
        if (!window.confirm("Publish this project to the gallery? It will use the same files as the submission.")) return;
        setProcessing(true);
        const toastId = toast.loading("Publishing to gallery...");
        try {
            // 1. Create the project document in 'projects' collection
            const projectsRef = collection(db, "projects");

            // Reuse submission ID or let Firestore generate? 
            // Better to use submission ID for traceability if possible, 
            // but normally projects may have their own IDs. 
            // For single-storage, we MUST use the same ID if paths are project-files/{id}.zip
            // Actually Upload.jsx used submissionId.

            const projectPayload = {
                title: project.title,
                description: project.description,
                category: project.category,
                academicLevel: project.academicLevel,
                techStack: project.techStack,
                githubUrl: project.githubUrl,
                liveDemoUrl: project.liveDemoUrl,
                zipUrl: project.zipUrl,
                zipPath: project.zipPath || project.zipStoragePath || null,
                screenshots: project.screenshots,
                screenshotPaths: project.screenshotPaths || [],
                submittedBy: project.submittedBy,
                submittedByName: project.submittedByName,
                submittedByEmail: project.submittedByEmail,
                views: 0
            };

            const publishProjectFn = httpsCallable(functions, 'publishProject');
            const result = await publishProjectFn({
                submissionId: id,
                projectData: projectPayload
            });

            if (result.data.success) {
                setProject(prev => ({ ...prev, isPublished: true, status: "published" }));
                toast.success("Project published successfully!", { id: toastId });
            } else {
                throw new Error(result.data.message || "Failed to publish");
            }

        } catch (error) {
            console.error("Publishing error:", error);
            if (error.code === 'functions/permission-denied') {
                toast.error("Permissions stale. Refreshing...", { id: toastId });
                await auth.currentUser.getIdToken(true);
                toast.success("Permissions updated. Please try again.", { id: toastId });
            } else {
                toast.error("Failed to publish project: " + error.message, { id: toastId });
            }
        } finally {
            setProcessing(false);
        }
    };

    const handleReject = async () => {
        if (!rejectionReason.trim()) {
            toast.error("Please provide a reason for rejection");
            return;
        }

        if (!window.confirm("Are you sure you want to REJECT this project? All uploaded files (ZIP and Screenshots) will be PERMANENTLY deleted. This cannot be undone.")) return;

        setProcessing(true);
        const toastId = toast.loading("Rejecting project and deleting files...");
        try {
            const rejectSubmissionFn = httpsCallable(functions, 'rejectSubmission');
            const result = await rejectSubmissionFn({
                submissionId: id,
                rejectionReason: rejectionReason.trim()
            });

            if (result.data.success) {
                // UI will update automatically via onSnapshot
                setRejectionModal(false);
                toast.success("Project rejected and files deleted.", { id: toastId });
            } else {
                throw new Error(result.data.message || "Rejection failed");
            }
        } catch (error) {
            console.error("Rejection error:", error);
            if (error.code === 'functions/permission-denied') {
                toast.error("Permissions stale. Refreshing...", { id: toastId });
                await auth.currentUser.getIdToken(true);
                toast.success("Permissions updated. Please try again.", { id: toastId });
            } else {
                toast.error("Failed to reject project: " + error.message, { id: toastId });
            }
        } finally {
            setProcessing(false);
        }
    };



    const validateForm = () => {
        const newErrors = {};
        if (!editForm.title || editForm.title.length < 5 || editForm.title.length > 80) {
            newErrors.title = "Title must be between 5-80 characters";
        }
        if (!editForm.description || editForm.description.length < 100) {
            newErrors.description = "Description must be at least 100 characters";
        }
        if (editForm.githubUrl && !editForm.githubUrl.startsWith("https://github.com/")) {
            newErrors.githubUrl = "GitHub URL must start with https://github.com/";
        }
        if (!editForm.techStack || editForm.techStack.length < 1) {
            newErrors.techStack = "At least one technology is required";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = async () => {
        if (role !== "admin") {
            toast.error("Security check failed: Admin role required.");
            return;
        }

        if (!validateForm()) {
            toast.error("Please fix the errors before saving.");
            return;
        }

        setProcessing(true);
        const toastId = toast.loading("Saving changes...");
        try {
            const updateData = {
                title: editForm.title,
                description: editForm.description,
                githubUrl: editForm.githubUrl,
                liveDemoUrl: editForm.liveDemoUrl,
                category: editForm.category,
                academicLevel: editForm.academicLevel,
                techStack: editForm.techStack,
                updatedAt: serverTimestamp(),
                editedByAdmin: true
            };

            await updateDoc(doc(db, "projectSubmissions", id), updateData);
            setProject(prev => ({ ...prev, ...updateData }));
            setIsEditing(false);
            toast.success("Project updated successfully.", { id: toastId });
        } catch (error) {
            console.error("Update error:", error);
            toast.error("Failed to update project", { id: toastId });
        } finally {
            setProcessing(false);
        }
    };

    const handleCancel = () => {
        setEditForm({
            title: project.title || "",
            description: project.description || "",
            githubUrl: project.githubUrl || "",
            liveDemoUrl: project.liveDemoUrl || "",
            category: project.category || "",
            academicLevel: project.academicLevel || "",
            techStack: project.techStack || []
        });
        setErrors({});
        setIsEditing(false);
    };

    // --- Screenshot Viewer Handlers ---
    const handleOpenViewer = (images, index) => {
        setViewerContext({ images, index, open: true });
    };

    const handleDownloadSource = async () => {
        if (downloading) return;
        setDownloading(true);
        const toastId = toast.loading("Generating admin signed URL...");
        try {
            const secureDownloadFn = httpsCallable(functions, 'secureDownload');
            const result = await secureDownloadFn({ projectId: id });
            if (result.data.success && result.data.url) {
                window.open(result.data.url, '_blank');
                toast.success("Download started!", { id: toastId });
            } else {
                throw new Error(result.data.message || "Failed to get download URL");
            }
        } catch (error) {
            console.error("Admin download error:", error);
            if (error.code === 'functions/permission-denied') {
                toast.error("Permissions stale. Refreshing...", { id: toastId });
                await auth.currentUser.getIdToken(true);
                toast.success("Permissions updated. Please try again.", { id: toastId });
            } else {
                toast.error("Download failed: " + error.message, { id: toastId });
            }
        } finally {
            setDownloading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#0a0a0a] p-8 flex flex-col items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500 mb-4"></div>
                <p className="text-gray-400 font-bold animate-pulse">Loading submission data...</p>
            </div>
        );
    }

    if (!project) return null;

    return (
        <div className="min-h-screen bg-[#0a0a0a] text-white p-6 md:p-12">
            <div className="max-w-5xl mx-auto">
                {/* Header/Back Navigation */}
                <div className="mb-12">
                    <button
                        onClick={() => navigate("/admin/submissions-history")}
                        className="flex items-center gap-2 text-gray-400 hover:text-purple-400 transition-colors mb-8 group"
                    >
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        <span className="font-bold">Back to Submissions</span>
                    </button>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex-1">
                            <div className="flex items-center gap-4 mb-3">
                                {isEditing ? (
                                    <div className="flex-1 space-y-2">
                                        <input
                                            type="text"
                                            value={editForm.title}
                                            onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                                            className={`w-full bg-white/5 border ${errors.title ? 'border-red-500' : 'border-white/10'} rounded-xl p-3 text-2xl font-black focus:outline-none focus:border-purple-500`}
                                            placeholder="Project Title"
                                        />
                                        {errors.title && <p className="text-red-500 text-xs px-1 font-bold">{errors.title}</p>}
                                    </div>
                                ) : (
                                    <h1 className="text-4xl md:text-5xl font-black text-white">{project.title}</h1>
                                )}
                                <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border transition-all duration-500 ${project.status === 'approved'
                                    ? project.isPublished
                                        ? 'bg-purple-500/20 text-purple-400 border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.1)]'
                                        : 'bg-green-500/10 text-green-400 border-green-500/20'
                                    : project.status === 'rejected'
                                        ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                        : 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                                    }`}>
                                    {project.status === 'pending' ? 'Under Review' : project.isPublished ? 'Published' : project.status}
                                </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-gray-500 font-medium">
                                <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4" />
                                    <span>Submitted on {formatDate(project.createdAt)}</span>
                                </div>
                                {project.updatedAt && project.updatedAt.seconds !== project.createdAt?.seconds && (
                                    <div className="flex items-center gap-2 text-purple-400/80">
                                        <Clock className="w-4 h-4" />
                                        <span>Last Updated: {formatDate(project.updatedAt)}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Admin Action Bar */}
                        <div className="flex items-center gap-3">
                            {isEditing ? (
                                <>
                                    <button
                                        onClick={handleSave}
                                        disabled={processing}
                                        className="flex items-center gap-2 bg-green-500/20 text-green-400 hover:bg-green-500/30 border border-green-500/30 px-6 py-2.5 rounded-xl font-black transition-all"
                                    >
                                        <Save className="w-5 h-5" /> Save Changes
                                    </button>
                                    <button
                                        onClick={handleCancel}
                                        disabled={processing}
                                        className="bg-white/5 hover:bg-white/10 text-gray-400 px-6 py-2.5 rounded-xl font-bold transition-all"
                                    >
                                        Cancel
                                    </button>
                                </>
                            ) : (
                                <button
                                    onClick={() => setIsEditing(true)}
                                    className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 px-6 py-2.5 rounded-xl font-black transition-all group"
                                >
                                    <Edit2 className="w-5 h-5 text-gray-500 group-hover:text-purple-400 transition-colors" />
                                    <span>Edit Project</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Left Column: Details */}
                    <div className="lg:col-span-2 space-y-10">
                        {/* Author Info Card */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/5 rounded-full blur-3xl -z-10 translate-x-1/2 -translate-y-1/2"></div>
                            <h2 className="text-xl font-bold flex items-center gap-3 mb-8 text-white/90">
                                <User className="w-6 h-6 text-purple-500" /> Author Information
                            </h2>
                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                                            <User className="w-6 h-6 text-gray-400" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 mb-1">Full Name</p>
                                            <p className="font-bold text-white truncate">{project.submittedByName || "N/A"}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                                            <Mail className="w-6 h-6 text-gray-400" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 mb-1">Email Address</p>
                                            <p className="font-bold text-white truncate">{project.submittedByEmail || "N/A"}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                                            <Tag className="w-6 h-6 text-gray-400" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 mb-1">Category</p>
                                            {isEditing ? (
                                                <select
                                                    value={editForm.category}
                                                    onChange={(e) => setEditForm(prev => ({ ...prev, category: e.target.value }))}
                                                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white font-bold focus:outline-none focus:border-purple-500"
                                                >
                                                    <option value="Web">Web</option>
                                                    <option value="Mobile">Mobile</option>
                                                    <option value="Desktop">Desktop</option>
                                                    <option value="AI / ML">AI / ML</option>
                                                    <option value="Blockchain">Blockchain</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            ) : (
                                                <p className="font-bold text-white truncate">{project.category || "N/A"}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                                            <GraduationCap className="w-6 h-6 text-gray-400" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 mb-1">Academic Level</p>
                                            {isEditing ? (
                                                <select
                                                    value={editForm.academicLevel}
                                                    onChange={(e) => setEditForm(prev => ({ ...prev, academicLevel: e.target.value }))}
                                                    className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white font-bold focus:outline-none focus:border-purple-500"
                                                >
                                                    <option value="School / Junior College">School / Junior College</option>
                                                    <option value="Undergraduate (UG)">Undergraduate (UG)</option>
                                                    <option value="Postgraduate (PG)">Postgraduate (PG)</option>
                                                    <option value="Freelancer / Professional">Freelancer / Professional</option>
                                                </select>
                                            ) : (
                                                <p className="font-bold text-white truncate">{project.academicLevel || "N/A"}</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Tech Stack */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
                            <h2 className="text-xl font-bold flex items-center gap-3 mb-8 text-white/90">
                                <Layers className="w-6 h-6 text-purple-500" /> Tech Stack
                            </h2>
                            {isEditing ? (
                                <div className="space-y-4">
                                    <div className="flex flex-wrap gap-2">
                                        {editForm.techStack.map((tech, i) => (
                                            <span key={i} className="px-4 py-2 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-xl text-sm font-bold flex items-center gap-2 group/tag">
                                                {tech}
                                                <button
                                                    onClick={() => setEditForm(prev => ({ ...prev, techStack: prev.techStack.filter((_, idx) => idx !== i) }))}
                                                    className="hover:text-red-400 transition-colors"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </span>
                                        ))}
                                    </div>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="Add tech (e.g. React, Node.js)"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    const val = e.target.value.trim();
                                                    if (val && !editForm.techStack.includes(val)) {
                                                        setEditForm(prev => ({ ...prev, techStack: [...prev.techStack, val] }));
                                                        e.target.value = '';
                                                    }
                                                }
                                            }}
                                            className="bg-white/5 border border-white/10 rounded-lg p-2 text-white text-sm focus:outline-none focus:border-purple-500 flex-1"
                                        />
                                        <span className="text-[10px] text-gray-500 flex items-center italic">Press Enter to add</span>
                                    </div>
                                    {errors.techStack && <p className="text-red-500 text-xs font-bold">{errors.techStack}</p>}
                                </div>
                            ) : (
                                <div className="flex flex-wrap gap-2">
                                    {project.techStack?.map((tech, i) => (
                                        <span key={i} className="px-4 py-2 bg-purple-500/10 text-purple-300 border border-purple-500/20 rounded-xl text-sm font-bold">
                                            {tech}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Description */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
                            <h2 className="text-xl font-bold flex items-center gap-3 mb-8 text-white/90">
                                <FileText className="w-6 h-6 text-purple-500" /> Full Description
                            </h2>
                            {isEditing ? (
                                <div className="space-y-2">
                                    <textarea
                                        value={editForm.description}
                                        onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                                        className={`w-full min-h-[300px] bg-white/5 border ${errors.description ? 'border-red-500' : 'border-white/10'} rounded-2xl p-6 text-gray-300 leading-relaxed focus:outline-none focus:border-purple-500 resize-none italic`}
                                        placeholder="Detailed description..."
                                    />
                                    {errors.description && <p className="text-red-500 text-xs font-bold">{errors.description}</p>}
                                </div>
                            ) : (
                                <p className="text-gray-400 leading-relaxed whitespace-pre-wrap italic">
                                    {project.description || "No description provided."}
                                </p>
                            )}
                        </section>

                        {/* Screenshots */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
                            <div className="flex items-center justify-between mb-8">
                                <h2 className="text-xl font-bold flex items-center gap-3 text-white/90">
                                    <ImageIcon className="w-6 h-6 text-purple-500" /> Screenshot Gallery
                                </h2>
                                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                                    {project.screenshots?.length || 0} Images
                                </span>
                            </div>
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                                {project.screenshots?.map((url, i) => (
                                    <div
                                        key={i}
                                        onClick={() => handleOpenViewer(project.screenshots, i)}
                                        className="aspect-video rounded-2xl overflow-hidden border border-white/10 cursor-pointer group relative"
                                    >
                                        <img src={url} alt={`Screenshot ${i + 1}`} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <Eye className="w-6 h-6 text-white" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>

                    {/* Right Column: Sidebar Actions */}
                    <div className="space-y-8">
                        {/* Resource Links */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl">
                            <h2 className="text-lg font-bold mb-6 text-white/90">Resources</h2>
                            <div className="space-y-4">
                                {project.zipUrl || project.fileURL || project.zipURL ? (
                                    <button
                                        onClick={handleDownloadSource}
                                        disabled={downloading}
                                        className="flex items-center justify-between w-full p-4 bg-purple-600/10 hover:bg-purple-600/20 text-purple-400 border border-purple-500/20 rounded-2xl transition-all group disabled:opacity-50"
                                    >
                                        <div className="flex items-center gap-3 font-bold text-sm">
                                            {downloading ? (
                                                <div className="w-5 h-5 border-2 border-purple-500 border-t-transparent animate-spin rounded-full"></div>
                                            ) : (
                                                <Download className="w-5 h-5" />
                                            )}
                                            Source Code (ZIP)
                                        </div>
                                        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                ) : (
                                    <div className="flex items-center gap-3 w-full p-4 bg-white/5 text-gray-600 border border-white/5 rounded-2xl cursor-not-allowed opacity-50 font-bold text-sm">
                                        <Download className="w-5 h-5" /> ZIP Missing
                                    </div>
                                )}

                                {project.githubUrl || isEditing ? (
                                    <div className="space-y-2">
                                        {isEditing ? (
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-2 p-3 bg-white/5 border border-white/10 rounded-2xl">
                                                    <Github className="w-5 h-5 text-gray-400" />
                                                    <input
                                                        type="text"
                                                        value={editForm.githubUrl}
                                                        onChange={(e) => setEditForm(prev => ({ ...prev, githubUrl: e.target.value }))}
                                                        className={`bg-transparent border-none text-white text-sm focus:outline-none flex-1`}
                                                        placeholder="GitHub URL (https://github.com/...)"
                                                    />
                                                </div>
                                                {errors.githubUrl && <p className="text-red-500 text-xs font-bold">{errors.githubUrl}</p>}
                                            </div>
                                        ) : (
                                            <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between w-full p-4 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-2xl transition-all group">
                                                <div className="flex items-center gap-3 font-bold text-sm">
                                                    <Github className="w-5 h-5" /> GitHub Repository
                                                </div>
                                                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                            </a>
                                        )}
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-3 w-full p-4 bg-white/5 text-gray-600 border border-white/5 rounded-2xl cursor-not-allowed opacity-50 font-bold text-sm">
                                        <Github className="w-5 h-5" /> GitHub Missing
                                    </div>
                                )}

                                {project.liveDemoUrl || isEditing ? (
                                    <div className="space-y-2">
                                        {isEditing ? (
                                            <div className="flex items-center gap-2 p-3 bg-white/5 border border-white/10 rounded-2xl">
                                                <Globe className="w-5 h-5 text-blue-400" />
                                                <input
                                                    type="text"
                                                    value={editForm.liveDemoUrl}
                                                    onChange={(e) => setEditForm(prev => ({ ...prev, liveDemoUrl: e.target.value }))}
                                                    className={`bg-transparent border-none text-white text-sm focus:outline-none flex-1`}
                                                    placeholder="Live Demo URL (https://...)"
                                                />
                                            </div>
                                        ) : (
                                            <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between w-full p-4 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-2xl transition-all group">
                                                <div className="flex items-center gap-3 font-bold text-sm">
                                                    <Globe className="w-5 h-5 text-blue-400" /> Live Demo
                                                </div>
                                                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                            </a>
                                        )}
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-3 w-full p-4 bg-white/5 text-gray-600 border border-white/5 rounded-2xl cursor-not-allowed opacity-50 font-bold text-sm">
                                        <Globe className="w-5 h-5" /> Live Demo Missing
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Moderation Controls */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl">
                            <h2 className="text-lg font-bold mb-6 text-white/90">Moderation</h2>

                            {project.status === 'pending' ? (
                                <div className="space-y-4">
                                    <button
                                        onClick={handleApprove}
                                        disabled={processing}
                                        className="w-full py-4 bg-green-500 hover:bg-green-600 text-white rounded-2xl font-black shadow-lg shadow-green-500/20 transition-all flex items-center justify-center gap-2"
                                    >
                                        <CheckCircle2 className="w-5 h-5" /> Approve Submission
                                    </button>
                                    <button
                                        onClick={() => setRejectionModal(true)}
                                        disabled={processing}
                                        className="w-full py-4 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-500 rounded-2xl font-black transition-all flex items-center justify-center gap-2"
                                    >
                                        <XCircle className="w-5 h-5" /> Reject Submission
                                    </button>
                                </div>
                            ) : project.status === 'approved' ? (
                                <div className="space-y-6">
                                    <div className="p-6 bg-green-500/10 border border-green-500/20 rounded-[2rem] text-center">
                                        <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <CheckCircle2 className="w-6 h-6 text-green-500" />
                                        </div>
                                        <p className="text-green-400 font-black mb-1">PROJECT APPROVED</p>
                                        <p className="text-xs text-green-500/70">{formatDate(project.approvedAt)}</p>
                                    </div>

                                    {!project.isPublished ? (
                                        <button
                                            onClick={handlePublish}
                                            disabled={processing}
                                            className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-2xl font-black shadow-lg shadow-purple-500/20 transition-all flex items-center justify-center gap-2"
                                        >
                                            <Globe className="w-5 h-5" /> Mark as Published
                                        </button>
                                    ) : (
                                        <div className="p-6 bg-purple-500/10 border border-purple-500/20 rounded-[2rem] text-center">
                                            <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <Globe className="w-6 h-6 text-purple-400" />
                                            </div>
                                            <p className="text-purple-400 font-black mb-1">PUBLISHED TO GALLERY</p>
                                            <p className="text-xs text-purple-500/70">{formatDate(project.publishedAt)}</p>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-[2rem]">
                                        <div className="flex items-center gap-3 text-red-400 mb-4">
                                            <AlertCircle className="w-6 h-6" />
                                            <span className="font-black">REJECTED</span>
                                        </div>
                                        <p className="text-sm text-red-400/80 italic leading-relaxed">
                                            "{project.rejectionReason || "No reason specified."}"
                                        </p>
                                    </div>
                                </div>
                            )}
                        </section>


                    </div>
                </div>
            </div>

            {/* REJECTION MODAL */}
            {rejectionModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setRejectionModal(false)}></div>
                    <div className="bg-[#131313] border border-white/10 rounded-[2.5rem] p-8 md:p-10 w-full max-w-lg relative z-10 animate-in fade-in zoom-in duration-300 shadow-2xl">
                        <h2 className="text-2xl font-black text-white mb-2">Reject Submission</h2>
                        <p className="text-gray-400 text-sm mb-6">Please provide a reason to help the developer improve their submission.</p>

                        <textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Reason for rejection (e.g., ZIP file corrupted, missing screenshots...)"
                            className="w-full h-40 bg-black/40 border border-white/10 rounded-2xl p-5 text-white focus:outline-none focus:border-red-500 transition-colors placeholder:text-gray-700 mb-6 resize-none italic"
                        />

                        <div className="flex gap-4">
                            <button
                                onClick={() => setRejectionModal(false)}
                                className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-gray-400 font-bold rounded-2xl transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReject}
                                disabled={processing}
                                className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white font-black rounded-2xl transition-all shadow-lg shadow-red-600/20"
                            >
                                Confirm Rejection
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* LIGHTBOX / VIEWER */}
            {viewerContext.open && (
                <div className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 select-none" onClick={() => setViewerContext(p => ({ ...p, open: false }))}>
                    <button className="absolute top-8 right-8 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition-all z-10">
                        <X className="w-8 h-8" />
                    </button>

                    <div className="relative w-full max-w-6xl max-h-screen flex items-center justify-center gap-8" onClick={e => e.stopPropagation()}>
                        {viewerContext.images.length > 1 && (
                            <button
                                onClick={() => setViewerContext(p => ({ ...p, index: (p.index - 1 + p.images.length) % p.images.length }))}
                                className="p-4 bg-white/5 hover:bg-white/10 rounded-full text-white transition-all hidden md:block"
                            >
                                <ChevronLeft className="w-8 h-8" />
                            </button>
                        )}

                        <img
                            src={viewerContext.images[viewerContext.index]}
                            alt="Project Detail"
                            className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl shadow-black animate-in fade-in zoom-in duration-300"
                        />

                        {viewerContext.images.length > 1 && (
                            <button
                                onClick={() => setViewerContext(p => ({ ...p, index: (p.index + 1) % p.images.length }))}
                                className="p-4 bg-white/5 hover:bg-white/10 rounded-full text-white transition-all hidden md:block"
                            >
                                <ChevronRight className="w-8 h-8" />
                            </button>
                        )}
                    </div>

                    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 px-6 py-2 bg-white/10 backdrop-blur-md rounded-full text-gray-400 text-sm font-bold border border-white/10">
                        {viewerContext.index + 1} / {viewerContext.images.length}
                    </div>
                </div>
            )}
        </div>
    );
}
