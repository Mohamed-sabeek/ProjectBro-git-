export default function SkeletonStats() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-white/5 backdrop-blur-md p-6 rounded-2xl border border-purple-500/20 animate-pulse">
                    <div className="h-4 w-24 bg-gray-700/50 rounded mb-3"></div>
                    <div className="h-10 w-16 bg-gray-700/50 rounded"></div>
                </div>
            ))}
        </div>
    );
}
