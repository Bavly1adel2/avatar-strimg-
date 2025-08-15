import { ToggleGroup, ToggleGroupItem } from "@radix-ui/react-toggle-group";
import React, { useState } from "react";

import { useVoiceChat } from "../logic/useVoiceChat";
import { Button } from "../Button";
import { useInterrupt } from "../logic/useInterrupt";

import { AudioInput } from "./AudioInput";
import { TextInput } from "./TextInput";

const MicrophoneHelpMessage: React.FC<{ status: string }> = ({ status }) => {
  const [showHelp, setShowHelp] = useState(false);

  const getHelpContent = () => {
    switch (status) {
      case "No microphone detected":
        return (
          <div className="space-y-2">
            <p className="text-sm">To use voice chat, you need a microphone:</p>
            <ul className="text-sm space-y-1 ml-4">
              <li>• Connect a USB microphone or headset</li>
              <li>• Use your device's built-in microphone</li>
              <li>• Check that your microphone is not disabled in system settings</li>
            </ul>
          </div>
        );
      case "Microphone access denied":
        return (
          <div className="space-y-2">
            <p className="text-sm">To enable microphone access:</p>
            <ul className="text-sm space-y-1 ml-4">
              <li>• Click the microphone icon in your browser's address bar</li>
              <li>• Select "Allow" when prompted</li>
              <li>• Or go to browser settings → Privacy → Site permissions → Microphone</li>
            </ul>
          </div>
        );
      case "Microphone permission needed":
        return (
          <div className="space-y-2">
            <p className="text-sm">Click "Voice Chat" to grant microphone permission when prompted.</p>
          </div>
        );
      default:
        return null;
    }
  };

  const helpContent = getHelpContent();
  if (!helpContent) return null;

  return (
    <div className="bg-blue-900/20 border border-blue-500/50 rounded-lg p-2 w-full">
      <div className="flex items-start gap-2">
        <svg className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-blue-400 text-sm">{status}</span>
            <button
              onClick={() => setShowHelp(!showHelp)}
              className="text-blue-400 hover:text-blue-300 text-xs underline"
            >
              {showHelp ? "Hide help" : "Show help"}
            </button>
          </div>
          {showHelp && (
            <div className="mt-2 text-blue-300">
              {helpContent}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const AvatarControls: React.FC = () => {
  const {
    isVoiceChatLoading,
    isVoiceChatActive,
    startVoiceChat,
    stopVoiceChat,
    microphoneAvailable,
    microphonePermission,
  } = useVoiceChat();
  const { interrupt } = useInterrupt();
  const [error, setError] = useState<string | null>(null);

  const handleVoiceChatToggle = async (value: string) => {
    setError(null); // Clear any previous errors
    
    if (value === "voice" && !isVoiceChatActive && !isVoiceChatLoading) {
      try {
        await startVoiceChat();
      } catch (error) {
        console.error("Failed to start voice chat:", error);
        setError(error instanceof Error ? error.message : "Failed to start voice chat");
      }
    } else if (
      value === "text" &&
      isVoiceChatActive &&
      !isVoiceChatLoading
    ) {
      stopVoiceChat();
    }
  };

  const getVoiceChatStatus = () => {
    if (microphoneAvailable === false) {
      return "No microphone detected";
    }
    if (microphonePermission === 'denied') {
      return "Microphone access denied";
    }
    if (microphonePermission === 'prompt') {
      return "Microphone permission needed";
    }
    return null;
  };

  const voiceChatStatus = getVoiceChatStatus();
  const isVoiceChatDisabled = voiceChatStatus !== null || isVoiceChatLoading;

  return (
    <div className="flex flex-col gap-3 relative w-full items-center">
      {error && (
        <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-3 mb-2 w-full">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-red-400 text-sm">{error}</span>
          </div>
        </div>
      )}
      
      <ToggleGroup
        className={`bg-zinc-700 rounded-lg p-1 ${isVoiceChatLoading ? "opacity-50" : ""}`}
        disabled={isVoiceChatLoading}
        type="single"
        value={isVoiceChatActive || isVoiceChatLoading ? "voice" : "text"}
        onValueChange={handleVoiceChatToggle}
      >
        <ToggleGroupItem
          className={`data-[state=on]:bg-zinc-800 rounded-lg p-2 text-sm w-[90px] text-center ${
            isVoiceChatDisabled ? "opacity-50 cursor-not-allowed" : ""
          }`}
          value="voice"
          disabled={isVoiceChatDisabled}
          title={voiceChatStatus || "Voice Chat"}
        >
          Voice Chat
        </ToggleGroupItem>
        <ToggleGroupItem
          className="data-[state=on]:bg-zinc-800 rounded-lg p-2 text-sm w-[90px] text-center"
          value="text"
        >
          Text Chat
        </ToggleGroupItem>
      </ToggleGroup>
      
      {voiceChatStatus && !isVoiceChatActive && (
        <MicrophoneHelpMessage status={voiceChatStatus} />
      )}
      
      {isVoiceChatActive || isVoiceChatLoading ? <AudioInput /> : <TextInput />}
      <div className="absolute top-[-70px] right-3">
        <Button className="!bg-zinc-700 !text-white" onClick={interrupt}>
          Interrupt
        </Button>
      </div>
    </div>
  );
};
