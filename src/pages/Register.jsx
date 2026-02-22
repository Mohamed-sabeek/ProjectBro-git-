import { useState, useEffect } from "react";
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification } from "firebase/auth";
import { setDoc, doc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { debugLog, errorLog } from "../utils/logger";
import { useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";

/* ── SVG Eye Icons ── */
const EyeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeSlashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [canAgree, setCanAgree] = useState(false);
  const navigate = useNavigate();

  function calculatePasswordStrength(pwd) {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[a-z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    if (score <= 2) return { label: "Weak", color: "text-red-400" };
    if (score <= 4) return { label: "Medium", color: "text-yellow-400" };
    return { label: "Strong", color: "text-green-400" };
  }

  const passwordStrength = calculatePasswordStrength(password);

  // 1. Load saved data on mount
  useEffect(() => {
    const savedData = sessionStorage.getItem("registerFormData");
    if (savedData) {
      const parsed = JSON.parse(savedData);
      setName(parsed.name || "");
      setEmail(parsed.email || "");
      setAcceptedPolicy(parsed.acceptedPolicy || false);
    }
  }, []);

  // 2. Save data on change
  useEffect(() => {
    const formData = { name, email, acceptedPolicy };
    sessionStorage.setItem("registerFormData", JSON.stringify(formData));
  }, [name, email, acceptedPolicy]);

  useEffect(() => {
    if (showPrivacyModal) setCanAgree(false);
  }, [showPrivacyModal]);

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    if (scrollTop + clientHeight >= scrollHeight - 10) {
      setCanAgree(true);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    // Prevent double submission
    if (loading) return;

    // 🛑 VALIDATION
    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return toast.error("Please enter a valid email address.");
    }

    if (password.length < 6) {
      return toast.error("Password must be at least 6 characters.");
    }

    if (password !== confirmPassword) {
      return toast.error("Passwords do not match!");
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      return toast.error("Password must be at least 8 characters, include an uppercase letter, and a number.");
    }

    if (!acceptedPolicy) {
      return toast.error("You must agree to the Privacy Policy to continue.");
    }

    setLoading(true);
    const toastId = toast.loading("Creating your account...");

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);

      await updateProfile(userCredential.user, { displayName: name });

      // Send verification email
      await sendEmailVerification(userCredential.user);

      // Create user doc
      await setDoc(doc(db, "users", userCredential.user.uid), {
        name,
        email: normalizedEmail,
        role: "user",
        createdAt: new Date(),
        photoURL: userCredential.user.photoURL,
        emailVerified: false
      });

      toast.success("We've sent a verification email to your inbox. Please check Spam/Promotions.", { id: toastId });

      // 3. Clear session storage on success
      sessionStorage.removeItem("registerFormData");

      navigate("/");
    } catch (error) {
      if (import.meta.env.DEV) {
        errorLog("Registration Error:", error.code);
      }
      switch (error.code) {
        case 'auth/email-already-in-use':
          toast.error("This email is already registered. Please login instead.", { id: toastId });
          break;
        case 'auth/invalid-email':
          toast.error("Please enter a valid email address.", { id: toastId });
          break;
        case 'auth/weak-password':
          toast.error("Password is too weak.", { id: toastId });
          break;
        default:
          toast.error("Registration failed. Please try again.", { id: toastId });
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
          Create Account
        </h2>
        <p className="text-center text-gray-500 text-sm mb-8">
          Join ProjectPro and start building today
        </p>

        <form onSubmit={handleRegister} className="space-y-5">

          {/* Full Name */}
          <div>
            <label htmlFor="register-name" className="block text-gray-400 text-xs font-semibold tracking-wide uppercase mb-2">Full Name</label>
            <input
              id="register-name"
              type="text"
              placeholder="Enter your full name"
              className="register-input w-full"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* Email */}
          <div>
            <label htmlFor="register-email" className="block text-gray-400 text-xs font-semibold tracking-wide uppercase mb-2">Email Address</label>
            <input
              id="register-email"
              type="email"
              placeholder="Enter your email address"
              className="register-input w-full"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* Password — with show/hide toggle */}
          <div>
            <label htmlFor="register-password" className="block text-gray-400 text-xs font-semibold tracking-wide uppercase mb-2">Password</label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                placeholder="Choose a strong password"
                className="register-input w-full pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-purple-500 transition-all duration-200 hover:scale-110"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeIcon /> : <EyeSlashIcon />}
              </button>
            </div>
            {password && (
              <p className={`text-sm mt-1 ${passwordStrength.color}`}>
                Strength: {passwordStrength.label}
              </p>
            )}
          </div>

          {/* Confirm Password — NO toggle */}
          <div>
            <label htmlFor="register-confirm-password" className="block text-gray-400 text-xs font-semibold tracking-wide uppercase mb-2">Confirm Password</label>
            <input
              id="register-confirm-password"
              type="password"
              placeholder="Re-enter your password"
              className="register-input w-full"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            {confirmPassword && password !== confirmPassword && (
              <p className="text-sm mt-1 text-red-400">
                Passwords do not match
              </p>
            )}
          </div>

          {/* Privacy Policy Checkbox */}
          <div className="flex items-center pt-1">
            <input
              type="checkbox"
              id="privacy"
              className="w-4 h-4 text-purple-600 bg-white/10 border-gray-500 rounded focus:ring-purple-500 focus:ring-2 cursor-pointer"
              checked={acceptedPolicy}
              onChange={() => setShowPrivacyModal(true)}
            />
            <label htmlFor="privacy" className="ml-2 text-sm text-gray-400 cursor-pointer">
              I agree to the
            </label>
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className="ml-1 text-sm text-purple-400 hover:text-purple-300 underline focus:outline-none transition-colors"
            >
              Privacy Policy & Terms
            </button>
          </div>

          {/* Register Button */}
          <button
            type="submit"
            disabled={loading || !password || password !== confirmPassword}
            className="register-btn w-full text-base tracking-wide mt-2"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        {/* Login Link */}
        <p className="mt-8 text-center text-gray-500 text-sm">
          Already have an account?{" "}
          <Link to="/login" className="text-purple-400 hover:text-purple-300 font-semibold hover:underline transition-colors">
            Login here
          </Link>
        </p>
      </div>

      {/* ── PRIVACY POLICY MODAL ── */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="privacy-modal-title">
          <div className="relative w-full max-w-2xl bg-[#1a1a1a] border border-purple-500/30 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">

            {/* Header */}
            <div className="flex justify-between items-center p-6 border-b border-white/10">
              <h3 id="privacy-modal-title" className="text-2xl font-bold text-white">Privacy Policy & Terms</h3>
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Close privacy policy"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content (Scrollable) */}
            <div
              onScroll={handleScroll}
              className="p-6 overflow-y-auto text-gray-300 text-sm space-y-4 leading-relaxed scrollbar-hide"
            >
              <p><strong>Last Updated:</strong> February 2026</p>
              <p>Welcome to ProjectPro. By creating an account and using our platform, you agree to the following terms and policies.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">1. Introduction</h4>
              <p>ProjectPro is a platform designed to provide practical development projects for learning and educational purposes. By using this platform, you agree to comply with these terms.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">2. Data Collection</h4>
              <p>When you create an account, we collect:</p>
              <ul className="list-disc list-inside ml-4 mt-2">
                <li>Full Name</li>
                <li>Email Address</li>
                <li>Password (encrypted)</li>
              </ul>
              <p className="mt-2">Passwords are securely managed using Google Firebase Authentication and are never stored in plain text.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">3. How We Use Your Information</h4>
              <p>We use your information to:</p>
              <ul className="list-disc list-inside ml-4 mt-2">
                <li>Create and manage your account</li>
                <li>Provide access to platform features</li>
                <li>Improve user experience</li>
                <li>Maintain security and prevent misuse</li>
              </ul>
              <p className="mt-2">We do not sell your personal data.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">4. Third-Party Services</h4>
              <p>ProjectPro uses trusted third-party services such as Google Firebase for authentication and secure data storage. These services operate under their own privacy policies.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">5. Usage Rights</h4>
              <p>Users may download and use projects available on this platform for:</p>
              <ul className="list-disc list-inside ml-4 mt-2">
                <li>Educational purposes</li>
                <li>Personal learning</li>
                <li>Skill development</li>
              </ul>
              <p className="mt-2">Redistribution, resale, or claiming the exact code as your own without meaningful modification is prohibited.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">6. User Responsibilities</h4>
              <p>You are responsible for:</p>
              <ul className="list-disc list-inside ml-4 mt-2">
                <li>Maintaining the confidentiality of your account credentials</li>
                <li>Ensuring your account is not misused</li>
                <li>Using the platform ethically and legally</li>
              </ul>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">7. Account Termination</h4>
              <p>We reserve the right to suspend or terminate accounts that violate these terms or misuse the platform.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">8. Data Security</h4>
              <p>We implement reasonable security measures to protect your data. However, no online system can guarantee 100% security.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">9. Cookies & Local Storage</h4>
              <p>We may use local storage or similar technologies to:</p>
              <ul className="list-disc list-inside ml-4 mt-2">
                <li>Maintain login sessions</li>
                <li>Improve performance</li>
                <li>Temporarily save form data</li>
              </ul>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">10. Limitation of Liability</h4>
              <p>ProjectPro is provided on an "as-is" basis. We are not responsible for any damages resulting from the misuse of platform content or downloaded projects.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">11. Changes to This Policy</h4>
              <p>We may update this policy at any time. Continued use of the platform after updates indicates acceptance of the revised terms.</p>

              <h4 className="text-lg font-semibold text-purple-400 mt-4">12. Contact Information</h4>
              <p>If you have any questions regarding these terms, you may contact us at:</p>
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-white/10 flex justify-end gap-3">
              <button
                onClick={() => setShowPrivacyModal(false)}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors font-medium"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setAcceptedPolicy(true);
                  setShowPrivacyModal(false);
                }}
                disabled={!canAgree}
                className={`px-6 py-2 rounded-lg font-bold shadow-lg transition-all transform ${canAgree ? "bg-purple-600 hover:bg-purple-500 text-white hover:scale-105" : "bg-gray-600 text-gray-400 cursor-not-allowed"}`}
              >
                I Agree
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
