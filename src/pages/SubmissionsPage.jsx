import { useState, useEffect } from "react";
import { collection, query, where, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { Link, useNavigate } from "react-router-dom";
import { FileText, ChevronRight, AlertCircle, Clock, CheckCircle, XCircle, ArrowLeft, Globe } from "lucide-react";

export default function SubmissionsPage() {
    const { user, loading: authLoading } = useAuth();
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("pending");
    const navigate = useNavigate();

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            navigate("/login");
            return;
        }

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
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, authLoading, navigate]);

    const getStatusColor = (status, isPublished) => {
        if (status === "published" || (status === "approved" && isPublished)) return "bg-purple-500/20 text-purple-400 border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.1)]";
        switch (status) {
            case "approved": return "bg-green-500/10 text-green-400 border-green-500/20";
            case "rejected": return "bg-red-500/10 text-red-400 border-red-500/20";
            default: return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
        }
    };

    const getStatusIcon = (status, isPublished) => {
        if (status === "published" || (status === "approved" && isPublished)) return <Globe className="w-3 h-3" />;
        switch (status) {
            case "approved": return <CheckCircle className="w-3 h-3" />;
            case "rejected": return <XCircle className="w-3 h-3" />;
            default: return <Clock className="w-3 h-3" />;
        }
    };

    const getStatusLabel = (status, isPublished) => {
        if (status === "published" || (status === "approved" && isPublished)) return "Published";
        switch (status) {
            case "approved": return "Approved";
            case "rejected": return "Rejected";
            default: return "Under Review";
        }
    };

    const counts = {
        pending: submissions.filter(s => s.status === "pending").length,
        approved: submissions.filter(s => s.status === "approved" && !s.isPublished).length,
        published: submissions.filter(s => s.status === "published" || (s.status === "approved" && s.isPublished)).length,
        rejected: submissions.filter(s => s.status === "rejected").length
    };

    const filteredSubmissions = activeTab === "published"
        ? submissions.filter(s => s.status === "published" || (s.status === "approved" && s.isPublished))
        : activeTab === "all"
            ? submissions
            : submissions.filter(s => s.status === activeTab);

    if (authLoading || loading) {
        return (
            <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen p-8 bg-[#0a0a0a] text-white">
            <div className="max-w-7xl mx-auto">
                <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <Link to="/dashboard" className="text-gray-400 hover:text-purple-500 transition-colors flex items-center gap-2 mb-6 w-fit group">
                            <ArrowLeft className="w-4 h-4 group-hover:text-purple-500" /> <span className="group-hover:text-purple-500">Back to Dashboard</span>
                        </Link>
                        <h1 className="text-4xl font-bold">All Submissions</h1>
                        <p className="text-gray-400 mt-2">Manage and track all your uploaded projects.</p>
                    </div>
                    <Link to="/upload" className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 w-fit">
                        Upload Project
                    </Link>
                </div>

                <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 mb-8 overflow-x-auto">
                    {[
                        { id: 'all', label: 'All', count: submissions.length },
                        { id: 'pending', label: 'Pending', count: counts.pending },
                        { id: 'approved', label: 'Approved', count: counts.approved },
                        { id: 'published', label: 'Published', count: counts.published },
                        { id: 'rejected', label: 'Rejected', count: counts.rejected }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
                                activeTab === tab.id
                                    ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg"
                                    : "text-gray-500 hover:text-gray-300 hover:bg-white/5"
                            }`}
                        >
                            {tab.label}
                            <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                                activeTab === tab.id ? "bg-white/20" : "bg-black/20"
                            }`}>
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredSubmissions.length === 0 ? (
                        <div className="md:col-span-2 lg:col-span-3 bg-[#131313] border border-white/5 rounded-[2.5rem] p-20 text-center border-dashed">
                            <div className="bg-purple-500/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <AlertCircle className="w-10 h-10 text-gray-600" />
                            </div>
                            <h3 className="text-white font-bold text-2xl mb-2">{activeTab === "pending" && submissions.length > 0 ? "No Pending Submissions" : "No Submissions Found"}</h3>
                            <p className="text-gray-500 max-w-sm mx-auto mb-8 leading-relaxed">{activeTab === "pending" && submissions.length > 0 ? "All your submissions have been reviewed. Submit more projects to share with the community!" : "You haven't submitted any projects yet."}</p>
                            <button onClick={() => navigate("/upload")} className="px-8 py-3 bg-white/5 border border-white/10 rounded-xl text-purple-400 hover:bg-white/10 font-bold flex items-center gap-2 mx-auto transition-all">
                                {submissions.length === 0 ? "Submit Your First Project" : "Submit New Project"} <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    ) : (
                        filteredSubmissions.map((item) => (
                            <div
                                key={item.id}
                                onClick={() => navigate(`/dashboard/submissions/${item.id}`)}
                                className="bg-[#131313] border border-white/5 rounded-2xl p-6 hover:border-purple-500/30 transition-all group relative overflow-hidden flex flex-col h-full shadow-lg cursor-pointer"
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
                                    {item.techStack?.map((tech, i) => (
                                        <span key={i} className="text-[10px] bg-white/5 text-gray-400 px-2.5 py-1 rounded-md border border-white/5">{tech}</span>
                                    ))}
                                </div>

                                <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-4">
                                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border transition-all duration-500 ${getStatusColor(item.status, item.isPublished)}`}>
                                        {getStatusIcon(item.status, item.isPublished)}
                                        <span>{getStatusLabel(item.status, item.isPublished)}</span>
                                    </div>
                                    <p className="text-[9px] text-gray-500 italic text-right max-w-[140px]">
                                        {item.status === 'pending' ? 'Review in 24-48h' : (item.status === 'approved' && item.isPublished) ? 'Published to Gallery' : (item.status === 'approved' && !item.isPublished) ? 'Yet to Publish' : 'See rejection details'}
                                    </p>
                                    {item.status === 'rejected' && item.rejectionReason && (
                                        <p className="text-[9px] text-red-400 max-w-[150px] line-clamp-1" title={item.rejectionReason}>
                                            Reason: {item.rejectionReason}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
