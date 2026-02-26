import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import { doc, getDoc, setDoc, serverTimestamp, collection, addDoc, updateDoc, increment, deleteDoc } from "firebase/firestore";
import { sendEmailVerification } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { db, auth, functions } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { debugLog, errorLog } from "../utils/logger";
import toast from "react-hot-toast";
import { logEvent } from "firebase/analytics";
import { analytics } from "../firebase";
import { Helmet } from "react-helmet-async";

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role, loading: roleLoading, user } = useAuth();

  const [isStarred, setIsStarred] = useState(false);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeSnippetIndex, setActiveSnippetIndex] = useState(0);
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
          await setDoc(doc(db, "users", user.uid, "recentlyViewed", id), {
            projectId: id,
            viewedAt: serverTimestamp()
          });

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



  const handleCopy = () => {
    const codeToCopy = project.codeSnippets?.[activeSnippetIndex]?.code || project.code;
    navigator.clipboard.writeText(codeToCopy);
    toast.success("Code copied to clipboard! 🚀");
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
            <div className="flex justify-between items-start mb-6">
              <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 drop-shadow-md">
                {project.title}
              </h1>

              {user && (
                <button
                  onClick={toggleStar}
                  className={`text-2xl transition transform hover:scale-110 p-2 rounded-full hover:bg-white/5 ${isStarred ? "grayscale-0" : "grayscale opacity-50 hover:opacity-100"}`}
                  title={isStarred ? "Unstar Project" : "Star Project"}
                >
                  ⭐
                </button>
              )}
            </div>

            <div className="bg-[#131313] border border-white/10 rounded-2xl p-6 mb-8 shadow-2xl relative overflow-hidden">
              <p className={`text-lg text-gray-300 leading-relaxed font-light whitespace-pre-wrap ${!isDescriptionExpanded ? "line-clamp-6" : ""}`}>
                {project.description}
              </p>
              {project.description && project.description.length > 300 && (
                <button
                  onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                  className="mt-2 text-purple-400 hover:text-purple-300 font-semibold text-sm focus:outline-none hover:underline"
                >
                  {isDescriptionExpanded ? "Read Less" : "Read More..."}
                </button>
              )}
            </div>

            {/* Actions Bar (Download & Verify) */}
            {user && project.filePath && (
              <div ref={downloadRef} className="mb-8 flex flex-col items-start gap-4">
                <button
                  onClick={handleDownloadProject}
                  className={`w-full md:w-auto px-8 py-4 rounded-xl shadow-lg transform transition duration-300 flex justify-center items-center gap-3 font-bold text-lg min-w-[200px] ${downloading
                    ? "bg-gray-800 cursor-not-allowed opacity-50 text-gray-400"
                    : "bg-gradient-to-r from-green-500 to-emerald-600 hover:scale-105 hover:from-green-400 hover:to-emerald-500 text-white hover:shadow-green-500/20"
                    }`}
                >
                  {downloading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </>
                  ) : (
                    <>
                      <span className="flex items-center gap-2">Download Zip folder <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-yellow-400 fill-yellow-400/20"><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /></svg></span>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
                    </>
                  )}
                </button>
                {role !== 'admin' && !user.emailVerified && (
                  <div className="flex items-center gap-2 text-yellow-500 text-sm bg-yellow-500/5 px-4 py-2 rounded-lg border border-yellow-500/10">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" /></svg>
                    <div className="flex flex-col">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium">Please verify your email to download this project.</span>
                        <span className="opacity-90">After verifying, click the Download button again.</span>
                        <span className="text-xs opacity-75">If it still doesn't work, refresh the page once.</span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={async () => {
                            const toastId = toast.loading("Sending verification email...");
                            try {
                              await sendEmailVerification(user);
                              toast.success("Verification email resent. Please check your inbox (or Spam folder).", { id: toastId });
                            } catch (err) {
                              toast.error("Failed to send email: " + err.message, { id: toastId });
                            }
                          }}
                          className="text-yellow-400 hover:text-yellow-300 font-bold underline transition-colors"
                        >
                          Resend Verification Email
                        </button>
                        <span className="text-[10px] opacity-50">• Check Spam/Promotions folder</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* How To Run Instructions */}
            <div className="mb-8">
              <button
                onClick={() => setIsInstructionsOpen(!isInstructionsOpen)}
                className="flex items-center gap-3 w-full text-left group cursor-pointer"
              >
                <h3 className="text-lg font-bold text-white group-hover:text-purple-300 transition-colors duration-200">
                  HOW TO RUN THIS PROJECT ON YOUR DEVICE❔
                </h3>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`text-purple-400 transition-transform duration-300 ${isInstructionsOpen ? "rotate-180" : "rotate-0"}`}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              <div
                className={`overflow-hidden transition-all duration-500 ease-in-out ${isInstructionsOpen ? "max-h-[800px] opacity-100 mt-4" : "max-h-0 opacity-0 mt-0"
                  }`}
              >
                <div className="bg-gradient-to-br from-purple-900/40 to-black/40 border border-purple-500/20 rounded-2xl overflow-hidden text-gray-200">

                  {/* Method Tabs */}
                  <div className="flex gap-2 px-6 py-3 bg-white/5 border-b border-white/10">
                    <button
                      onClick={() => setActiveMethod(1)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-mono transition-colors border ${activeMethod === 1
                        ? "bg-purple-600/20 border-purple-500 text-purple-300"
                        : "bg-transparent border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5"
                        }`}
                    >
                      💻 Method 1
                    </button>
                    <button
                      onClick={() => setActiveMethod(2)}
                      className={`px-4 py-1.5 rounded-lg text-sm font-mono transition-colors border ${activeMethod === 2
                        ? "bg-purple-600/20 border-purple-500 text-purple-300"
                        : "bg-transparent border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5"
                        }`}
                    >
                      🚀 Method 2
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full ml-1">Recommended</span>
                    </button>
                  </div>

                  {/* Tab Content */}
                  <div className="p-6">
                    {activeMethod === 1 && (
                      <div>
                        <p className="text-sm text-gray-400 mb-4">Quick Run — Beginner Friendly</p>
                        <ol className="list-decimal list-inside space-y-2 text-gray-300 text-sm">
                          <li>Download the ZIP folder.</li>
                          <li>Extract the ZIP file.</li>
                          <li>Open the extracted folder.</li>
                          <li>
                            Double-click <span className="bg-black/50 px-2 py-1 rounded text-purple-300 font-mono text-sm">index.html</span>.
                          </li>
                          <li>The application will open in your browser.</li>
                        </ol>
                      </div>
                    )}

                    {activeMethod === 2 && (
                      <div>
                        <p className="text-sm text-gray-400 mb-4">Recommended — Live Server + Full Support</p>
                        <ol className="list-decimal list-inside space-y-2 text-gray-300 text-sm">
                          <li>Download and extract the ZIP folder.</li>
                          <li>Open the folder in <span className="text-purple-300 font-semibold">VS Code</span>.</li>
                          <li>Install the <span className="text-purple-300 font-semibold">Live Server</span> extension.</li>
                          <li>
                            Right-click <span className="bg-black/50 px-2 py-1 rounded text-purple-300 font-mono text-sm">index.html</span> → Click <span className="text-purple-300">"Open with Live Server"</span>.
                          </li>
                          <li>The project will run on <span className="text-green-400 font-mono">http://localhost</span> with full PWA support.</li>
                        </ol>
                      </div>
                    )}
                  </div>

                </div>
              </div>
            </div>

            {/* Project Screenshots Section */}
            {project.screenshots && project.screenshots.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <h3 className="text-xl font-bold text-white border-l-4 border-purple-500 pl-3">Project Screenshots</h3>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-400"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" /></svg>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                  {project.screenshots.map((url, index) => (
                    <img
                      key={index}
                      src={url}
                      alt={`Project screenshot showing ${project.title} interface and features - Screenshot ${index + 1}`}
                      loading="lazy"
                      className="h-48 w-auto rounded-xl border border-white/10 hover:border-purple-500/50 hover:scale-105 transition duration-300 shadow-md cursor-pointer object-cover"
                      onClick={() => setSelectedImage({ url, index })}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Partial Preview Note */}
            <div className="mb-8 mt-2 text-center px-4 preview-note">
              <p className="text-sm text-gray-300 font-light">
                The snippet below showcases selected sections of the project for demonstration purposes.
                For the complete source code and full implementation details, please download the <span
                  className="text-purple-400 font-semibold cursor-pointer hover:text-purple-300 hover:underline transition-colors"
                  onClick={() => downloadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                >ZIP file above</span>.
              </p>
            </div>

            <div className="relative group">
              <div className={`bg-[#0a0a0a] rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative ${!user ? "select-none" : ""}`}>
                <div className="flex items-center justify-between px-6 py-3 bg-white/5 border-b border-white/10 flex-wrap gap-4">
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                    {project.codeSnippets && project.codeSnippets.length > 0 ? (
                      project.codeSnippets.map((snippet, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveSnippetIndex(idx)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors border ${activeSnippetIndex === idx
                            ? "bg-purple-600/20 border-purple-500 text-purple-300"
                            : "bg-transparent border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/5"
                            }`}
                        >
                          {snippet.title || `Snippet ${idx + 1}`}
                        </button>
                      ))
                    ) : (
                      <span className="text-sm text-gray-400">Sample Code</span>
                    )}
                  </div>
                  {user && (
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={handleCopy}
                        className="flex items-center gap-2 text-xs bg-purple-600/10 hover:bg-purple-600/20 text-purple-300 hover:text-white border border-purple-500/20 px-3 py-1.5 rounded-lg transition duration-200 font-semibold group"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70 group-hover:opacity-100"><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
                        Copy Code
                      </button>
                    </div>
                  )}
                </div>
                <pre className={`p-6 overflow-x-auto text-sm font-mono text-green-400 bg-black scrollbar-hide ${!user ? "blur-sm opacity-50" : ""}`}>
                  <code>
                    {project.codeSnippets?.[activeSnippetIndex]?.code || project.code}
                  </code>
                </pre>
              </div>

              {!user && (
                <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/50 backdrop-blur-[2px] rounded-2xl">
                  <div className="bg-[#1a1033]/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl text-center border border-purple-500/30 w-full max-w-sm mx-4">
                    <p className="text-xl mb-6 font-bold text-white">Login to view sample code 🔒</p>
                    <button
                      onClick={() => navigate("/login")}
                      className="w-full bg-gradient-to-r from-purple-600 to-purple-500 hover:from-purple-500 hover:to-purple-400 text-white py-3 rounded-xl font-bold transition duration-300 shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_30px_rgba(139,92,246,0.5)] transform hover:-translate-y-1"
                    >
                      Login Now
                    </button>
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
