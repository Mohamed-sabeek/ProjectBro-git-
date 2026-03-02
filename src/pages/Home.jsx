import { useState, useEffect } from "react";
import { collection, query, orderBy, getDocs, doc, setDoc, deleteDoc, serverTimestamp, limit, startAfter, getDoc, getCountFromServer, where } from "firebase/firestore";
import { db, auth } from "../firebase";
import { Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import SkeletonCard from "../components/SkeletonCard";
import CountUp from "../components/CountUp";
import { Search, FolderOpen, Star, Eye, Download } from "lucide-react";
import { Helmet } from "react-helmet-async";

export default function Home() {
  const { role } = useAuth();
  const [projects, setProjects] = useState([]);
  const [user, setUser] = useState(null);
  const [starredProjects, setStarredProjects] = useState(new Set());
  const [stats, setStats] = useState({ projects: 0, downloads: 0, users: 0, githubClicks: 0 });

  // Filters & Sort State
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedLanguage, setSelectedLanguage] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("Newest"); // Optional: Consider changing this default if downloadsCount is the core metric

  const [lastVisible, setLastVisible] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    // Listen for auth state
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        fetchStarredProjects(currentUser.uid);
      } else {
        setStarredProjects(new Set());
      }
    });

    // Initial Fetch
    fetchProjects();
    fetchStats();

    return () => {
      unsubscribeAuth();
    };
  }, []);

  const fetchStats = async () => {
    try {
      const statsRef = doc(db, "stats", "global");
      const statsSnap = await getDoc(statsRef);

      if (statsSnap.exists()) {
        const data = statsSnap.data();
        setStats({
          projects: data.totalProjects || 0,
          downloads: data.totalDownloads || 0,
          users: data.totalUsers || 0
        });
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Error fetching global stats:", error);
      }
    }
  };

  const fetchProjects = async (isLoadMore = false) => {
    if (loading) return;
    setLoading(true);

    try {
      let q = query(
        collection(db, "projects"),
        limit(12)
      );

      if (isLoadMore && lastVisible) {
        q = query(
          collection(db, "projects"),
          startAfter(lastVisible),
          limit(12)
        );
      }

      const snapshot = await getDocs(q);
      const newProjects = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      if (snapshot.docs.length < 12) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }

      if (snapshot.docs.length > 0) {
        setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
        if (isLoadMore) {
          setProjects(prev => [...prev, ...newProjects]);
        } else {
          setProjects(newProjects);
        }
      } else {
        if (!isLoadMore) setProjects([]);
      }

    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Error fetching projects:", error);
      }
      toast.error("Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  const fetchStarredProjects = async (uid) => {
    try {
      const q = query(collection(db, "users", uid, "starred"));
      const snapshot = await getDocs(q);
      const starredIds = new Set(snapshot.docs.map(doc => doc.id));
      setStarredProjects(starredIds);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Error fetching starred projects:", error);
      }
    }
  };

  const toggleStar = async (e, projectId) => {
    e.preventDefault(); // Prevent navigation
    if (!user) {
      toast.error("Please login to star projects! ⭐");
      return;
    }

    try {
      const starRef = doc(db, "users", user.uid, "starred", projectId);
      const starSnap = await getDoc(starRef);

      if (starSnap.exists()) {
        await deleteDoc(starRef);
        setStarredProjects(prev => {
          const newSet = new Set(prev);
          newSet.delete(projectId);
          return newSet;
        });
        toast.success("Removed from favorites");
      } else {
        await setDoc(starRef, {
          projectId,
          starredAt: serverTimestamp()
        });
        setStarredProjects(prev => new Set(prev).add(projectId));
        toast.success("Added to favorites ⭐");
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error("Star Error:", error);
      }
      toast.error("Failed to update favorite.");
    }
  };

  // Filter & Sort Logic
  const filteredProjects = projects
    .filter(project => {
      const matchesSearch = project.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (project.description && project.description.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesCategory = selectedCategory === "All" || project.category === selectedCategory;
      const matchesLanguage = selectedLanguage === "All" ||
        (project.languages && project.languages.includes(selectedLanguage));
      const matchesSource = sourceFilter === "all" ||
        (sourceFilter === "user" && project.sourceType === "user") ||
        (sourceFilter === "projectbro" && project.sourceType !== "user");
      const matchesStatus = !project.status || project.status === "approved";
      return matchesStatus && matchesSearch && matchesCategory && matchesLanguage && matchesSource;
    })
    .sort((a, b) => {
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const getScore = (p) => {
          const title = p.title.toLowerCase();
          const desc = (p.description || "").toLowerCase();
          if (title.startsWith(term)) return 3;
          if (title.includes(term)) return 2;
          if (desc.includes(term)) return 1;
          return 0;
        };
        const scoreA = getScore(a);
        const scoreB = getScore(b);
        if (scoreA !== scoreB) return scoreB - scoreA;
      }

      if (sortBy === "Newest") return b.createdAt?.toMillis() - a.createdAt?.toMillis();
      if (sortBy === "Most Viewed") return (b.views || 0) - (a.views || 0);
      if (sortBy === "Most Downloaded") return (b.githubClicks || 0) - (a.githubClicks || 0);
      return 0;
    });

  return (
    <main className="h-screen overflow-y-scroll scrollbar-hide bg-[#0a0a0a]">
      <Helmet>
        <title>ProjectBro – Free Academic Projects with Source Code for Students</title>

        <link
          rel="canonical"
          href="https://projectbro.online/"
          key="canonical-home"
        />

        <meta
          property="og:url"
          content="https://projectbro.online/"
          key="og-url-home"
        />
      </Helmet>
      {/* SaaS Hero Section */}
      <div className="relative overflow-hidden pt-32 pb-20 px-4">
        {/* Background Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-purple-600/20 rounded-full blur-[120px] -z-10 opacity-50 pointer-events-none"></div>

        <div className="text-center max-w-4xl mx-auto z-10 relative">

          <h1 className="text-5xl md:text-7xl font-extrabold mb-6 tracking-tight leading-tight">
            Build Faster with <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400">
              Ready-Made Code
            </span>
          </h1>
          <p className="text-gray-400 text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Access hundreds of verified projects. Pull from GitHub, clone repositories, and ace your assignments with zero stress.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => document.getElementById('projects-grid').scrollIntoView({ behavior: 'smooth' })}
              className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 px-8 rounded-full shadow-[0_0_20px_rgba(147,51,234,0.3)] hover:shadow-[0_0_30px_rgba(147,51,234,0.5)] transition duration-300 transform hover:-translate-y-1 text-lg"
            >
              Browse Projects
            </button>
            {user ? (
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/dashboard"
                  className="bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold py-4 px-8 rounded-full transition duration-300 backdrop-blur-sm text-lg"
                >
                  Dashboard
                </Link>
                {user && role !== 'admin' && (
                  <Link
                    to="/upload"
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-full shadow-lg transition duration-300 transform hover:-translate-y-1 text-lg"
                  >
                    Upload Your Project
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/register"
                  className="bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold py-4 px-8 rounded-full transition duration-300 backdrop-blur-sm text-lg"
                >
                  Get Started
                </Link>
                <Link
                  to="/login"
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-full shadow-lg transition duration-300 transform hover:-translate-y-1 text-lg"
                >
                  Upload Your Project
                </Link>
              </div>
            )}
          </div>

          {/* Social Proof Stats */}
          <div className="mt-16 mb-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="bg-white/5 border border-purple-500/20 rounded-xl p-6 hover:scale-105 transition duration-300">
              <h3 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                <CountUp end={stats.projects} suffix="+" />
              </h3>
              <p className="text-gray-400 text-sm mt-2">Projects Available</p>
            </div>
            <div className="bg-white/5 border border-purple-500/20 rounded-xl p-6 hover:scale-105 transition duration-300">
              <h3 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                <CountUp end={stats.downloads} suffix="+" />
              </h3>
              <p className="text-gray-400 text-sm mt-2">Total Downloads</p>
            </div>
            <div className="bg-white/5 border border-purple-500/20 rounded-xl p-6 hover:scale-105 transition duration-300">
              <h3 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                <CountUp end={stats.users} suffix="+" />
              </h3>
              <p className="text-gray-400 text-sm mt-2">Active Users</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="max-w-7xl mx-auto px-4 -mt-8 relative z-20 mb-12">
        <div className="bg-[#131313]/90 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-2xl flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              id="home-search"
              type="text"
              placeholder="Search projects..."
              className="w-full bg-black/20 text-white border border-white/10 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-purple-500 transition-colors placeholder-gray-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search projects"
            />
          </div>

          <select
            id="home-category-filter"
            className="bg-[#131313] text-gray-300 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 cursor-pointer hover:border-purple-500/50 transition-colors"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All" className="bg-[#131313] text-white">All Categories</option>
            <option value="Web" className="bg-[#131313] text-white">Web Development</option>
            <option value="AI" className="bg-[#131313] text-white">AI & ML</option>
            <option value="Data Structures" className="bg-[#131313] text-white">Data Structures</option>
            <option value="Mini Project" className="bg-[#131313] text-white">Mini Projects</option>
            <option value="Final Year" className="bg-[#131313] text-white">Final Year</option>
            <option value="Other" className="bg-[#131313] text-white">Other</option>
          </select>

          <select
            id="home-source-filter"
            className="bg-[#131313] text-gray-300 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 cursor-pointer hover:border-purple-500/50 transition-colors"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label="Filter by source"
          >
            <option value="all" className="bg-[#131313] text-white">All Sources</option>
            <option value="user" className="bg-[#131313] text-white">By Users</option>
            <option value="projectbro" className="bg-[#131313] text-white">By ProjectBro</option>
          </select>

          <select
            id="home-language-filter"
            className="bg-[#131313] text-gray-300 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 cursor-pointer hover:border-purple-500/50 transition-colors"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            aria-label="Filter by language"
          >
            <option value="All" className="bg-[#131313] text-white">All Languages</option>
            <option value="JavaScript" className="bg-[#131313] text-white">JavaScript</option>
            <option value="TypeScript" className="bg-[#131313] text-white">TypeScript</option>
            <option value="React" className="bg-[#131313] text-white">React</option>
            <option value="Node.js" className="bg-[#131313] text-white">Node.js</option>
            <option value="Python" className="bg-[#131313] text-white">Python</option>
            <option value="Java" className="bg-[#131313] text-white">Java</option>
            <option value="C++" className="bg-[#131313] text-white">C++</option>
            <option value="HTML" className="bg-[#131313] text-white">HTML</option>
            <option value="CSS" className="bg-[#131313] text-white">CSS</option>
            <option value="Other" className="bg-[#131313] text-white">Other</option>
          </select>

          <select
            id="home-sort"
            className="bg-[#131313] text-gray-300 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-purple-500 cursor-pointer hover:border-purple-500/50 transition-colors"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort projects"
          >
            <option value="Newest" className="bg-[#131313] text-white">Newest First</option>
            <option value="Most Viewed" className="bg-[#131313] text-white">Most Viewed</option>
            <option value="Most Downloaded" className="bg-[#131313] text-white">Most Downloaded</option>
          </select>
        </div>
      </div>

      {/* Project Grid */}
      <div id="projects-grid" className="p-8 grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
        {loading && projects.length === 0 ? (
          // Skeleton Loading State
          Array(6).fill(0).map((_, i) => <SkeletonCard key={i} />)
        ) : filteredProjects.length === 0 ? (
          <div className="col-span-3 text-center py-20 flex flex-col items-center justify-center">
            <FolderOpen className="w-16 h-16 text-gray-600 mb-4" />
            <p className="text-gray-500 text-xl font-medium">No projects found matching your filters.</p>
            <button onClick={() => { setSearchTerm(""); setSelectedCategory("All"); setSelectedLanguage("All"); }} className="mt-4 text-purple-400 hover:text-purple-300 underline">Clear Filters</button>
          </div>
        ) : (
          filteredProjects.map(project => (
            <Link
              key={project.id}
              to={`/project/${project.id}`}
              className="bg-[#131313] border border-white/5 rounded-2xl p-6 hover:-translate-y-2 hover:shadow-2xl hover:shadow-purple-900/10 hover:border-purple-500/30 transition-all duration-300 group flex flex-col justify-between h-full"
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className="flex gap-2 mb-2 flex-wrap">
                    {project.category && <span className="bg-purple-500/10 text-purple-300 text-[10px] uppercase font-bold px-2.5 py-1 rounded-md tracking-wider border border-purple-500/20">{project.category}</span>}
                    {project.languages?.map((lang, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 text-sm bg-blue-900/30 text-blue-400 rounded-full"
                      >
                        {lang}
                      </span>
                    ))}
                  </div>
                  {user && (
                    <button
                      onClick={(e) => toggleStar(e, project.id)}
                      className="p-2 -mr-2 -mt-2 rounded-full hover:bg-white/5 transition-colors focus:outline-none z-10 relative group/star"
                      title={starredProjects.has(project.id) ? "Unstar" : "Star"}
                      aria-label={starredProjects.has(project.id) ? "Unstar project" : "Star project"}
                    >
                      <span className={`block transition-transform duration-200 group-active/star:scale-75 ${starredProjects.has(project.id) ? "text-yellow-400 scale-110" : "text-gray-400 group-hover/star:text-yellow-400"}`}>
                        <Star className="w-6 h-6" fill={starredProjects.has(project.id) ? "currentColor" : "none"} />
                      </span>
                    </button>
                  )}
                </div>

                <h2 className="text-xl font-bold text-white group-hover:text-purple-400 transition-colors mb-2 line-clamp-1">
                  {project.title}
                </h2>

                {/* Attribution Badge */}
                <div className="mb-4">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${project.sourceType === "user"
                    ? "bg-blue-500/10 text-blue-400 border-blue-500/20"
                    : "bg-purple-500/10 text-purple-400 border-purple-500/20"
                    }`}>
                    By {project.sourceType === "user" ? project.authorName : "ProjectBro"}
                  </span>
                </div>

                <p className="text-gray-400 line-clamp-2 text-sm leading-relaxed mb-6 h-10">
                  {project.description}
                </p>
              </div>

              <div className="pt-4 border-t border-white/5 flex justify-between items-center text-xs font-medium text-gray-500">
                <div className="flex gap-4">
                  <span className="flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" />
                    {project.views || 0}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5" />
                    {project.githubClicks || 0}
                  </span>
                </div>
                <span>{project.createdAt?.toDate().toLocaleDateString()}</span>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* Pagination Load More */}
      {hasMore && !loading && filteredProjects.length > 0 && (
        <div className="flex justify-center pb-20">
          <button
            onClick={() => fetchProjects(true)}
            className="bg-[#131313] hover:bg-[#1a1a1a] text-gray-300 border border-white/10 font-bold py-3 px-8 rounded-full shadow-lg transition duration-300 hover:text-white hover:border-purple-500/50"
          >
            Load More Projects
          </button>
        </div>
      )}
      {loading && projects.length > 0 && <div className="text-center pb-20 text-gray-500 italic">Loading more...</div>}
    </main>
  );
}
