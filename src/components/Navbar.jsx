
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../firebase";
import { signOut } from "firebase/auth";
import { useAuth } from "../context/AuthContext";
import toast from 'react-hot-toast';

export default function Navbar() {
  const { user, role } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const navigate = useNavigate();

  const handleConfirmLogout = async () => {
    await signOut(auth);
    navigate("/");
    toast.success("You have been logged out successfully.");
    setIsLogoutModalOpen(false);
  };

  const initiateLogout = () => {
    setIsLogoutModalOpen(true);
  };

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  return (
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to={user ? "/dashboard" : "/"} className="flex items-center gap-2 text-2xl font-extrabold tracking-tight hover:opacity-90 transition-opacity">
              <img src="/ProjectBroLogo.png" alt="ProjectBro Logo" className="h-9 w-auto object-contain" />
              <span>
                <span className="text-blue-500">Project</span>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-purple-400">Bro</span>
              </span>
            </Link>
          </div>
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              {role !== "admin" && (
                <Link
                  to="/"
                  className="text-gray-300 hover:text-purple-400 px-3 py-2 rounded-md text-sm font-semibold transition duration-300"
                >
                  Home
                </Link>
              )}
              <Link
                to="/about"
                className="text-gray-300 hover:text-purple-400 px-3 py-2 rounded-md text-sm font-semibold transition duration-300"
              >
                About
              </Link>
              <Link
                to="/privacy"
                className="text-gray-300 hover:text-purple-400 px-3 py-2 rounded-md text-sm font-semibold transition duration-300"
              >
                Privacy
              </Link>
              <Link
                to="/faq"
                className="text-gray-300 hover:text-purple-400 px-3 py-2 rounded-md text-sm font-semibold transition duration-300"
              >
                FAQ
              </Link>

              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    className="text-gray-300 hover:text-purple-400 px-3 py-2 rounded-md text-sm font-semibold transition duration-300"
                  >
                    Dashboard
                  </Link>
                  {/* Remove Admin link from navbar as per request */}
                  <button
                    onClick={initiateLogout}
                    className="bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 px-4 py-2 rounded-xl text-sm font-semibold border border-red-500/20 transition duration-300"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="bg-purple-600/10 hover:bg-purple-600/20 text-purple-400 hover:text-purple-300 px-4 py-2 rounded-xl text-sm font-semibold border border-purple-500/20 transition duration-300"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-lg shadow-purple-500/20 transition duration-300 transform hover:-translate-y-0.5"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="-mr-2 flex md:hidden">
            <button
              onClick={toggleMenu}
              type="button"
              className="bg-gray-800 inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-white"
              aria-controls="mobile-menu"
              aria-expanded="false"
            >
              <span className="sr-only">Open main menu</span>
              {!isOpen ? (
                <svg
                  className="block h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              ) : (
                <svg
                  className="block h-6 w-6"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu, show/hide based on menu state. */}
      {isOpen && (
        <div className="md:hidden" id="mobile-menu">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {role !== "admin" && (
              <Link
                to="/"
                className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium"
                onClick={() => setIsOpen(false)}
              >
                Home
              </Link>
            )}
            <Link
              to="/about"
              className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium"
              onClick={() => setIsOpen(false)}
            >
              About
            </Link>
            <Link
              to="/privacy"
              className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium"
              onClick={() => setIsOpen(false)}
            >
              Privacy
            </Link>
            <Link
              to="/faq"
              className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium"
              onClick={() => setIsOpen(false)}
            >
              FAQ
            </Link>
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium"
                  onClick={() => setIsOpen(false)}
                >
                  Dashboard
                </Link>
                {/* Remove Admin link from mobile menu */}
                <button
                  onClick={() => {
                    initiateLogout();
                    setIsOpen(false);
                  }}
                  className="bg-red-500 hover:bg-red-600 text-white block w-full text-left px-3 py-2 rounded-md text-base font-medium"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="bg-blue-500 hover:bg-blue-600 text-white block px-3 py-2 rounded-md text-base font-medium"
                  onClick={() => setIsOpen(false)}
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-purple-600 hover:bg-purple-700 text-white block px-3 py-2 rounded-md text-base font-medium mt-2"
                  onClick={() => setIsOpen(false)}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
      {/* Logout Confirmation Modal */}
      {/* If you implement another modal, ensure IDs or Z-indices don't conflict, though simple alerts are fine too if requested. 
          But here we do a custom modal as requested. */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-labelledby="logout-modal-title">
          <div className="bg-[#1a1033] w-full max-w-sm rounded-2xl shadow-2xl border border-purple-500/20 p-6 transform transition-all scale-100">
            <h3 id="logout-modal-title" className="text-xl font-bold text-white mb-2">Confirm Logout</h3>
            <p className="text-gray-400 mb-6">Are you sure you want to logout?</p>

            <div className="flex space-x-4">
              <button
                onClick={() => setIsLogoutModalOpen(false)}
                className="flex-1 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmLogout}
                className="flex-1 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold shadow-lg shadow-red-500/20 transition-colors"
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
