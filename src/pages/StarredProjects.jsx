import { useState, useEffect } from "react";
import { db } from "../firebase";
import { collection, getDocs, query, orderBy, doc, getDoc } from "firebase/firestore";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function StarredProjects() {
    const { user, loading: roleLoading } = useAuth();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        if (roleLoading) return;
        if (!user) {
            navigate("/login");
            return;
        }

        const fetchProjects = async () => {
            try {
                // Fetch Starred Projects
                const starredSnap = await getDocs(query(collection(db, "users", user.uid, "starred"), orderBy("starredAt", "desc")));
                const fetchedProjects = [];

                for (const docSnap of starredSnap.docs) {
                    const pDoc = await getDoc(doc(db, "projects", docSnap.data().projectId));
                    if (pDoc.exists()) {
                        fetchedProjects.push({ ...pDoc.data(), projectId: pDoc.id });
                    }
                }
                setProjects(fetchedProjects);
            } catch (error) {
                if (import.meta.env.DEV) {
                    console.error("Error fetching starred projects:", error);
                }
            } finally {
                setLoading(false);
            }
        };

        fetchProjects();
    }, [user, roleLoading, navigate]);

    if (roleLoading || loading) return <div className="h-screen bg-gray-900 flex justify-center items-center text-white">Loading...</div>;

    return (
        <div className="min-h-screen text-white p-6 relative">
            <div className="max-w-7xl mx-auto">
                <div className="flex items-center gap-4 mb-8 border-b border-gray-800 pb-6">
                    <Link to="/dashboard" className="text-gray-400 hover:text-white transition-colors">
                        ← Back to Dashboard
                    </Link>
                    <h1 className="text-3xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">Starred Projects ⭐</h1>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {projects.length > 0 ? (
                        projects.map(project => (
                            <Link key={project.projectId} to={`/project/${project.projectId}`} className="bg-white/5 hover:bg-white/10 p-6 rounded-2xl shadow-lg border border-yellow-500/20 hover:border-yellow-500 transition duration-300 block backdrop-blur-md">
                                <div className="flex justify-between items-start">
                                    <h3 className="text-lg font-bold text-yellow-400 mb-2 truncate">{project.title || "Untitled"}</h3>
                                    <span>⭐</span>
                                </div>
                                <p className="text-gray-400 text-sm line-clamp-3">{project.description || "No description available."}</p>
                            </Link>
                        ))
                    ) : (
                        <p className="text-gray-500">No starred projects found.</p>
                    )}
                </div>
            </div>
        </div>
    );
}
