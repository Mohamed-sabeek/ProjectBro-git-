import { useEffect } from "react";
import ReactDOM from "react-dom";
import { LogOut } from "lucide-react";

export default function LogoutModal({ isOpen, onClose, onConfirm }) {
    // Handle ESC key and Body Scroll
    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === "Escape") onClose();
        };

        if (isOpen) {
            window.addEventListener("keydown", handleEsc);
            document.body.style.overflow = "hidden";
        }

        return () => {
            window.removeEventListener("keydown", handleEsc);
            document.body.style.overflow = "unset";
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return ReactDOM.createPortal(
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200 text-white"
            onClick={onClose}
            aria-modal="true"
            role="dialog"
        >
            <div
                className="relative w-full max-w-md bg-[#111827] border border-white/10 rounded-2xl p-7 shadow-2xl animate-in zoom-in-95 duration-200 flex flex-col items-center"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Icon */}
                <div className="bg-red-500/10 w-14 h-14 rounded-2xl flex items-center justify-center mb-5 border border-red-500/20">
                    <LogOut className="w-7 h-7 text-red-500" />
                </div>

                {/* Content */}
                <h3 className="text-xl font-semibold text-white mb-2 text-center uppercase tracking-wide">Confirm Logout</h3>
                <p className="text-gray-400 text-sm mb-8 text-center leading-relaxed">
                    Are you sure you want to log out? Any unsaved changes may be lost.
                </p>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row w-full gap-3 mt-2">
                    <button
                        onClick={onClose}
                        className="flex-1 order-2 sm:order-1 px-6 py-3.5 rounded-xl bg-transparent border border-white/20 hover:bg-white/10 text-gray-300 font-semibold transition-all duration-200 active:scale-[0.98]"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className="flex-1 order-1 sm:order-2 px-6 py-3.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold transition-all duration-200 shadow-lg shadow-red-500/10 active:scale-[0.98]"
                    >
                        Logout
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
