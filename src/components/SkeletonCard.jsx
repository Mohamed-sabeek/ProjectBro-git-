export default function SkeletonCard() {
    return (
        <div className="bg-white/5 backdrop-blur-lg border border-purple-500/10 rounded-2xl p-6 h-full flex flex-col justify-between animate-pulse">
            <div>
                <div className="flex justify-between items-start mb-4">
                    <div className="flex gap-2">
                        <div className="h-5 w-16 bg-purple-600/20 rounded-full"></div>
                        <div className="h-5 w-12 bg-blue-600/20 rounded-full"></div>
                    </div>
                    <div className="h-6 w-6 bg-gray-700/50 rounded-full"></div>
                </div>

                <div className="h-7 w-3/4 bg-gray-700/50 rounded mb-4"></div>

                <div className="space-y-2 mb-6">
                    <div className="h-4 w-full bg-gray-700/30 rounded"></div>
                    <div className="h-4 w-5/6 bg-gray-700/30 rounded"></div>
                    <div className="h-4 w-4/6 bg-gray-700/30 rounded"></div>
                </div>
            </div>

            <div className="mt-4 pt-4 border-t border-purple-500/10 flex justify-between items-center">
                <div className="flex gap-4">
                    <div className="h-4 w-12 bg-gray-700/30 rounded"></div>
                    <div className="h-4 w-12 bg-gray-700/30 rounded"></div>
                </div>
                <div className="h-4 w-20 bg-gray-700/30 rounded"></div>
            </div>
        </div>
    );
}
