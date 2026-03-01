import { useState, useEffect } from "react";
import { collection, doc, serverTimestamp, getDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { httpsCallable } from "firebase/functions";
import { db, storage, functions, auth } from "../firebase";
// ... (rest of imports)
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Upload, FileText, Globe, Github, Plus, Clock, CheckCircle, XCircle, AlertCircle, Loader2, Image as ImageIcon, ChevronRight, Search, X, ChevronDown } from "lucide-react";
import imageCompression from 'browser-image-compression';

const TECH_OPTIONS = [
    "HTML", "CSS", "JavaScript", "TypeScript", "React", "Next.js", "Vue.js", "Angular",
    "Node.js", "Express", "Python", "Django", "Flask", "FastAPI", "PHP", "Laravel",
    "Ruby", "Rails", "Java", "Spring Boot", "Kotlin", "Swift", "C++", "C#", ".NET",
    "Go", "Rust", "MongoDB", "PostgreSQL", "MySQL", "Firebase", "AWS", "Azure", "Docker",
    "Kubernetes", "Tailwind", "Bootstrap", "Sass", "GraphQL", "Redux", "Unity", "Flutter"
];

const CATEGORY_OPTIONS = [
    "Web App",
    "Mobile App",
    "AI/ML",
    "IoT",
    "Desktop Application",
    "Backend",
    "Full Stack"
];

const ACADEMIC_LEVEL_OPTIONS = [
    "2nd Year",
    "3rd Year",
    "Final Year",
    "Personal Project"
];

export default function UploadPage() {
    const { user, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [uploading, setUploading] = useState(false);

    // Form State
    const [form, setForm] = useState({
        title: "",
        description: "",
        category: "",
        academicLevel: "",
        techStack: [],
        githubUrl: "",
        liveDemoUrl: "",
        zipFile: null,
        screenshots: []
    });

    const [techInput, setTechInput] = useState("");
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [focusedIndex, setFocusedIndex] = useState(-1);

    const handleFileChange = (e) => {
        const { name, files } = e.target;
        if (name === "zipFile") {
            const file = files[0];
            if (file && !file.name.endsWith(".zip")) {
                toast.error("Only .zip files are allowed.");
                e.target.value = null;
                return;
            }
            if (file && file.size > 20 * 1024 * 1024) {
                toast.error("ZIP file must be less than 20MB.");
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

    const handleTechInput = (e) => {
        setTechInput(e.target.value);
        setShowSuggestions(true);
        setFocusedIndex(-1); // Reset focus when input changes
    };

    const addTechTag = (tech) => {
        const cleanedTech = tech.trim();
        if (!cleanedTech) return;

        if (form.techStack.length >= 10) {
            toast.error("Maximum 10 tech tags allowed.");
            return;
        }

        if (form.techStack.map(t => t.toLowerCase()).includes(cleanedTech.toLowerCase())) {
            setTechInput("");
            setShowSuggestions(false);
            return;
        }

        setForm(prev => ({ ...prev, techStack: [...prev.techStack, cleanedTech] }));
        setTechInput("");
        setShowSuggestions(false);
    };

    const removeTechTag = (techToRemove) => {
        setForm(prev => ({
            ...prev,
            techStack: prev.techStack.filter(t => t !== techToRemove)
        }));
    };

    const filteredTechOptions = TECH_OPTIONS.filter(opt =>
        opt.toLowerCase().includes(techInput.toLowerCase()) &&
        !form.techStack.map(t => t.toLowerCase()).includes(opt.toLowerCase())
    );

    const handleSubmit = async (e) => {
        e.preventDefault();

        // 🔐 Proper Auth Guard
        const currentUser = auth.currentUser;
        if (!currentUser) {
            toast.error("Please login first to submit a project.");
            navigate("/login");
            return;
        }

        // Validation
        const trimmedTitle = form.title.trim();
        const trimmedDesc = form.description.trim();
        const trimmedGithub = form.githubUrl.trim();

        if (trimmedTitle.length < 5 || trimmedTitle.length > 80) {
            toast.error("Title must be between 5 and 80 characters.");
            return;
        }

        if (trimmedDesc.length < 100) {
            toast.error("Description must be at least 100 characters.");
            return;
        }

        if (!form.category) {
            toast.error("Please select a category.");
            return;
        }

        if (!form.academicLevel) {
            toast.error("Please select your academic level (year).");
            return;
        }

        if (form.techStack.length === 0) {
            toast.error("Please add at least one technology.");
            return;
        }

        if (!trimmedGithub.startsWith("https://github.com/")) {
            toast.error("Please enter a valid public GitHub repository URL.");
            return;
        }

        const finalGithubUrl = trimmedGithub.endsWith(".git")
            ? trimmedGithub.slice(0, -4)
            : trimmedGithub;

        if (form.screenshots.length === 0) {
            toast.error("At least one screenshot is required.");
            return;
        }

        setUploading(true);
        setUploadProgress(0);
        const toastId = toast.loading("Submitting project...");

        try {
            // 🔐 Fetch Fresh User Data from Firestore (to avoid aggregation or stale data)
            const userRef = doc(db, "users", currentUser.uid);
            const userSnap = await getDoc(userRef);
            const userProfile = userSnap.exists() ? userSnap.data() : {};

            const timestamp = Date.now();
            let zipUrl = null;
            let zipStoragePath = null;

            // 0. Pre-generate Submission ID
            const submissionsRef = collection(db, "projectSubmissions");
            const newDocRef = doc(submissionsRef);
            const submissionId = newDocRef.id;

            // 1. Upload ZIP (Optional)
            if (form.zipFile) {
                zipStoragePath = `project-files/${submissionId}/${form.zipFile.name}`;
                const zipRef = ref(storage, zipStoragePath);
                const zipSnap = await uploadBytes(zipRef, form.zipFile);
                zipUrl = await getDownloadURL(zipSnap.ref);
            }

            // 2. Upload Screenshots
            const screenshotUrls = [];
            const screenshotPaths = [];
            const options = { maxSizeMB: 0.3, maxWidthOrHeight: 1280, useWebWorker: true, fileType: 'image/webp' };
            for (let i = 0; i < form.screenshots.length; i++) {
                const file = form.screenshots[i];
                let fileToUpload = file;
                try {
                    fileToUpload = await imageCompression(file, options);
                } catch (error) {
                    console.error("Compression error:", error);
                }
                const ssPath = `project-screenshots/${submissionId}/screenshot-${i}.webp`;
                const ssRef = ref(storage, ssPath);
                const metadata = { customMetadata: { processed: "true" } };
                const ssSnap = await uploadBytes(ssRef, fileToUpload, metadata);
                const url = await getDownloadURL(ssSnap.ref);
                screenshotUrls.push(url);
                screenshotPaths.push(ssPath);
                setUploadProgress(Math.round(((i + 1) / form.screenshots.length) * 100));
            }

            // 3. Prepare Data
            const submissionData = {
                title: trimmedTitle,
                description: trimmedDesc,
                category: form.category,
                academicLevel: form.academicLevel || null,
                techStack: form.techStack,
                githubUrl: finalGithubUrl,
                liveDemoUrl: form.liveDemoUrl.trim() || null,
                zipUrl: zipUrl,
                zipPath: zipStoragePath,
                screenshots: screenshotUrls,
                screenshotPaths,
                submittedBy: currentUser.uid,
                submittedByName: userProfile.displayName || currentUser.displayName || currentUser.email || "Anonymous",
                submittedByEmail: currentUser.email,
                status: "pending",
                createdAt: serverTimestamp(),
                views: 0
            };

            // 4. Save via Cloud Function (for Rate Limiting & Security)
            const submitProjectFn = httpsCallable(functions, "submitProject");
            await submitProjectFn({
                submissionId,
                submissionData
            });

            toast.success("Project submitted successfully!", { id: toastId });

            // Redirect to Dashboard after success
            setTimeout(() => {
                navigate("/dashboard");
            }, 1500);

        } catch (error) {
            console.error("Submission Error:", error);
            toast.error("Failed to submit project. Please try again.", { id: toastId });
        } finally {
            setUploading(false);
        }
    };

    if (authLoading) {
        return (
            <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
                <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0a0a0a] pt-24 pb-20 px-4 flex justify-center">
            <div className="max-w-3xl w-full">
                {/* Focused Submission Form */}
                <section className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/5 rounded-full blur-[80px] -z-10 translate-x-1/2 -translate-y-1/2"></div>

                    <div className="mb-8 text-center">
                        <div className="flex items-center justify-center gap-3 mb-2">
                            <Plus className="w-8 h-8 text-purple-500" />
                            <h1 className="text-3xl font-bold text-white">Upload Your Project</h1>
                        </div>
                        <p className="text-gray-400">Share your work with the community. GitHub is the primary source of truth.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-5">
                            {/* 1. Project Title */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Project Title *</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="e.g. Modern E-commerce Dashboard"
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-purple-500 transition-colors placeholder:text-gray-600"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                />
                                <p className="mt-1 text-[10px] text-gray-500">5-80 characters. Trimmed automatically.</p>
                            </div>

                            {/* 2. Description */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2">Description *</label>
                                <textarea
                                    required
                                    rows="5"
                                    placeholder="Describe the problem, key features, and how to set up the project..."
                                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-purple-500 transition-colors resize-none placeholder:text-gray-600"
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                />
                                <p className="mt-1 text-[10px] text-gray-500">Min 100 characters. Describe problem, features, and setup.</p>
                            </div>

                            {/* 3 & 4. Category & Academic Level */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2">Category *</label>
                                    <div className="relative group">
                                        <select
                                            required
                                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-purple-500 transition-all appearance-none cursor-pointer group-hover:border-white/20"
                                            value={form.category}
                                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                                        >
                                            <option value="" disabled className="bg-[#131313]">Select Category</option>
                                            {CATEGORY_OPTIONS.map(opt => (
                                                <option key={opt} value={opt} className="bg-[#131313] hover:bg-purple-600">{opt}</option>
                                            ))}
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 group-focus-within:text-purple-500 transition-colors">
                                            <ChevronDown className="w-4 h-4" />
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2">Academic Level *</label>
                                    <div className="relative group">
                                        <select
                                            required
                                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-purple-500 transition-all appearance-none cursor-pointer group-hover:border-white/20"
                                            value={form.academicLevel}
                                            onChange={(e) => setForm({ ...form, academicLevel: e.target.value })}
                                        >
                                            <option value="" disabled className="bg-[#131313]">Select Year</option>
                                            {ACADEMIC_LEVEL_OPTIONS.map(opt => (
                                                <option key={opt} value={opt} className="bg-[#131313]">{opt}</option>
                                            ))}
                                        </select>
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 group-focus-within:text-purple-500 transition-colors">
                                            <ChevronDown className="w-4 h-4" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 5. Tech Stack (Autocomplete + Tags) */}
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-2 flex justify-between">
                                    <span>Tech Stack *</span>
                                    <span className="text-[10px] text-purple-400">{form.techStack.length}/10 selected</span>
                                </label>
                                <div className="space-y-3">
                                    <div className="relative">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">
                                            <Search className="w-4 h-4" />
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Type and press Enter to add tech..."
                                            className="w-full bg-black/40 border border-white/10 rounded-xl pl-11 pr-4 py-3.5 text-white focus:outline-none focus:border-purple-500 transition-colors placeholder:text-gray-600"
                                            value={techInput}
                                            onChange={handleTechInput}
                                            onKeyDown={(e) => {
                                                if (e.key === 'ArrowDown') {
                                                    e.preventDefault();
                                                    setFocusedIndex(prev =>
                                                        prev < filteredTechOptions.length - (filteredTechOptions.length > 0 ? 1 : 0) ? prev + 1 : prev
                                                    );
                                                } else if (e.key === 'ArrowUp') {
                                                    e.preventDefault();
                                                    setFocusedIndex(prev => prev > -1 ? prev - 1 : prev);
                                                } else if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    // If there are matches, select either the focused one or the very first one
                                                    if (filteredTechOptions.length > 0) {
                                                        const selection = focusedIndex >= 0 ? filteredTechOptions[focusedIndex] : filteredTechOptions[0];
                                                        addTechTag(selection);
                                                    } else if (techInput.trim()) {
                                                        addTechTag(techInput);
                                                    }
                                                } else if (e.key === 'Escape') {
                                                    setShowSuggestions(false);
                                                    setFocusedIndex(-1);
                                                }
                                            }}
                                            onFocus={() => setShowSuggestions(true)}
                                            onBlur={() => {
                                                // Delay to allow click on suggestion
                                                setTimeout(() => {
                                                    setShowSuggestions(false);
                                                    setFocusedIndex(-1);
                                                }, 200);
                                            }}
                                        />

                                        {showSuggestions && techInput && (
                                            <div className="absolute z-20 w-full mt-2 py-2 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl max-h-48 overflow-y-auto scrollbar-hide">
                                                {filteredTechOptions.length > 0 ? (
                                                    filteredTechOptions.map((opt, idx) => (
                                                        <button
                                                            key={opt}
                                                            type="button"
                                                            className={`w-full text-left px-4 py-2 text-sm transition-colors ${focusedIndex === idx ? 'bg-purple-600 text-white' : 'text-gray-300 hover:bg-purple-600 hover:text-white'}`}
                                                            onClick={() => addTechTag(opt)}
                                                            onMouseEnter={() => setFocusedIndex(idx)}
                                                        >
                                                            {opt}
                                                        </button>
                                                    ))
                                                ) : (
                                                    <button
                                                        type="button"
                                                        className={`w-full text-left px-4 py-2 text-sm transition-colors ${focusedIndex === 0 ? 'bg-purple-600 text-white' : 'text-purple-400 hover:bg-purple-600/20'}`}
                                                        onClick={() => addTechTag(techInput)}
                                                        onMouseEnter={() => setFocusedIndex(0)}
                                                    >
                                                        Add custom: "{techInput}"
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {form.techStack.length > 0 && (
                                        <div className="flex flex-wrap gap-2 p-3 bg-black/20 rounded-xl border border-white/5">
                                            {form.techStack.map(tech => (
                                                <span key={tech} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600/10 to-blue-600/10 border border-purple-500/20 text-xs font-semibold text-purple-300">
                                                    {tech}
                                                    <button onClick={() => removeTechTag(tech)} type="button" className="hover:text-white">
                                                        <X className="w-3 h-3" />
                                                    </button>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 6 & 7. GitHub & Demo URLs */}
                            <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                                        <Github className="w-4 h-4" /> GitHub URL *
                                    </label>
                                    <input
                                        required
                                        type="url"
                                        placeholder="https://github.com/user/repo"
                                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-purple-500 transition-colors placeholder:text-gray-600"
                                        value={form.githubUrl}
                                        onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                                    />
                                    <p className="mt-2 text-xs text-gray-500 leading-relaxed">
                                        Your GitHub repository must be public so reviewers can access the full source code.
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                                        <Globe className="w-4 h-4" /> Live Demo URL
                                    </label>
                                    <input
                                        type="url"
                                        placeholder="https://demo.com"
                                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3.5 text-white focus:outline-none focus:border-purple-500 transition-colors placeholder:text-gray-600"
                                        value={form.liveDemoUrl}
                                        onChange={(e) => setForm({ ...form, liveDemoUrl: e.target.value })}
                                    />
                                </div>
                            </div>

                            {/* 8. Screenshots */}
                            <div className="pt-2">
                                <label className="block text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                                    <ImageIcon className="w-4 h-4" /> Screenshots *
                                </label>
                                <div className="grid grid-cols-5 gap-3 mb-3">
                                    {Array(5).fill(0).map((_, i) => (
                                        <div key={i} className={`relative aspect-square rounded-xl border-2 border-dashed transition-all flex items-center justify-center overflow-hidden h-16 w-16 ${form.screenshots[i] ? 'border-purple-500 bg-purple-500/5' : 'border-white/10 hover:border-white/20 bg-black/20'}`}>
                                            {form.screenshots[i] ? (
                                                <>
                                                    <img src={URL.createObjectURL(form.screenshots[i])} alt="" className="w-full h-full object-cover" />
                                                    <button onClick={() => removeScreenshot(i)} type="button" className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                                                        <XCircle className="w-5 h-5 text-white" />
                                                    </button>
                                                </>
                                            ) : (
                                                <label className="absolute inset-0 cursor-pointer flex items-center justify-center">
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        multiple
                                                        className="hidden"
                                                        onChange={(e) => {
                                                            const newFiles = Array.from(e.target.files);
                                                            if (form.screenshots.length + newFiles.length > 5) {
                                                                return toast.error("Maximum 5 screenshots allowed.");
                                                            }
                                                            const validFiles = newFiles.filter(f => f.size <= 2 * 1024 * 1024);
                                                            if (validFiles.length < newFiles.length) {
                                                                toast.error("Some images exceeded 2MB and were skipped.");
                                                            }
                                                            if (validFiles.length > 0) {
                                                                setForm(prev => ({ ...prev, screenshots: [...prev.screenshots, ...validFiles] }));
                                                            }
                                                            // Clear input so same file can be selected again if removed
                                                            e.target.value = null;
                                                        }}
                                                    />
                                                    <Plus className="w-5 h-5 text-gray-600" />
                                                </label>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <p className="text-[10px] text-gray-500 italic">At least 1 required. Max 5 images (PNG, JPG, WebP). Max 2MB each.</p>
                            </div>

                            {/* 9. ZIP Upload (Secondary) */}
                            <div className="pt-4 border-t border-white/5">
                                <label className="block text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                                    <FileText className="w-4 h-4" /> ZIP Upload (Optional Backup – Max 20MB)
                                </label>
                                <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-4 mb-4">
                                    <div className="flex items-center gap-2 text-yellow-500 text-xs font-bold mb-1">
                                        <AlertCircle className="w-3.5 h-3.5" /> ⚠ IMPORTANT
                                    </div>
                                    <p className="text-[10px] text-gray-400 leading-relaxed">
                                        Do NOT include <code className="text-purple-400">node_modules</code>. Include only source code and <code className="text-purple-400">package.json</code>. Maximum file size: 20MB.
                                    </p>
                                </div>
                                <div className={`relative group h-24 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center ${form.zipFile ? 'border-purple-500 bg-purple-500/5' : 'border-white/10 hover:border-white/20 bg-black/40'}`}>
                                    <input
                                        type="file"
                                        accept=".zip"
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                        onChange={handleFileChange}
                                        name="zipFile"
                                    />
                                    {form.zipFile ? (
                                        <>
                                            <div className="flex items-center gap-3">
                                                <FileText className="w-6 h-6 text-purple-500" />
                                                <div className="text-left">
                                                    <p className="text-white text-xs font-bold truncate max-w-[150px]">{form.zipFile.name}</p>
                                                    <p className="text-gray-500 text-[10px]">{(form.zipFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                                                </div>
                                                <button type="button" onClick={() => setForm(prev => ({ ...prev, zipFile: null }))} className="relative z-20 text-gray-500 hover:text-white">
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <Upload className="w-6 h-6 text-gray-600 mb-1" />
                                            <p className="text-gray-500 text-xs font-medium">Upload Project ZIP</p>
                                            <p className="text-[10px] text-gray-600 italic">Max 20MB</p>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {uploading && (
                            <div className="space-y-2">
                                <div className="flex justify-between text-[10px] text-purple-400 font-bold uppercase tracking-wider">
                                    <span>Uploading Files</span>
                                    <span>{uploadProgress}%</span>
                                </div>
                                <div className="w-full bg-white/5 rounded-full h-1.5 overflow-hidden">
                                    <div className="bg-gradient-to-r from-purple-600 to-blue-600 h-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={uploading}
                            className={`w-full py-5 px-8 rounded-2xl font-extrabold text-white text-lg transition-all duration-300 flex items-center justify-center gap-3 ${uploading
                                ? 'bg-purple-600/50 cursor-not-allowed'
                                : 'bg-gradient-to-r from-purple-600 via-purple-500 to-blue-600 hover:from-purple-500 hover:via-purple-400 hover:to-blue-500 shadow-2xl shadow-purple-900/40 hover:shadow-purple-500/50 hover:-translate-y-1.5 active:scale-[0.98] ring-1 ring-white/10'
                                }`}
                        >
                            {uploading ? (
                                <>
                                    <Loader2 className="w-6 h-6 animate-spin" />
                                    <span>Submitting Project...</span>
                                </>
                            ) : (
                                <>
                                    <div className="bg-white/10 p-2 rounded-xl group-hover:bg-white/20 transition-colors">
                                        <Upload className="w-6 h-6" />
                                    </div>
                                    <span className="tracking-wide text-xl">Submit Project</span>
                                    <ChevronRight className="w-5 h-5 opacity-50 group-hover:opacity-100 transition-opacity ml-1" />
                                </>
                            )}
                        </button>
                    </form>
                </section>
            </div>
        </div>
    );
}
