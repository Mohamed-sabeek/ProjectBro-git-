import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { db, functions } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";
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
    Eye
} from "lucide-react";
import toast from "react-hot-toast";

export default function UserProjectDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);
    const [viewerContext, setViewerContext] = useState({ images: [], index: 0, open: false });

    useEffect(() => {
        const docRef = doc(db, "projectSubmissions", id);
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                setProject({ id: docSnap.id, ...docSnap.data() });
            } else {
                toast.error("Project not found");
                navigate("/dashboard/submissions");
            }
            setLoading(false);
        }, (error) => {
            console.error("Error listening to project:", error);
            toast.error("Failed to load project details");
            setLoading(false);
        });

        return () => unsubscribe();
    }, [id, navigate]);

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

    // --- Secure Download Handler ---
    const handleDownloadZip = async () => {
        if (downloading) return;

        setDownloading(true);
        const toastId = toast.loading("Preparing secure download...");

        try {
            const secureDownloadFn = httpsCallable(functions, 'secureDownload');
            const result = await secureDownloadFn({ projectId: id });

            if (result.data.success && result.data.url) {
                const link = document.createElement("a");
                link.href = result.data.url;
                link.target = "_self";
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast.success("Download started!", { id: toastId });
            } else {
                throw new Error(result.data.message || "Failed to get download URL");
            }
        } catch (error) {
            console.error("Download error:", error);
            if (error.code === 'functions/permission-denied') {
                toast.error("Please verify your email to download files.", { id: toastId });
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
                <p className="text-gray-400 font-bold animate-pulse">Loading project details...</p>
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
                        onClick={() => navigate("/dashboard/submissions")}
                        className="flex items-center gap-2 text-gray-400 hover:text-purple-400 transition-colors mb-8 group"
                    >
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        <span className="font-bold">Back to My Submissions</span>
                    </button>

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div>
                            <div className="flex items-center gap-4 mb-3">
                                <h1 className="text-4xl md:text-5xl font-black text-white">{project.title}</h1>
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
                            <div className="flex items-center gap-2 text-gray-500 font-medium">
                                <Clock className="w-4 h-4" />
                                <span>Submitted on {formatDate(project.createdAt)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Rejection Notice */}
                {project.status === 'rejected' && (
                    <div className="mb-10 p-8 bg-red-500/10 border border-red-500/30 rounded-[2.5rem] flex items-start gap-6 animate-in slide-in-from-top-4 duration-500 shadow-2xl shadow-red-500/5">
                        <div className="w-14 h-14 bg-red-500/20 rounded-full flex items-center justify-center shrink-0 border border-red-500/20">
                            <XCircle className="w-7 h-7 text-red-500" />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-red-400 mb-2 uppercase tracking-wide flex items-center gap-2">
                                Project Rejected
                            </h2>
                            <p className="text-red-400/80 italic leading-relaxed text-lg mb-4">
                                "{project.rejectionReason || "This project was rejected by admin."}"
                            </p>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                                Uploaded files are no longer available.
                            </p>
                        </div>
                    </div>
                )}

                <div className="grid lg:grid-cols-3 gap-8">
                    {/* Left Column: Details */}
                    <div className="lg:col-span-2 space-y-10">
                        {/* Summary & Tags Area */}
                        <div className="grid md:grid-cols-2 gap-4">
                            <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl">
                                <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 mb-4 flex items-center gap-2">
                                    <Tag className="w-3 h-3" /> Category
                                </p>
                                <p className="text-xl font-bold text-white">{project.category || "N/A"}</p>
                            </section>
                            <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl">
                                <p className="text-[10px] uppercase tracking-widest font-bold text-gray-500 mb-4 flex items-center gap-2">
                                    <GraduationCap className="w-3 h-3" /> Level
                                </p>
                                <p className="text-xl font-bold text-white">{project.academicLevel || "N/A"}</p>
                            </section>
                        </div>

                        {/* Tech Stack */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
                            <h2 className="text-xl font-bold flex items-center gap-3 mb-8 text-white/90">
                                <Layers className="w-6 h-6 text-purple-500" /> Tech Stack
                            </h2>
                            <div className="flex flex-wrap gap-2">
                                {project.techStack?.map((tech, i) => (
                                    <span key={i} className="px-4 py-2 bg-purple-500/10 text-purple-300 border border-purple-500/20 rounded-xl text-sm font-bold">
                                        {tech}
                                    </span>
                                ))}
                            </div>
                        </section>

                        {/* Description */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 shadow-2xl">
                            <h2 className="text-xl font-bold flex items-center gap-3 mb-8 text-white/90">
                                <FileText className="w-6 h-6 text-purple-500" /> Full Description
                            </h2>
                            <p className="text-gray-400 leading-relaxed whitespace-pre-wrap italic">
                                {project.description || "No description provided."}
                            </p>
                        </section>

                        {/* Screenshots - Hidden if Rejected */}
                        {project.status !== 'rejected' && (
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
                        )}
                    </div>

                    {/* Right Column: Sidebar Actions */}
                    <div className="space-y-8">
                        {/* Resource Links - ZIP Hidden if Rejected */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl">
                            <h2 className="text-lg font-bold mb-6 text-white/90">Resources</h2>
                            <div className="space-y-4">
                                {project.status === 'rejected' ? (
                                    <div className="flex items-center gap-3 w-full p-4 bg-red-500/5 text-red-400/50 border border-red-500/10 rounded-2xl cursor-not-allowed font-bold text-sm">
                                        <XCircle className="w-5 h-5" /> ZIP Unavailable
                                    </div>
                                ) : project.zipUrl || project.zipURL || project.fileURL ? (
                                    <button
                                        onClick={handleDownloadZip}
                                        disabled={downloading}
                                        className="flex items-center justify-between w-full p-4 bg-purple-600/10 hover:bg-purple-600/20 text-purple-400 border border-purple-500/20 rounded-2xl transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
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

                                {project.githubUrl ? (
                                    <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between w-full p-4 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-2xl transition-all group">
                                        <div className="flex items-center gap-3 font-bold text-sm">
                                            <Github className="w-5 h-5" /> GitHub Repository
                                        </div>
                                        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </a>
                                ) : (
                                    <div className="flex items-center gap-3 w-full p-4 bg-white/5 text-gray-600 border border-white/5 rounded-2xl cursor-not-allowed opacity-50 font-bold text-sm">
                                        <Github className="w-5 h-5" /> GitHub Missing
                                    </div>
                                )}

                                {project.liveDemoUrl ? (
                                    <a href={project.liveDemoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between w-full p-4 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-2xl transition-all group">
                                        <div className="flex items-center gap-3 font-bold text-sm">
                                            <Globe className="w-5 h-5 text-blue-400" /> Live Demo
                                        </div>
                                        <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </a>
                                ) : (
                                    <div className="flex items-center gap-3 w-full p-4 bg-white/5 text-gray-600 border border-white/5 rounded-2xl cursor-not-allowed opacity-50 font-bold text-sm">
                                        <Globe className="w-5 h-5" /> Live Demo Missing
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* Submission Status Hint */}
                        <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 shadow-2xl">
                            <h2 className="text-lg font-bold mb-4 text-white/90">Submission Status</h2>
                            <div className="space-y-4 text-sm text-gray-400 leading-relaxed font-medium">
                                {project.status === 'approved' ? (
                                    project.isPublished ? (
                                        <div className="p-5 bg-purple-500/10 border border-purple-500/20 rounded-2xl text-purple-400 flex flex-col gap-3">
                                            <div className="flex items-center gap-2 font-black uppercase tracking-wider">
                                                <CheckCircle2 className="w-5 h-5" /> Success!
                                            </div>
                                            <p className="italic">Your project has been successfully added to our community gallery! Others can now discover and download your work.</p>
                                        </div>
                                    ) : (
                                        <div className="p-5 bg-green-500/10 border border-green-500/20 rounded-2xl text-green-400 flex flex-col gap-3">
                                            <div className="flex items-center gap-2 font-black uppercase tracking-wider">
                                                <Clock className="w-5 h-5" /> Approved
                                            </div>
                                            <p className="italic underline underline-offset-4 decoration-green-500/30">Your project has been approved and will appear in the gallery shortly. Our team is finalizing the upload.</p>
                                        </div>
                                    )
                                ) : project.status === 'pending' ? (
                                    <div className="p-5 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl text-yellow-500 flex flex-col gap-3">
                                        <div className="flex items-center gap-2 font-black uppercase tracking-wider">
                                            <AlertCircle className="w-5 h-5" /> Under Review
                                        </div>
                                        <p className="italic">Our moderators are currently reviewing your project. This typically takes 24-48 hours. Stay tuned!</p>
                                    </div>
                                ) : (
                                    <div className="p-5 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 flex flex-col gap-3">
                                        <div className="flex items-center gap-2 font-black uppercase tracking-wider">
                                            <XCircle className="w-5 h-5" /> Needs Attention
                                        </div>
                                        <p className="italic">This submission did not meet our guidelines. Please check the rejection reason above for more details.</p>
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>
                </div>
            </div>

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
