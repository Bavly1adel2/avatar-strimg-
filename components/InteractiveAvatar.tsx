import React, { useRef, useState, useEffect } from "react";
import { useMemoizedFn, useUnmount } from "ahooks";
import {
  StreamingEvents,
  StartAvatarRequest,
  AvatarQuality,
  VoiceEmotion,
  ElevenLabsModel,
  STTProvider,
  VoiceChatTransport,
} from "@heygen/streaming-avatar";

import { useStreamingAvatarSession } from "./logic/useStreamingAvatarSession";
import { useVoiceChat } from "./logic/useVoiceChat";
import { StreamingAvatarProvider, StreamingAvatarSessionState } from "./logic";

import { AvatarConfig } from "./AvatarConfig";
import { AvatarVideo } from "./AvatarSession/AvatarVideo";
import { AvatarControls } from "./AvatarSession/AvatarControls";
import { MessageHistory } from "./AvatarSession/MessageHistory";
import { Button } from "./Button";
import { LoadingIcon } from "./Icons";

import { AVATARS } from "@/app/lib/constants";

// Note: AudioContext sample rate issues may occur with the HeyGen SDK
// These are now handled gracefully with proper error messages

const DEFAULT_CONFIG: StartAvatarRequest = {
  quality: AvatarQuality.Low,
  avatarName: AVATARS[0].avatar_id,
  language: "en",
  voiceChatTransport: VoiceChatTransport.WEBSOCKET,
};

function InteractiveAvatar() {
  const { initAvatar, startAvatar, stopAvatar, sessionState, stream } =
    useStreamingAvatarSession();
  const { startVoiceChat } = useVoiceChat();

  const [config, setConfig] = useState<StartAvatarRequest>(DEFAULT_CONFIG);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const mediaStream = useRef<HTMLVideoElement>(null);

  // Validate configuration
  const validateConfig = (config: StartAvatarRequest): string[] => {
    const errors: string[] = [];
    
    if (!config.avatarName || config.avatarName.trim() === "") {
      errors.push("Avatar name is required");
    }
    
    if (!config.language || config.language.trim() === "") {
      errors.push("Language is required");
    }
    
    if (!config.quality) {
      errors.push("Avatar quality is required");
    }
    
    if (!config.voiceChatTransport) {
      errors.push("Voice chat transport is required");
    }
    
    // Check if avatar ID format is valid (should not contain spaces or special characters)
    if (config.avatarName && /\s/.test(config.avatarName)) {
      errors.push("Avatar ID should not contain spaces");
    }
    
    return errors;
  };

  async function fetchAccessToken() {
    try {
      const response = await fetch("/api/get-access-token", {
        method: "POST",
      });
      
      console.log("Access token response status:", response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: "Failed to parse error response" }));
        console.error("Access token API error:", errorData);
        throw new Error(`Failed to get access token: ${response.status} - ${errorData.error || errorData.details || "Unknown error"}`);
      }
      
      const token = await response.text();
      console.log("Access Token received:", token.substring(0, 20) + "..."); // Log first 20 chars for security

      if (!token || token.trim() === "") {
        throw new Error("Received empty access token from API");
      }

      return token;
    } catch (error) {
      console.error("Error fetching access token:", error);
      throw error;
    }
  }

  const startSessionV2 = useMemoizedFn(async () => {
    try {
      setError(null); // Clear any previous errors
      setValidationErrors([]); // Clear validation errors
      
      // Validate configuration before making API call
      const errors = validateConfig(config);
      if (errors.length > 0) {
        setValidationErrors(errors);
        throw new Error(`Configuration validation failed: ${errors.join(", ")}`);
      }
      
      // Log the configuration being sent
      console.log("Starting avatar session with config:", JSON.stringify(config, null, 2));
      console.log("Avatar ID:", config.avatarName);
      console.log("Language:", config.language);
      console.log("Quality:", config.quality);
      console.log("Transport:", config.voiceChatTransport);
      
      const newToken = await fetchAccessToken();
      console.log("Access token received successfully");
      
      const avatar = initAvatar(newToken);
      console.log("Avatar initialized successfully");

      avatar.on(StreamingEvents.AVATAR_START_TALKING, (e) => {
        console.log("Avatar started talking", e);
      });
      avatar.on(StreamingEvents.AVATAR_STOP_TALKING, (e) => {
        console.log("Avatar stopped talking", e);
      });
      avatar.on(StreamingEvents.STREAM_DISCONNECTED, () => {
        console.log("Stream disconnected");
      });
      avatar.on(StreamingEvents.STREAM_READY, (event) => {
        console.log(">>>>> Stream ready:", event.detail);
      });
      avatar.on(StreamingEvents.USER_START, (event) => {
        console.log(">>>>> User started talking:", event);
      });
      avatar.on(StreamingEvents.USER_STOP, (event) => {
        console.log(">>>>> User stopped talking:", event);
      });
      avatar.on(StreamingEvents.USER_END_MESSAGE, (event) => {
        console.log(">>>>> User end message:", event);
      });
      avatar.on(StreamingEvents.USER_TALKING_MESSAGE, (event) => {
        console.log(">>>>> User talking message:", event);
      });
      avatar.on(StreamingEvents.AVATAR_TALKING_MESSAGE, (event) => {
        console.log(">>>>> Avatar talking message:", event);
      });
      avatar.on(StreamingEvents.AVATAR_END_MESSAGE, (event) => {
        console.log(">>>>> Avatar end message:", event);
      });

      console.log("Starting avatar with config:", config);
      await startAvatar(config);
      console.log("Avatar started successfully");
      
      // Text chat mode only - no voice chat to avoid AudioContext issues
    } catch (error) {
      console.error("Error starting avatar session:", error);
      
      let errorMessage = "Failed to start session";
      
      if (error instanceof Error) {
        console.error("Error details:", error.message);
        console.error("Error stack:", error.stack);
        
        // Provide more specific error messages based on error type
        if (error.message.includes("400")) {
          errorMessage = "Invalid request parameters. Please check your configuration.";
        } else if (error.message.includes("401")) {
          errorMessage = "Authentication failed. Please check your API key.";
        } else if (error.message.includes("403")) {
          errorMessage = "Access denied. Please check your permissions.";
        } else if (error.message.includes("404")) {
          errorMessage = "Avatar not found. Please check the avatar ID.";
        } else if (error.message.includes("500")) {
          errorMessage = "Server error. Please try again later.";
        } else if (error.message.includes("Configuration validation failed")) {
          errorMessage = error.message;
        } else {
          errorMessage = `Failed to start session: ${error.message}`;
        }
      } else {
        errorMessage = "Failed to start session: Unknown error";
      }
      
      setError(errorMessage);
    }
  });

  useUnmount(() => {
    stopAvatar();
  });

  useEffect(() => {
    if (stream && mediaStream.current) {
      mediaStream.current.srcObject = stream;
      mediaStream.current.onloadedmetadata = () => {
        mediaStream.current!.play();
      };
    }
  }, [mediaStream, stream]);

  return (
    <div className="w-full flex flex-col">
      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="bg-yellow-900/20 border border-yellow-500/50 rounded-lg p-3 mx-4 mt-4 mb-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-yellow-400 font-medium text-sm">Configuration Issues</span>
          </div>
          <div className="mt-2 space-y-1">
            {validationErrors.map((error, index) => (
              <p key={index} className="text-yellow-300 text-sm">• {error}</p>
            ))}
          </div>
          <div className="mt-2 p-2 bg-blue-900/20 border border-blue-500/50 rounded-lg">
            <p className="text-blue-300 text-xs">
              💡 <strong>Tip:</strong> Please fix the configuration issues above before starting the session.
            </p>
          </div>
        </div>
      )}
      
      {/* API Errors */}
      {error && (
        <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-3 mx-4 mt-4 mb-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-red-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span className="text-red-400 font-medium text-sm">Session Error</span>
          </div>
          <p className="text-red-300 text-sm mt-1">{error}</p>
          {error.includes("400") && (
            <div className="mt-2 p-2 bg-blue-900/20 border border-blue-500/50 rounded-lg">
              <p className="text-blue-300 text-xs">
                💡 <strong>Tip:</strong> A 400 error usually means invalid parameters. Check the console for detailed configuration logs.
              </p>
            </div>
          )}
          {error.includes("audio configuration") && (
            <div className="mt-2 p-2 bg-blue-900/20 border border-blue-500/50 rounded-lg">
              <p className="text-blue-300 text-xs">
                💡 <strong>Tip:</strong> Try using "Start Text Chat" instead. The avatar will still respond to your text messages.
              </p>
            </div>
          )}
        </div>
      )}
      
      {/* Debug Configuration Section - Only show when there are errors */}
      {(error || validationErrors.length > 0) && (
        <div className="bg-zinc-800/50 border border-zinc-700/50 rounded-lg p-4 mx-4 mb-4">
          <h4 className="text-sm font-medium text-zinc-300 mb-3">Current Configuration</h4>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-zinc-400">Avatar ID:</span>
              <span className="ml-2 text-zinc-200 font-mono">{config.avatarName || 'Not set'}</span>
            </div>
            <div>
              <span className="text-zinc-400">Language:</span>
              <span className="ml-2 text-zinc-200 font-mono">{config.language || 'Not set'}</span>
            </div>
            <div>
              <span className="text-zinc-400">Quality:</span>
              <span className="ml-2 text-zinc-200 font-mono">{config.quality || 'Not set'}</span>
            </div>
            <div>
              <span className="text-zinc-400">Transport:</span>
              <span className="ml-2 text-zinc-200 font-mono">{config.voiceChatTransport || 'Not set'}</span>
            </div>
          </div>
          <div className="mt-3 p-2 bg-zinc-700/30 rounded border border-zinc-600/30">
            <p className="text-zinc-400 text-xs">
              💡 <strong>Debug:</strong> Check the browser console for detailed API request logs.
            </p>
          </div>
        </div>
      )}
      
      {/* Avatar Video Container - Optimized for 1080x1920 */}
      <div>
        <div className="relative bg-zinc-800 rounded-lg mx-4 my-2 overflow-hidden">
          {sessionState !== StreamingAvatarSessionState.INACTIVE ? (
            <AvatarVideo ref={mediaStream} />
          ) : (
            <div className="w-full flex items-center justify-center">
              <AvatarConfig config={config} onConfigChange={setConfig} />
            </div>
          )}
        </div>
        
        {/* Controls Section */}
        <div className="flex-shrink-0 p-4 border-t border-zinc-700">
          {sessionState === StreamingAvatarSessionState.CONNECTED ? (
            <AvatarControls />
          ) : sessionState === StreamingAvatarSessionState.INACTIVE ? (
            <div className="flex flex-col gap-3">
              <div className="flex justify-center">
                <Button 
                  onClick={() => startSessionV2()}
                  className="btn-primary text-base px-6 py-3"
                >
                  🚀 Start Interactive Session
                </Button>
              </div>
              <p className="text-zinc-400 text-xs text-center">
                Type your messages and the avatar will respond with voice and video
              </p>
            </div>
          ) : (
            <div className="flex justify-center">
              <LoadingIcon />
            </div>
          )}
        </div>
      </div>
      
      {/* Message History - Only show when connected */}
      {sessionState === StreamingAvatarSessionState.CONNECTED && (
        <div className="flex-shrink-0 max-h-48 overflow-y-auto">
          <MessageHistory />
        </div>
      )}
    </div>
  );
}

export default function InteractiveAvatarWrapper() {
  return (
    <StreamingAvatarProvider basePath={process.env.NEXT_PUBLIC_BASE_API_URL}>
      <InteractiveAvatar />
    </StreamingAvatarProvider>
  );
}
