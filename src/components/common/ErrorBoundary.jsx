import React from "react";
import { AlertTriangle, Home, RefreshCcw } from "lucide-react";

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        // --- 🚀 Production Logging ---
        // In a real production app, send this to Sentry, Crashlytics, or a custom API
        console.error("ErrorBoundary caught an error:", error, errorInfo);

        // Log to Cloud Logging if needed
        // this.logToMonitoringService(error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center px-4">
                    <div className="max-w-md w-full text-center space-y-6">
                        <div className="inline-flex p-4 rounded-3xl bg-red-500/10 border border-red-500/20 animate-pulse">
                            <AlertTriangle className="w-12 h-12 text-red-500" />
                        </div>

                        <div className="space-y-2">
                            <h1 className="text-3xl font-bold text-white tracking-tight">Something went wrong</h1>
                            <p className="text-gray-400 text-sm leading-relaxed">
                                An unexpected error occurred. We've been notified and are looking into it.
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                            <button
                                onClick={() => window.location.reload()}
                                className="flex items-center justify-center gap-2 px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white text-sm font-semibold transition-all"
                            >
                                <RefreshCcw className="w-4 h-4" />
                                Try Again
                            </button>
                            <a
                                href="/"
                                className="flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 hover:bg-purple-500 rounded-xl text-white text-sm font-semibold transition-all shadow-lg shadow-purple-600/20"
                            >
                                <Home className="w-4 h-4" />
                                Return Home
                            </a>
                        </div>

                        {process.env.NODE_ENV === "development" && (
                            <div className="mt-8 p-4 bg-red-500/5 rounded-xl border border-red-500/10 text-left">
                                <p className="text-[10px] font-mono text-red-400 break-all">
                                    {this.state.error?.toString()}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
