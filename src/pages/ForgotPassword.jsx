import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase";
import { errorLog } from "../utils/logger";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (loading) return;

    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return toast.error("Please enter a valid email address.");
    }

    setLoading(true);
    const genericSuccessMsg = "If an account exists for this email, a reset link has been sent.";

    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
      toast.success(genericSuccessMsg);

      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (error) {
      if (import.meta.env.DEV) {
        errorLog("Password Reset Error:", error.code);
      }

      if (error.code === "auth/user-not-found") {
        // User enumeration fix: act as if it succeeded
        toast.success(genericSuccessMsg);
        setTimeout(() => {
          navigate("/login");
        }, 2000);
      } else {
        switch (error.code) {
          case "auth/invalid-email":
            toast.error("The email address is invalid.");
            break;
          case "auth/too-many-requests":
            toast.error("Too many requests. Please try again later.");
            break;
          case "auth/network-request-failed":
            toast.error("Network error. Please check your connection.");
            break;
          default:
            toast.error("An unexpected error occurred. Please try again.");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 py-10">
      <div className="register-card w-full max-w-md backdrop-blur-xl rounded-2xl p-8 sm:p-10">
        {/* ── Heading ── */}
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
          Reset Password
        </h2>
        <p className="text-center text-gray-500 text-sm mb-8">
          Enter your email to receive a reset link
        </p>

        <form onSubmit={handleResetPassword} className="space-y-5">
          {/* Email */}
          <div>
            <label
              htmlFor="reset-email"
              className="block text-gray-400 text-xs font-semibold tracking-wide uppercase mb-2"
            >
              Email Address
            </label>
            <input
              id="reset-email"
              type="email"
              placeholder="Enter your email address"
              className="register-input w-full"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              aria-required="true"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`register-btn w-full text-base tracking-wide mt-2 ${loading ? "opacity-50 cursor-not-allowed" : ""
              }`}
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        {/* Back to Login */}
        <p className="mt-8 text-center text-gray-500 text-sm">
          Remember your password?{" "}
          <Link
            to="/login"
            className="text-purple-400 hover:text-purple-300 font-semibold hover:underline transition-colors"
          >
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}
