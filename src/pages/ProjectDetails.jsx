import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { doc, getDoc, setDoc, serverTimestamp, collection, addDoc, updateDoc, increment, deleteDoc, arrayUnion, arrayRemove } from "firebase/firestore";
import { sendEmailVerification } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { db, auth, functions } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { debugLog, errorLog } from "../utils/logger";
import toast from "react-hot-toast";
import { logEvent } from "firebase/analytics";
import { analytics } from "../firebase";
import { Helmet } from "react-helmet-async";
import {
  Github,
  Globe,
  ExternalLink,
  Download,
  Eye,
  Star,
  Clock,
  User,
  Code,
  Terminal,
  Info,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Search,
  FileText,
  Copy,
  Lock
} from "lucide-react";

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role, loading: roleLoading, user } = useAuth();

  const [isStarred, setIsStarred] = useState(false);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [isInstructionsOpen, setIsInstructionsOpen] = useState(false);
  const [activeMethod, setActiveMethod] = useState(1);

  const hasViewed = useRef(false);
  const downloadRef = useRef(null);

  // 1. Fetch Project & Handle Views
  useEffect(() => {
    if (!id) return;

    const fetchProjectAndHandleView = async () => {
      debugLog(`fetchProjectAndHandleView called for ID: "${id}". User: ${user?.uid || "GUEST"}`);
      try {
        const docRef = doc(db, "projects", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const projectData = docSnap.data();
          const fullProjectData = { id: docSnap.id, ...projectData };
          debugLog(`Project document data received for ${id}:`, fullProjectData);
          setProject(fullProjectData);

          // Log View (Analytics)
          logEvent(analytics, 'project_view', {
            id: docSnap.id,
            title: projectData.title,
            category: projectData.category
          });

          // HANDLE VIEW INCREMENT (Server side via Cloud Function)
          if (role !== "admin" && !hasViewed.current) {
            const uid = auth.currentUser?.uid;
            if (uid) {
              debugLog(`Incrementing view for project: ${id} by user: ${uid}`);
              hasViewed.current = true;

              const incViewFn = httpsCallable(functions, 'incrementView');
              try {
                debugLog(`Calling incrementView Cloud Function for projectId: ${id}`);
                const result = await incViewFn({ projectId: id });
                debugLog("incrementView response received:", result.data);

                if (result.data.incremented === false) {
                  debugLog(`View NOT incremented on server: ${result.data.message || "Already viewed by this user"}`);
                  return;
                }
                debugLog(`View SUCCESSFULLY incremented on server for project: ${id}`);

                // Optimistically update local state if needed (though project state might be enough)
                setProject(prev => prev ? ({
                  ...prev,
                  views: (prev.views || 0) + 1
                }) : null);
              } catch (err) {
                errorLog("Error calling incrementView function:", err);
              }
            } else {
              debugLog("GUEST user - skipping view increment.");
            }
          } else if (role === "admin") {
            debugLog(`ADMIN user (${user?.email}) - bypassing view increment for ${id}.`);
          } else if (hasViewed.current) {
            debugLog(`View already recorded in this session for project: ${id} (hasViewed.current is true).`);
          }
        } else {
          debugLog(`Project document DOES NOT EXIST at path: "projects/${id}"`);
          navigate("/404", { replace: true });
        }
      } catch (error) {
        errorLog("Project Fetch Error:", error);
        toast.error("Failed to load project details.");
      } finally {
        setLoading(false);
      }
    };

    if (!roleLoading) {
      fetchProjectAndHandleView();
    }
  }, [id, role, roleLoading, user]);

  // 2. Handle User Auth Side Effects
  useEffect(() => {
    const handleUserStats = async () => {
      if (user && id) {
        try {
          // Update recently viewed with stacking logic
          const userRef = doc(db, "users", user.uid);
          const userSnap = await getDoc(userRef);

          if (userSnap.exists()) {
            const userData = userSnap.data();
            let currentViewed = userData.recentlyViewed || [];

            // Remove if already exists to move to top
            currentViewed = currentViewed.filter(projectId => projectId !== id);

            // Add to beginning
            currentViewed.unshift(id);

            // Limit to 3
            if (currentViewed.length > 3) {
              currentViewed = currentViewed.slice(0, 3);
            }

            await updateDoc(userRef, {
              recentlyViewed: currentViewed,
              lastActive: serverTimestamp()
            });
          }

          const starRef = doc(db, "users", user.uid, "starred", id);
          const starSnap = await getDoc(starRef);
          if (starSnap.exists()) setIsStarred(true);
        } catch (err) {
          if (import.meta.env.DEV) {
            errorLog("Error updating user stats (non-fatal):", err);
          }
        }
      }
    };

    handleUserStats();
  }, [id, user]);



  const getRepoName = (url) => {
    if (!url) return null;
    try {
      const parts = url.replace(/\/$/, "").split("/");
      if (parts.length >= 2) {
        return `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
      }
    } catch (e) {
      return null;
    }
    return null;
  };



  const handleDownloadProject = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    if (role !== "admin") {
      await user.reload(); // Force refresh auth state from Firebase
      await user.getIdToken(true);
      if (!user.emailVerified) {
        toast.error("Please verify your email before downloading.");
        return;
      }
    }

    setDownloading(true);
    const toastId = toast.loading("Preparing secure download...");

    try {
      const secureDownload = httpsCallable(functions, 'secureDownload');
      const result = await secureDownload({ projectId: id });

      const { success, incremented } = result.data;

      if (success) {
        if (incremented) {
          setProject(prev => ({
            ...prev,
            downloadCount: (prev.downloadCount || 0) + 1
          }));
        }

        if (result.data.url) {
          const link = document.createElement("a");
          link.href = result.data.url;
          link.target = "_self";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          toast.success("Download started!", { id: toastId });

          logEvent(analytics, 'project_download', {
            id: project.id,
            title: project.title
          });
        }
      } else {
        toast.error("Secure download URL not available.", { id: toastId });
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        errorLog("Secure Download Failed:", error);
      }
      if (error.code === "functions/resource-exhausted") {
        toast.error("Rate Limit Exceeded. Please wait a minute.", { id: toastId });
      } else {
        toast.error("Download failed: " + error.message, { id: toastId });
      }
    } finally {
      setDownloading(false);
    }
  };

  const toggleStar = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      const starRef = doc(db, "users", user.uid, "starred", id);
      if (isStarred) {
        await deleteDoc(starRef);
        setIsStarred(false);
        toast.success("Removed from Favorites");
      } else {
        await setDoc(starRef, {
          projectId: id,
          starredAt: serverTimestamp()
        });
        setIsStarred(true);
        toast.success("Added to Favorites ⭐");
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        errorLog("Star Error:", error);
      }
      toast.error("Failed to update favorite.");
    }
  };

  return (
    <>
      <Helmet>
        {/* Basic SEO */}
        <title>
          {project ? `${project.title} | ProjectBro` : "Project | ProjectBro"}
        </title>
        <meta
          name="description"
          content={
            project?.description
              ? project.description.substring(0, 160).trim() + "..."
              : "Explore high-quality academic and development projects on ProjectBro."
          }
        />
        <link
          rel="canonical"
          href={`https://projectbro.online/project/${id}`}
          key="canonical-project"
        />

        {/* Open Graph / Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="ProjectBro" />
        <meta
          property="og:url"
          content={`https://projectbro.online/project/${id}`}
          key="og-url-project"
        />
        <meta
          property="og:title"
          content={project ? `${project.title} | ProjectBro` : "Project | ProjectBro"}
        />
        <meta
          property="og:description"
          content={
            project?.description
              ? project.description.substring(0, 160).trim() + "..."
              : "Explore high-quality academic and development projects on ProjectBro."
          }
        />
        <meta
          property="og:image"
          content={
            project?.screenshots?.[0] || "https://projectbro.online/og-default.jpg"
          }
        />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content={project ? `${project.title} | ProjectBro` : "Project | ProjectBro"}
        />
        <meta
          name="twitter:description"
          content={
            project?.description
              ? project.description.substring(0, 160).trim() + "..."
              : "Explore high-quality academic and development projects on ProjectBro."
          }
        />
        <meta
          name="twitter:image"
          content={
            project?.screenshots?.[0] || "https://projectbro.online/og-default.jpg"
          }
        />
      </Helmet>

      {loading || !project ? (
        <div className="min-h-screen flex items-center justify-center text-white">
          Loading...
        </div>
      ) : (
        <main className="min-h-screen py-10 px-4">
          <div className="max-w-4xl mx-auto">
            {/* --- NEW HERO SECTION (GitHub Repo Style) --- */}
            <div className="mb-10 animate-in fade-in slide-in-from-top-4 duration-700">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <div className="flex items-center gap-2 bg-purple-500/10 text-purple-400 px-3 py-1 rounded-full border border-purple-500/20 text-[10px] font-black uppercase tracking-widest">
                  <User className="w-3 h-3" />
                  {project.authorName || (project.sourceType === "projectbro" ? "ProjectBro" : "Community")}
                </div>
                <div className="flex items-center gap-2 bg-blue-500/10 text-blue-400 px-3 py-1 rounded-full border border-blue-500/20 text-[10px] font-black uppercase tracking-widest">
                  {project.category || "General"}
                </div>
                {project.githubUrl && (
                  <div className="flex items-center gap-2 bg-green-500/10 text-green-400 px-3 py-1 rounded-full border border-green-500/20 text-[10px] font-black uppercase tracking-widest">
                    Open Source
                  </div>
                )}
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex-1">
                  <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-tight mb-4 tracking-tight">
                    {project.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-6 text-gray-500 text-sm font-bold">
                    <div className="flex items-center gap-2"><Eye className="w-4 h-4" /> {project.views || 0} <span className="text-gray-600 font-medium">Views</span></div>
                    <div className="flex items-center gap-2"><Download className="w-4 h-4" /> {project.downloadCount || 0} <span className="text-gray-600 font-medium">Downloads</span></div>
                    <div className="flex items-center gap-2"><Star className="w-4 h-4" /> {isStarred ? "Starred" : "Favorite"}</div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {user && (
                    <button
                      onClick={toggleStar}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border font-bold text-sm transition-all duration-300 ${isStarred
                        ? "bg-purple-600 border-purple-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.3)]"
                        : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"}`}
                    >
                      <Star className={`w-4 h-4 ${isStarred ? "fill-white" : ""}`} />
                      {isStarred ? "Saved" : "Save Project"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* --- PRIMARY ACTIONS BAR --- */}
            <div className="grid grid-cols-1 md:flex items-center gap-4 mb-14">
              {user && project.githubUrl ? (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 md:flex-none flex items-center justify-center gap-4 px-8 py-5 md:py-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-lg md:text-xl rounded-[2rem] shadow-2xl shadow-purple-500/20 transition-all transform hover:-translate-y-1 group border border-purple-500/50"
                >
                  <Github className="w-7 h-7" />
                  View on GitHub
                  <ExternalLink className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-all group-hover:translate-x-1" />
                </a>
              ) : user && (project.zipPath || project.filePath || project.zipUrl || project.zipURL || project.fileURL) && (
                <button
                  onClick={handleDownloadProject}
                  disabled={downloading}
                  className="flex-1 md:flex-none flex items-center justify-center gap-4 px-8 py-5 md:py-6 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-black text-lg md:text-xl rounded-[2rem] shadow-2xl shadow-purple-500/20 transition-all transform hover:-translate-y-1 border border-purple-500/50"
                >
                  <Download className="w-7 h-7" />
                  {downloading ? "Processing..." : "Download Project (ZIP)"}
                </button>
              )}

              {user && project.liveDemoUrl && (
                <a
                  href={project.liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 md:flex-none flex items-center justify-center gap-3 px-8 py-5 md:py-6 bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 font-bold text-lg md:text-xl rounded-[2rem] shadow-xl transition-all transform hover:-translate-y-1 group"
                >
                  <Globe className="w-6 h-6 text-blue-400" />
                  Live Demo
                  <ExternalLink className="w-5 h-5 opacity-50 group-hover:opacity-100 transition-all" />
                </a>
              )}

              {user && project.githubUrl && project.filePath && (
                <button
                  onClick={handleDownloadProject}
                  disabled={downloading}
                  className="flex items-center gap-2 px-6 py-5 md:py-6 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10 rounded-[2rem] transition-all text-base font-bold group shadow-xl"
                  title="Download ZIP for offline use"
                >
                  <Download className="w-5 h-5" />
                  {downloading ? "..." : "ZIP"}
                </button>
              )}
            </div>

            {/* Project Screenshots Section (MOVED UP FOR GUESTS) */}
            {project.screenshots && project.screenshots.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <h3 className="text-xl font-bold text-white border-l-4 border-purple-500 pl-3">Project Screenshots</h3>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-400"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" /></svg>
                </div>
                <div className="flex gap-6 overflow-x-auto pb-6 scrollbar-hide snap-x">
                  {project.screenshots.map((url, index) => (
                    <img
                      key={index}
                      src={url}
                      alt={`Project screenshot showing ${project.title} interface and features - Screenshot ${index + 1}`}
                      loading="lazy"
                      className="h-64 md:h-80 w-auto rounded-3xl border border-white/10 hover:border-purple-500/50 hover:scale-[1.02] transition duration-500 shadow-2xl cursor-pointer object-cover snap-center"
                      onClick={() => setSelectedImage({ url, index })}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Email Verification Banner (if needed) */}
            {user && role !== 'admin' && !user.emailVerified && (
              <div className="mb-8 p-6 bg-yellow-500/10 border border-yellow-500/20 rounded-[2rem] flex items-start gap-5 animate-pulse">
                <AlertCircle className="w-6 h-6 text-yellow-500 shrink-0 mt-1" />
                <div>
                  <p className="font-bold text-yellow-500 mb-1">Verify your email to enable downloads</p>
                  <p className="text-yellow-500/70 text-sm mb-3 italic">Some professional resources require a verified account.</p>
                  <button
                    onClick={async () => {
                      const toastId = toast.loading("Sending verification email...");
                      try {
                        await sendEmailVerification(user);
                        toast.success("Verification email resent!", { id: toastId });
                      } catch (err) {
                        toast.error("Error: " + err.message, { id: toastId });
                      }
                    }}
                    className="text-xs font-black uppercase tracking-widest border-b border-yellow-500/30 hover:text-yellow-400 transition-colors"
                  >
                    Resend Verification
                  </button>
                </div>
              </div>
            )}

            {/* --- RESTRICTED CONTENT AREA --- */}
            <div className="relative">
              <div className={`transition-all duration-500 ${!user ? "blur-[8px] select-none pointer-events-none opacity-40" : ""}`}>

                <div className="bg-[#131313] border border-white/5 rounded-[2.5rem] p-8 md:p-10 mb-10 shadow-2xl relative overflow-hidden group/desc">
                  <div className="absolute top-0 right-0 p-10 opacity-[0.03] group-hover/desc:opacity-[0.05] transition-opacity pointer-events-none">
                    <FileText className="w-64 h-64 -rotate-12" />
                  </div>
                  <h3 className="text-[10px] uppercase tracking-[0.2em] font-black text-purple-500 mb-6 flex items-center gap-3">
                    <div className="w-8 h-[1px] bg-purple-500/30"></div> About Project
                  </h3>
                  <p className={`text-xl text-gray-300 leading-relaxed font-medium italic whitespace-pre-wrap ${!isDescriptionExpanded ? "line-clamp-6" : ""}`}>
                    {project.description}
                  </p>
                  {project.description && project.description.length > 300 && (
                    <button
                      onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                      className="mt-6 flex items-center gap-2 text-purple-400 hover:text-purple-300 font-black text-xs uppercase tracking-widest focus:outline-none group/btn"
                    >
                      {isDescriptionExpanded ? "Show Less" : "Expand Description"}
                      <div className={`w-4 h-4 transition-transform duration-300 ${isDescriptionExpanded ? 'rotate-180' : ''}`}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                      </div>
                    </button>
                  )}

                  {/* GitHub Mini Info Card */}
                  {project.githubUrl && (
                    <div className="mt-10 p-6 bg-black/40 border border-white/5 rounded-3xl flex items-center justify-between group/repo">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center border border-white/10 group-hover/repo:border-purple-500/50 transition-colors">
                          <Github className="w-6 h-6 text-gray-400 group-hover/repo:text-white transition-colors" />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-widest text-gray-500 font-bold mb-1">Source Code</p>
                          <p className="text-lg font-black text-white group-hover/repo:text-purple-400 transition-colors truncate">
                            {getRepoName(project.githubUrl) || "GitHub Repository"}
                          </p>
                        </div>
                      </div>
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/5 hover:border-purple-500/30 hover:bg-white/10 transition-all"
                      >
                        <ExternalLink className="w-4 h-4 text-gray-500" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Dynamic Installation Card */}
                <div className="mb-12">
                  <h3 className="text-xl font-black text-white mb-6 flex items-center gap-3">
                    <Terminal className="w-6 h-6 text-purple-500" />
                    Installation & Setup
                  </h3>

                  <div className="bg-[#0d0d0d] border border-white/5 rounded-3xl overflow-hidden shadow-2xl">
                    <div className="flex items-center justify-between px-6 py-3 bg-white/5 border-b border-white/10">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
                        <div className="w-3 h-3 rounded-full bg-yellow-500/50"></div>
                        <div className="w-3 h-3 rounded-full bg-green-500/50"></div>
                      </div>
                      <span className="text-[10px] uppercase tracking-widest font-black text-gray-500">Terminal — bash</span>
                    </div>

                    <div className="p-8 space-y-8">
                      {project.githubUrl ? (
                        <div className="space-y-6">
                          <div className="group/step">
                            <div className="flex items-center gap-4 mb-3">
                              <div className="w-6 h-6 rounded-full bg-purple-500/10 flex items-center justify-center text-[10px] font-black text-purple-400 border border-purple-500/20">1</div>
                              <p className="text-sm font-bold text-gray-300">Clone the repository</p>
                            </div>
                            <div className="relative group/cmd">
                              <code className="block w-full bg-black/50 p-4 rounded-xl text-purple-300 font-mono text-sm border border-white/5 group-hover/cmd:border-purple-500/30 transition-colors">
                                git clone {project.githubUrl}
                              </code>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(`git clone ${project.githubUrl}`);
                                  toast.success("Clone command copied! 📋");
                                }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/5 hover:bg-white/10 rounded-lg text-gray-500 transition-all opacity-0 group-hover/cmd:opacity-100"
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="group/step">
                            <div className="flex items-center gap-4 mb-3">
                              <div className="w-6 h-6 rounded-full bg-purple-500/10 flex items-center justify-center text-[10px] font-black text-purple-400 border border-purple-500/20">2</div>
                              <p className="text-sm font-bold text-gray-300">Enter project directory</p>
                            </div>
                            <div className="relative group/cmd">
                              <code className="block w-full bg-black/50 p-4 rounded-xl text-purple-300 font-mono text-sm border border-white/5 group-hover/cmd:border-purple-500/30 transition-colors">
                                cd {getRepoName(project.githubUrl)?.split('/')[1] || "project-folder"}
                              </code>
                              <button
                                onClick={() => {
                                  const folder = getRepoName(project.githubUrl)?.split('/')[1] || "project-folder";
                                  navigator.clipboard.writeText(`cd ${folder}`);
                                  toast.success("Directory command copied! 📋");
                                }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/5 hover:bg-white/10 rounded-lg text-gray-500 transition-all opacity-0 group-hover/cmd:opacity-100"
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="group/step">
                            <div className="flex items-center gap-4 mb-3">
                              <div className="w-6 h-6 rounded-full bg-purple-500/10 flex items-center justify-center text-[10px] font-black text-purple-400 border border-purple-500/20">3</div>
                              <p className="text-sm font-bold text-gray-300">Install dependencies & Run</p>
                            </div>
                            <div className="relative group/cmd">
                              <div className="bg-black/50 p-4 rounded-xl border border-white/5 space-y-2 group-hover/cmd:border-purple-500/30 transition-colors">
                                <code className="block text-green-400 font-mono text-sm font-bold">npm install</code>
                                <code className="block text-green-400 font-mono text-sm font-bold">npm run dev</code>
                              </div>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(`npm install && npm run dev`);
                                  toast.success("Execution commands copied! 📋");
                                }}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-white/5 hover:bg-white/10 rounded-lg text-gray-500 transition-all opacity-0 group-hover/cmd:opacity-100"
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          <div className="flex items-center gap-4 mb-2">
                            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                              <Info className="w-5 h-5 text-blue-400" />
                            </div>
                            <div>
                              <p className="font-bold text-gray-200">ZIP Installation</p>
                              <p className="text-xs text-gray-500">Manual setup instructions</p>
                            </div>
                          </div>
                          <ol className="list-decimal list-inside space-y-4 text-gray-300 text-sm font-medium">
                            <li className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl">Download and extract the <span className="text-purple-400 font-black">ZIP folder</span>.</li>
                            <li className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl">Open the folder in <span className="text-purple-400 font-black">VS Code</span>.</li>
                            <li className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl">Right-click <span className="text-green-400 font-mono">index.html</span> and select <span className="text-blue-400 font-bold">"Open with Live Server"</span>.</li>
                          </ol>
                        </div>
                      )}
                    </div>

                    <div className="px-8 py-4 bg-white/5 border-t border-white/10 flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Setup Environment Ready</p>
                    </div>
                  </div>
                </div>

              </div>

              {/* AUTH OVERLAY */}
              {!user && (
                <div className="absolute inset-0 flex items-center justify-center z-10 px-4">
                  <div className="bg-[#1a1033]/90 backdrop-blur-2xl p-8 rounded-3xl shadow-2xl text-center border border-purple-500/30 w-full max-w-sm sticky top-1/2 -translate-y-1/2 shadow-[0_0_100px_rgba(139,92,246,0.15)]">
                    <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-purple-500/30">
                      <Lock className="w-8 h-8 text-purple-400" />
                    </div>
                    <h3 className="text-2xl mb-3 font-black text-white">Unlock Full Details</h3>
                    <p className="text-gray-400 text-sm mb-8">Login or create an account to view the project description, installation steps, and download resources.</p>

                    <button
                      onClick={() => navigate("/login")}
                      className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white py-4 rounded-xl font-bold transition duration-300 shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_30px_rgba(139,92,246,0.5)] transform hover:-translate-y-1"
                    >
                      Login to Continue
                    </button>

                    <p className="mt-6 text-sm text-gray-500">
                      New here? <button onClick={() => navigate("/register")} className="text-purple-400 font-bold hover:text-purple-300 hover:underline">Sign up for free</button>
                    </p>
                  </div>
                </div>
              )}
            </div>


          </div>

          {/* Fullscreen Image Modal */}
          {selectedImage && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4"
              onClick={() => setSelectedImage(null)}
              role="dialog"
              aria-modal="true"
              aria-label="Fullscreen image viewer"
            >
              {/* Close Button */}
              <button
                className="absolute top-6 right-6 text-white text-4xl hover:text-gray-300 transition z-50"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage(null);
                }}
                aria-label="Close fullscreen image"
              >
                &times;
              </button>

              {/* Previous Button */}
              <button
                className="absolute left-4 md:left-10 z-50 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition backdrop-blur-md"
                onClick={(e) => {
                  e.stopPropagation();
                  const newIndex = selectedImage.index === 0 ? project.screenshots.length - 1 : selectedImage.index - 1;
                  setSelectedImage({ url: project.screenshots[newIndex], index: newIndex });
                }}
                aria-label="Previous image"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
              </button>

              {/* Next Button */}
              <button
                className="absolute right-4 md:right-10 z-50 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition backdrop-blur-md"
                onClick={(e) => {
                  e.stopPropagation();
                  const newIndex = selectedImage.index === project.screenshots.length - 1 ? 0 : selectedImage.index + 1;
                  setSelectedImage({ url: project.screenshots[newIndex], index: newIndex });
                }}
                aria-label="Next image"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
              </button>

              <img
                src={selectedImage.url}
                alt={`Fullscreen project screenshot of ${project.title}`}
                className="max-w-full max-h-[90vh] rounded-lg shadow-2xl border border-purple-500/30"
                onClick={(e) => e.stopPropagation()} // Prevent closing when clicking the image
              />
            </div>
          )}
        </main>
      )}
    </>
  );
}
