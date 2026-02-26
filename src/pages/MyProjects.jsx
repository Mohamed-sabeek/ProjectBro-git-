import { useState, useEffect } from "react";
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "../firebase";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import { Upload, FileText, Globe, Github, Plus, Clock, CheckCircle, XCircle, AlertCircle, Loader2, Image as ImageIcon, ChevronRight } from "lucide-react";

const TECH_OPTIONS = [
    "HTML",
    "CSS",
    "JavaScript",
    "TypeScript",
    "React",
    "Next.js",
    "Node.js",
    "Express",
    "MongoDB",
    "Firebase",
    "MySQL",
    "Python",
    "Java",
    "C++",
    "Tailwind",
    "Bootstrap"
];

export default function MyProjects() {
    const { user } = useAuth();
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);

    // Form State
    const [form, setForm] = useState({
        title: "",
        description: "",
        techStack: [],
        githubURL: "",
        liveURL: "",
        zipFile: null,
        screenshots: []
    });

    // Fetch Submissions History
    useEffect(() => {
        if (!user) return;

        const q = query(
            collection(db, "projectSubmissions"),
            where("submittedBy", "==", user.uid),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setSubmissions(data);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching submissions:", error);
            toast.error("Failed to load submission history.");
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const handleFileChange = (e) => {
        const { name, files } = e.target;
        if (name === "zipFile") {
            const file = files[0];
            if (file && !file.name.endsWith(".zip")) {
                toast.error("Only .zip files are allowed.");
                e.target.value = null;
                return;
            }
            if (file && file.size > 30 * 1024 * 1024) {
                toast.error("ZIP file must be less than 30MB.");
                e.target.value = null;
                return;
            }
            setForm(prev => ({ ...prev, zipFile: file }));
        } else if (name === "screenshots") {
            const newFiles = Array.from(files);
            if (form.screenshots.length + newFiles.length > 5) {
                toast.error("Maximum 5 screenshots allowed.");
                return;
            }
            setForm(prev => ({ ...prev, screenshots: [...prev.screenshots, ...newFiles] }));
        }
    };

    const removeScreenshot = (index) => {
        setForm(prev => ({
            ...prev,
            screenshots: prev.screenshots.filter((_, i) => i !== index)
        }));
    };

    const handleTechToggle = (tech) => {
        setForm(prev => {
            const current = prev.techStack;
            const updated = current.includes(tech)
                ? current.filter(t => t !== tech)
                : [...current, tech];
            return { ...prev, techStack: updated };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!user) return;

        if (!form.zipFile) {
            toast.error("Please upload a ZIP file.");
            return;
        }

        if (form.techStack.length === 0) {
            toast.error("Please select at least one technology.");
            return;
        }

        setUploading(true);
        const toastId = toast.loading("Uploading project...");

        try {
            const timestamp = Date.now();

            // 1. Upload ZIP
            const zipPath = `projectSubmissions/zips/${user.uid}/${timestamp}.zip`;
            const zipRef = ref(storage, zipPath);
            const zipSnap = await uploadBytes(zipRef, form.zipFile);
            const zipURL = await getDownloadURL(zipSnap.ref);

            // 2. Upload Screenshots
            const screenshotPaths = [];
            const screenshotURLs = [];

            for (let i = 0; i < form.screenshots.length; i++) {
                const file = form.screenshots[i];
                const path = `projectSubmissions/screenshots/${user.uid}/${timestamp}-${i}.png`;
                const ssRef = ref(storage, path);
                const ssSnap = await uploadBytes(ssRef, file);
                const url = await getDownloadURL(ssSnap.ref);
                screenshotPaths.push(path);
                screenshotURLs.push(url);
            }

            // 3. Save to Firestore
            const submissionData = {
                title: form.title,
                description: form.description,
                techStack: form.techStack,
                zipURL,
                zipPath,
                screenshotURLs,
                screenshotPaths,
                githubURL: form.githubURL,
                liveURL: form.liveURL,
                submittedBy: user.uid,
                submittedByName: user.displayName || user.email || "Anonymous",
                submittedByEmail: user.email,
                status: "pending",
                createdAt: serverTimestamp()
            };

            await addDoc(collection(db, "projectSubmissions"), submissionData);

            toast.success("Your project has been submitted for review.", { id: toastId });

            // Reset Form
            setForm({
                title: "",
                description: "",
                techStack: [],
                githubURL: "",
                liveURL: "",
                zipFile: null,
                screenshots: []
            });
            // Clear file inputs manually if needed (not strictly necessary with React state if controlled, but file inputs are tricky)
            e.target.reset();

        } catch (error) {
            console.error("Submission Error:", error);
            toast.error("Failed to submit project. Please try again.", { id: toastId });
        } finally {
            setUploading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case "approved": return "bg-green-500/10 text-green-400 border-green-500/20";
            case "rejected": return "bg-red-500/10 text-red-400 border-red-500/20";
            default: return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case "approved": return <CheckCircle className="w-4 h-4" />;
            case "rejected": return <XCircle className="w-4 h-4" />;
            default: return <Clock className="w-4 h-4" />;
        }
    };

    const getStatusLabel = (status) => {
        switch (status) {
            case "approved": return "Approved";
            case "rejected": return "Rejected";
            default: return "Under Review";
        }
    };

    return (
        <div className="min-h-screen bg-[#0a0a0a] pt-24 pb-20 px-4">
            <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12">

                {/* Left Side: Submission Form */}
                <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden h-fit">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/5 rounded-full blur-[80px] -z-10 translate-x-1/2 -translate-y-1/2"></div>

                    <div className="mb-8">
                        <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                            <Plus className="w-8 h-8 text-purple-500" />
                            Upload Your Project
                        </h1>
                        <p className="text-gray-400">Submit your project for review. Once approved, it will be visible in the projects gallery.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Project Title *</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="e.g. Modern E-commerce Dashboard"
                                    className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Description *</label>
                                <textarea
                                    required
                                    rows="4"
                                    placeholder="Tell us about your project, its features, and how to use it..."
                                    className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors resize-none"
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-3 flex justify-between items-center">
                                    <span>Tech Stack *</span>
                                    <span className="text-[10px] uppercase tracking-wider text-purple-400 font-bold">
                                        {form.techStack.length} Selected
                                    </span>
                                </label>
                                <div className="flex flex-wrap gap-2 p-4 bg-black/20 border border-white/5 rounded-2xl">
                                    {TECH_OPTIONS.map((tech) => (
                                        <button
                                            key={tech}
                                            type="button"
                                            onClick={() => handleTechToggle(tech)}
                                            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all duration-300 border ${form.techStack.includes(tech)
                                                ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white border-transparent shadow-[0_0_15px_rgba(147,51,234,0.3)] scale-105"
                                                : "bg-white/5 border-white/10 text-gray-400 hover:border-purple-500/50 hover:bg-white/10"
                                                }`}
                                        >
                                            {tech}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                                        <Github className="w-4 h-4" /> GitHub URL
                                    </label>
                                    <input
                                        type="url"
                                        placeholder="https://github.com/..."
                                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                                        value={form.githubURL}
                                        onChange={(e) => setForm({ ...form, githubURL: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                                        <Globe className="w-4 h-4" /> Live Demo URL
                                    </label>
                                    <input
                                        type="url"
                                        placeholder="https://your-demo.com"
                                        className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-500 transition-colors"
                                        value={form.liveURL}
                                        onChange={(e) => setForm({ ...form, liveURL: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="pt-4 border-t border-white/5">
                                <label className="block text-sm font-medium text-gray-400 mb-4">Files & Screenshots</label>

                                <div className="grid md:grid-cols-2 gap-6">
                                    {/* ZIP Upload */}
                                    <div className="relative group">
                                        <input
                                            type="file"
                                            name="zipFile"
                                            accept=".zip"
                                            onChange={handleFileChange}
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                        />
                                        <div className={`h-32 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${form.zipFile ? 'border-purple-500 bg-purple-500/5' : 'border-white/10 group-hover:border-white/20'}`}>
                                            {form.zipFile ? (
                                                <>
                                                    <FileText className="w-8 h-8 text-purple-500 mb-2" />
                                                    <p className="text-white text-xs font-bold truncate max-w-[150px]">{form.zipFile.name}</p>
                                                    <p className="text-gray-500 text-[10px]">{(form.zipFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="w-8 h-8 text-gray-500 mb-2" />
                                                    <p className="text-gray-400 text-xs font-medium">Upload Project ZIP</p>
                                                    <p className="text-gray-600 text-[10px]">Max 30MB (.zip only)</p>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    {/* Screenshots Upload */}
                                    <div className="relative group">
                                        <input
                                            type="file"
                                            name="screenshots"
                                            multiple
                                            accept="image/*"
                                            onChange={handleFileChange}
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                        />
                                        <div className="h-32 rounded-2xl border-2 border-dashed border-white/10 group-hover:border-white/20 flex flex-col items-center justify-center transition-all">
                                            <ImageIcon className="w-8 h-8 text-gray-500 mb-2" />
                                            <p className="text-gray-400 text-xs font-medium">Add Screenshots</p>
                                            <p className="text-gray-600 text-[10px]">Up to 5 images</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Screenshots Preview */}
                                {form.screenshots.length > 0 && (
                                    <div className="flex flex-wrap gap-3 mt-4">
                                        {form.screenshots.map((file, idx) => (
                                            <div key={idx} className="relative group h-16 w-16 rounded-lg overflow-hidden border border-white/10 bg-white/5">
                                                <img src={URL.createObjectURL(file)} alt={`ss-${idx}`} className="h-full w-full object-cover" />
                                                <button
                                                    type="button"
                                                    onClick={() => removeScreenshot(idx)}
                                                    className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <XCircle className="w-5 h-5 text-white" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={uploading}
                            className={`w-full py-4 px-8 rounded-2xl font-bold text-white transition-all duration-300 flex items-center justify-center gap-3 ${uploading ? 'bg-purple-600/50 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700 shadow-xl shadow-purple-500/20 hover:-translate-y-1'}`}
                        >
                            {uploading ? (
                                <>
                                    <Loader2 className="w-6 h-6 animate-spin" />
                                    Submitting Project...
                                </>
                            ) : (
                                <>
                                    <Upload className="w-6 h-6" />
                                    Submit Project
                                </>
                            )}
                        </button>
                    </form>
                </section>

                {/* Right Side: Submission History */}
                <section>
                    <div className="mb-8 flex justify-between items-end">
                        <div>
                            <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-3">
                                <Clock className="w-6 h-6 text-blue-500" />
                                Submission History
                            </h2>
                            <p className="text-gray-400">Track the status of your project submissions.</p>
                        </div>
                        <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-bold text-gray-400">
                            Total: {submissions.length}
                        </div>
                    </div>

                    <div className="space-y-4">
                        {loading ? (
                            Array(3).fill(0).map((_, i) => (
                                <div key={i} className="bg-[#131313] border border-white/5 rounded-2xl p-6 animate-pulse">
                                    <div className="flex justify-between mb-4">
                                        <div className="h-6 w-48 bg-white/5 rounded-lg"></div>
                                        <div className="h-6 w-24 bg-white/5 rounded-lg"></div>
                                    </div>
                                    <div className="h-4 w-full bg-white/5 rounded-lg mb-2"></div>
                                    <div className="h-4 w-2/3 bg-white/5 rounded-lg"></div>
                                </div>
                            ))
                        ) : submissions.length === 0 ? (
                            <div className="bg-[#131313] border border-white/5 rounded-3xl p-12 text-center">
                                <div className="bg-white/5 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <AlertCircle className="w-8 h-8 text-gray-600" />
                                </div>
                                <h3 className="text-white font-bold text-xl mb-2">No Submissions Yet</h3>
                                <p className="text-gray-500 max-w-xs mx-auto">Fill out the form to submit your first project for review.</p>
                            </div>
                        ) : (
                            submissions.map((item) => (
                                <div key={item.id} className="bg-[#131313] border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-colors group">
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        <div className="flex items-start gap-4">
                                            {item.screenshotURLs && item.screenshotURLs.length > 0 ? (
                                                <div className="w-16 h-16 rounded-xl overflow-hidden border border-white/5 bg-black/20 shrink-0">
                                                    <img src={item.screenshotURLs[0]} alt={item.title} className="h-full w-full object-cover" />
                                                </div>
                                            ) : (
                                                <div className="w-16 h-16 rounded-xl border border-white/5 bg-white/5 flex items-center justify-center shrink-0">
                                                    <ImageIcon className="w-6 h-6 text-gray-600" />
                                                </div>
                                            )}
                                            <div>
                                                <h3 className="font-bold text-white group-hover:text-purple-400 transition-colors mb-1 line-clamp-1">{item.title}</h3>
                                                <p className="text-gray-500 text-xs mb-2">Submitted on {item.createdAt?.toDate().toLocaleDateString()}</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {item.techStack?.slice(0, 3).map((tech, i) => (
                                                        <span key={i} className="text-[10px] bg-white/5 text-gray-400 px-2 py-0.5 rounded-md border border-white/5">{tech}</span>
                                                    ))}
                                                    {item.techStack?.length > 3 && <span className="text-[10px] text-gray-600">+{item.techStack.length - 3}</span>}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex md:flex-col items-center md:items-end justify-between gap-2 border-t md:border-t-0 border-white/5 pt-4 md:pt-0">
                                            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${getStatusColor(item.status)}`}>
                                                {getStatusIcon(item.status)}
                                                <span>{getStatusLabel(item.status)}</span>
                                            </div>
                                            <p className="text-[10px] text-gray-600 italic text-right max-w-[200px]">
                                                {item.status === 'pending' ? 'Review usually takes 24-48h' : item.status === 'approved' ? 'Your project has been approved. It will be added to ProjectBro within 24 hours after review.' : 'Review details in email'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
