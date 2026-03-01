
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogOut, Menu, X, AlertCircle } from "lucide-react";
import { auth } from "../firebase";
import { signOut } from "firebase/auth";
import { useAuth } from "../context/AuthContext";
import toast from 'react-hot-toast';
import LogoutModal from "./LogoutModal";

export default function Navbar() {
  const { user, role } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleConfirmLogout = async () => {
    setIsLogoutModalOpen(false);
    await signOut(auth);
    navigate("/");
    toast.success("Logged out successfully.");
  };

  const handleLogoutClick = () => {
    setIsLogoutModalOpen(true);
  };

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const navLinks = [
    { name: "Home", path: "/", show: role !== "admin" },
    { name: "About", path: "/about", show: true },
    { name: "Privacy", path: "/privacy", show: true },
    { name: "FAQ", path: "/faq", show: true },
    { name: "Contact", path: "/contact", show: role !== "admin" },
    { name: "Upload", path: "/upload", show: !!user && role !== "admin" },
    { name: "Dashboard", path: "/dashboard", show: !!user },
    { name: "Messages", path: "/admin/messages", show: !!user && role === "admin" },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-gray-900/60 backdrop-blur-md border-b border-white/5 sticky top-0 z-50 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center">
            <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2 text-2xl font-extrabold tracking-tight hover:opacity-90 transition-opacity">
              <img src="/ProjectBroLogo.png" alt="ProjectBro Logo" className="h-10 w-auto object-contain" />
              <span>
                <span className="text-white">Project</span>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-blue-400">Bro</span>
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-center space-x-1">
              {navLinks.filter(link => link.show).map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative px-4 py-2 text-sm font-medium transition-all duration-300 group ${isActive(link.path) ? "text-white" : "text-gray-400 hover:text-white"
                    }`}
                >
                  {link.name}
                  <span className={`absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-purple-500 to-blue-500 transform transition-transform duration-300 origin-left ${isActive(link.path) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`} />
                </Link>
              ))}

              <div className="flex items-center space-x-4 ml-6">
                {user ? (
                  <button
                    onClick={handleLogoutClick}
                    className="px-5 py-2.5 rounded-full text-sm font-semibold border border-red-500/20 bg-red-500/5 text-red-400 hover:bg-red-500/10 hover:border-red-500/40 transition-all duration-300"
                  >
                    Logout
                  </button>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="px-5 py-2.5 rounded-full text-sm font-semibold border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all duration-300"
                    >
                      Login
                    </Link>
                    <Link
                      to="/register"
                      className="relative px-6 py-2.5 rounded-full text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-blue-600 shadow-[0_0_20px_rgba(147,51,234,0.3)] hover:shadow-[0_0_25px_rgba(147,51,234,0.5)] transition-all duration-300 hover:scale-105 active:scale-95 brightness-100 hover:brightness-110"
                    >
                      Register
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="-mr-2 flex md:hidden">
            <button
              onClick={toggleMenu}
              type="button"
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-white/10 focus:outline-none transition-colors"
            >
              <span className="sr-only">Open main menu</span>
              {!isOpen ? (
                <svg className="block h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              ) : (
                <svg className="block h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div className="md:hidden bg-gray-900/95 backdrop-blur-xl border-b border-white/5 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="px-4 pt-2 pb-6 space-y-2">
            {navLinks.filter(link => link.show).map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsOpen(false)}
                className={`block px-3 py-3 rounded-xl text-base font-medium transition-all ${isActive(link.path)
                  ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                  : "text-gray-300 hover:bg-white/5 hover:text-white"
                  }`}
              >
                {link.name}
              </Link>
            ))}
            {!user && (
              <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-white/5">
                <Link
                  to="/login"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center px-4 py-3 rounded-xl text-base font-semibold border border-white/10 bg-white/5 text-gray-300"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-center px-4 py-3 rounded-xl text-base font-semibold text-white bg-gradient-to-r from-purple-600 to-blue-600 shadow-lg shadow-purple-500/20"
                >
                  Register
                </Link>
              </div>
            )}
            {user && (
              <button
                onClick={() => { handleLogoutClick(); setIsOpen(false); }}
                className="w-full mt-4 px-4 py-3 rounded-xl text-base font-semibold border border-red-500/20 bg-red-500/10 text-red-400"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      <LogoutModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </nav>
  );
}
