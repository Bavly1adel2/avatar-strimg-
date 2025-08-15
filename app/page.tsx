"use client";

import InteractiveAvatar from "@/components/InteractiveAvatar";

export default function App() {
  return (
    <div className="w-full flex items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-800 to-zinc-900 p-4">
      {/* Container without height constraints */}
      <div className="w-full max-w-4xl bg-zinc-900 rounded-xl shadow-2xl">
        {/* Header Section */}
        <div className="flex-shrink-0 p-4 text-center border-b border-zinc-700 compact-layout">
          <h1 className="text-xl md:text-2xl font-bold gradient-text mb-2">
            Interactive Avatar Demo
          </h1>
          <p className="text-xs md:text-sm text-zinc-400">
            Experience the future of AI interaction with HeyGen's Interactive Avatars
          </p>
        </div>
        
        {/* Main Content - Avatar Area */}
        <div>
          <InteractiveAvatar />
        </div>
      </div>
    </div>
  );
}
