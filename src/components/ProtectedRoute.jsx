import { useAuth } from "../context/AuthContext";
import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ children, adminOnly }) {
    const { user, role, loading } = useAuth();

    if (loading) return null;

    if (!user) return <Navigate to="/login" />;

    if (adminOnly && role !== "admin") {
        return <Navigate to="/" />;
    }

    return children;
}
