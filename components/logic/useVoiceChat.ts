import { useCallback, useState, useEffect } from "react";

import { useStreamingAvatarContext } from "./context";

export const useVoiceChat = () => {
  const {
    avatarRef,
    isMuted,
    setIsMuted,
    isVoiceChatActive,
    setIsVoiceChatActive,
    isVoiceChatLoading,
    setIsVoiceChatLoading,
  } = useStreamingAvatarContext();

  const [microphoneAvailable, setMicrophoneAvailable] = useState<boolean | null>(null);
  const [microphonePermission, setMicrophonePermission] = useState<PermissionState | null>(null);

  // Check microphone availability on mount
  useEffect(() => {
    const checkMicrophoneAvailability = async () => {
      try {
        // Check if getUserMedia is supported
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setMicrophoneAvailable(false);
          return;
        }

        // Check for available audio devices
        const devices = await navigator.mediaDevices.enumerateDevices();
        const audioDevices = devices.filter(device => device.kind === 'audioinput');
        
        if (audioDevices.length === 0) {
          setMicrophoneAvailable(false);
          return;
        }

        // Check permission status
        if (navigator.permissions) {
          try {
            const permissionStatus = await navigator.permissions.query({ name: 'microphone' as PermissionName });
            setMicrophonePermission(permissionStatus.state);
            
            // Listen for permission changes
            permissionStatus.onchange = () => {
              setMicrophonePermission(permissionStatus.state);
            };
          } catch (error) {
            console.warn("Could not check microphone permission:", error);
          }
        }

        setMicrophoneAvailable(true);
      } catch (error) {
        console.warn("Error checking microphone availability:", error);
        setMicrophoneAvailable(false);
      }
    };

    checkMicrophoneAvailability();
  }, []);

  const startVoiceChat = useCallback(
    async (isInputAudioMuted?: boolean) => {
      if (!avatarRef.current) return;
      


      // Check microphone availability
      if (microphoneAvailable === false) {
        throw new Error("No microphone detected. Please connect a microphone and try again.");
      }

      // Check microphone permission
      if (microphonePermission === 'denied') {
        throw new Error("Microphone permission denied. Please enable microphone access in your browser settings.");
      }
      
      try {
        setIsVoiceChatLoading(true);
        
        // Test microphone access before starting voice chat
        try {
          const testStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          testStream.getTracks().forEach(track => track.stop()); // Clean up test stream
        } catch (error) {
          if (error instanceof Error) {
            if (error.name === 'NotFoundError') {
              throw new Error("No microphone found. Please connect a microphone and try again.");
            } else if (error.name === 'NotAllowedError') {
              throw new Error("Microphone access denied. Please allow microphone access and try again.");
            } else if (error.name === 'NotReadableError') {
              throw new Error("Microphone is in use by another application. Please close other applications using the microphone.");
            } else {
              throw new Error(`Microphone error: ${error.message}`);
            }
          }
          throw error;
        }
        
        // Add a small delay to ensure audio context is properly initialized
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        await avatarRef.current?.startVoiceChat({
          isInputAudioMuted,
        });
        
        setIsVoiceChatLoading(false);
        setIsVoiceChatActive(true);
        setIsMuted(!!isInputAudioMuted);
      } catch (error) {
        console.error("Error starting voice chat:", error);
        setIsVoiceChatLoading(false);
        
        // Handle AudioContext sample rate error specifically
        if (error instanceof Error && error.message.includes("sample-rate")) {
          console.warn("AudioContext sample rate mismatch detected. This is a known issue with the HeyGen SDK.");
          // Try to recover by restarting the session
          throw new Error("Audio configuration error. Please try starting the session again.");
        }
        
        throw error;
      }
    },
    [avatarRef, setIsMuted, setIsVoiceChatActive, setIsVoiceChatLoading, microphoneAvailable, microphonePermission],
  );

  const stopVoiceChat = useCallback(() => {
    if (!avatarRef.current) return;
    try {
      avatarRef.current?.closeVoiceChat();
      setIsVoiceChatActive(false);
      setIsMuted(true);
    } catch (error) {
      console.error("Error stopping voice chat:", error);
    }
  }, [avatarRef, setIsMuted, setIsVoiceChatActive]);

  const muteInputAudio = useCallback(() => {
    if (!avatarRef.current) return;
    try {
      avatarRef.current?.muteInputAudio();
      setIsMuted(true);
    } catch (error) {
      console.error("Error muting input audio:", error);
    }
  }, [avatarRef, setIsMuted]);

  const unmuteInputAudio = useCallback(() => {
    if (!avatarRef.current) return;
    try {
      avatarRef.current?.unmuteInputAudio();
      setIsMuted(false);
    } catch (error) {
      console.error("Error unmuting input audio:", error);
    }
  }, [avatarRef, setIsMuted]);

  return {
    startVoiceChat,
    stopVoiceChat,
    muteInputAudio,
    unmuteInputAudio,
    isMuted,
    isVoiceChatActive,
    isVoiceChatLoading,
    microphoneAvailable,
    microphonePermission,
  };
};
