import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { sendEmailVerification, signOut } from "firebase/auth";
import { auth } from "../../firebase";
import toast from "react-hot-toast";
import { Mail, RefreshCw, LogOut, CheckCircle } from "lucide-react";
import { debugLog, errorLog } from "../../utils/logger";

export default function VerifyEmailScreen() {
    const { user, refreshUser } = useAuth();
    const [loading, setLoading] = useState(false);
    const [checking, setChecking] = useState(false);

    const handleResend = async () => {
        if (!user || loading) return;
        setLoading(true);
        try {
            await sendEmailVerification(auth.currentUser);
            toast.success("Verification email sent! Please check your inbox.");
        } catch (error) {
            errorLog("Send verification error:", error);
            if (error.code === 'auth/too-many-requests') {
                toast.error("Too many requests. Please try again later.");
            } else {
                toast.error("Failed to send verification email.");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleCheckStatus = async () => {
        if (checking) return;
        setChecking(true);
        try {
            await refreshUser();
            if (auth.currentUser?.emailVerified) {
                toast.success("Identity verified! Welcome.");
            } else {
                toast.error("Still unverified. Please check your email and click the link.");
            }
        } catch (error) {
            errorLog("Reload user error:", error);
            toast.error("Failed to check verification status.");
        } finally {
            setChecking(false);
        }
    };

    const handleLogout = async () => {
        try {
            await signOut(auth);
            toast.success("Logged out successfully.");
        } catch (error) {
            toast.error("Logout failed.");
        }
    };

    return (
        <div className="flex items-center justify-center min-h-[60vh] px-4 py-12">
            <div className="register-card w-full max-w-lg backdrop-blur-2xl rounded-3xl p-8 sm:p-12 border border-white/5 relative overflow-hidden group">

                {/* ── Background decoration ── */}
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-purple-600/20 rounded-full blur-3xl group-hover:bg-purple-500/30 transition-all duration-700"></div>
                <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-pink-600/20 rounded-full blur-3xl group-hover:bg-pink-500/30 transition-all duration-700"></div>

                <div className="relative z-10 text-center">
                    {/* ── Icon ── */}
                    <div className="mx-auto w-20 h-20 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl flex items-center justify-center mb-8 border border-white/10 shadow-xl">
                        <Mail className="w-10 h-10 text-purple-400 animate-pulse" />
                    </div>

                    {/* ── Heading ── */}
                    <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
                        Verify Your Email
                    </h2>

                    <p className="text-gray-400 text-lg mb-10 leading-relaxed max-w-sm mx-auto">
                        Your account requires email verification. Please check <span className="text-white font-medium">{user?.email}</span> to continue.
                    </p>

                    <div className="space-y-4">
                        {/* ── Resend Button ── */}
                        <button
                            onClick={handleResend}
                            disabled={loading}
                            className={`register-btn w-full flex items-center justify-center gap-3 py-4 text-lg font-bold group transition-all duration-300 ${loading ? "opacity-50 cursor-wait" : "hover:scale-[1.02] active:scale-95"}`}
                        >
                            <RefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`} />
                            {loading ? "Sending..." : "Resend Verification Email"}
                        </button>

                        {/* ── Check Status Button ── */}
                        <button
                            onClick={handleCheckStatus}
                            disabled={checking}
                            className={`w-full flex items-center justify-center gap-3 py-4 text-lg font-bold rounded-xl border border-white/10 bg-white/5 text-white hover:bg-white/10 transition-all duration-300 ${checking ? "opacity-50 cursor-wait" : "hover:scale-[1.02] active:scale-95"}`}
                        >
                            <CheckCircle className={`w-5 h-5 ${checking ? "animate-pulse text-purple-400" : "text-green-400"}`} />
                            {checking ? "Checking..." : "I Have Verified"}
                        </button>
                    </div>

                    {/* ── Footer / Logout ── */}
                    <div className="mt-10 pt-8 border-t border-white/5 flex flex-col items-center">
                        <p className="text-gray-500 text-sm mb-4">Wrong account or need to switch?</p>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 text-red-400 hover:text-red-300 font-semibold transition-colors hover:gap-3 underline-offset-4 hover:underline"
                        >
                            <LogOut className="w-4 h-4" />
                            Sign Out
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
