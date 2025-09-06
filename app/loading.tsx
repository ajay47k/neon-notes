export default function Loading() {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="flex flex-col items-center space-y-4">
        <div className="relative w-16 h-16">
          {/* Outer ring */}
          <div className="absolute inset-0 border-4 border-transparent border-t-cyan-400 rounded-full animate-spin"></div>
          {/* Middle ring */}
          <div
            className="absolute inset-2 border-4 border-transparent border-t-pink-400 rounded-full animate-spin"
            style={{ animationDirection: "reverse", animationDuration: "1.5s" }}
          ></div>
          {/* Inner ring */}
          <div
            className="absolute inset-4 border-4 border-transparent border-t-purple-400 rounded-full animate-spin"
            style={{ animationDuration: "2s" }}
          ></div>
          {/* Center glow */}
          <div className="absolute inset-6 bg-cyan-400/20 rounded-full animate-pulse"></div>
        </div>

        <div className="text-cyan-400 text-lg font-mono tracking-wider animate-pulse">
          Loading<span className="animate-ping">...</span>
        </div>

        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 via-purple-500/5 to-pink-500/5 animate-pulse pointer-events-none"></div>
      </div>
    </div>
  )
}
