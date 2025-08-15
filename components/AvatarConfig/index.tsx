import React, { useMemo, useState } from "react";
import {
  AvatarQuality,
  ElevenLabsModel,
  STTProvider,
  VoiceEmotion,
  StartAvatarRequest,
  VoiceChatTransport,
} from "@heygen/streaming-avatar";

import { Input } from "../Input";
import { Select } from "../Select";

import { Field } from "./Field";

import { AVATARS, STT_LANGUAGE_LIST } from "@/app/lib/constants";

interface AvatarConfigProps {
  onConfigChange: (config: StartAvatarRequest) => void;
  config: StartAvatarRequest;
}

// Avatar card component
const AvatarCard: React.FC<{
  avatar: { avatar_id: string; name: string };
  isSelected: boolean;
  onClick: () => void;
}> = ({ avatar, isSelected, onClick }) => {
  // Generate avatar image based on avatar_id
  const getAvatarImage = (avatarId: string) => {
    const avatarImages: { [key: string]: string } = {
      "Ann_Therapist_public": "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&h=200&fit=crop&crop=face",
      "Shawn_Therapist_public": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face",
      "Bryan_FitnessCoach_public": "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop&crop=face",
      "Dexter_Doctor_Standing2_public": "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=200&h=200&fit=crop&crop=face",
      "Elenora_IT_Sitting_public": "https://images.unsplash.com/photo-1494790108755-2616b612b786?w=200&h=200&fit=crop&crop=face",
    };
    
    return avatarImages[avatarId] || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face";
  };

  return (
    <div
      className={`relative cursor-pointer transition-all duration-300 transform hover:scale-105 ${
        isSelected 
          ? 'ring-2 ring-blue-400 ring-opacity-80 shadow-2xl' 
          : 'hover:shadow-xl hover:ring-1 hover:ring-blue-300/30'
      }`}
      onClick={onClick}
    >
      <div className={`relative overflow-hidden rounded-xl p-4 transition-all duration-300 ${
        isSelected 
          ? 'bg-gradient-to-br from-blue-900/20 via-blue-800/30 to-indigo-900/20 border border-blue-400/50 shadow-lg' 
          : 'bg-gradient-to-br from-zinc-800/80 via-zinc-700/90 to-zinc-800/80 border border-zinc-600/50 hover:border-blue-300/50 hover:bg-gradient-to-br hover:from-zinc-700/90 hover:via-zinc-600/90 hover:to-zinc-700/90'
      }`}>
        {/* Background glow effect for selected */}
        {isSelected && (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-indigo-500/10 rounded-xl" />
        )}
        
        <div className="relative flex flex-col items-center space-y-3">
          {/* Avatar Image Container */}
          <div className="relative group">
            <div className={`w-16 h-16 rounded-full p-1 transition-all duration-300 ${
              isSelected 
                ? 'bg-gradient-to-br from-blue-400 to-indigo-500 shadow-lg' 
                : 'bg-gradient-to-br from-zinc-600 to-zinc-700 group-hover:from-blue-500/30 group-hover:to-indigo-500/30'
            }`}>
              <img
                src={getAvatarImage(avatar.avatar_id)}
                alt={avatar.name}
                className="w-full h-full rounded-full object-cover border-2 border-zinc-800 shadow-inner"
              />
            </div>
            
            {/* Selection indicator */}
            {isSelected && (
              <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center shadow-lg animate-pulse">
                <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            )}
            
            {/* Hover effect overlay */}
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-500/20 to-indigo-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
          
          {/* Text Content */}
          <div className="text-center space-y-1">
            <h3 className={`font-semibold text-sm transition-colors duration-300 ${
              isSelected ? 'text-blue-100' : 'text-zinc-100'
            }`}>
              {avatar.name}
            </h3>
            <p className={`text-xs transition-colors duration-300 ${
              isSelected ? 'text-blue-200/80' : 'text-zinc-400'
            }`}>
              {avatar.avatar_id}
            </p>
          </div>
          
          {/* Bottom accent line */}
          <div className={`w-8 h-0.5 rounded-full transition-all duration-300 ${
            isSelected 
              ? 'bg-gradient-to-r from-blue-400 to-indigo-400' 
              : 'bg-gradient-to-r from-zinc-600 to-zinc-500 group-hover:from-blue-400/50 group-hover:to-indigo-400/50'
          }`} />
        </div>
      </div>
    </div>
  );
};

export const AvatarConfig: React.FC<AvatarConfigProps> = ({
  onConfigChange,
  config,
}) => {
  const onChange = <T extends keyof StartAvatarRequest>(
    key: T,
    value: StartAvatarRequest[T],
  ) => {
    onConfigChange({ ...config, [key]: value });
  };
  const [showMore, setShowMore] = useState<boolean>(false);
  const [showCustomAvatar, setShowCustomAvatar] = useState<boolean>(false);

  const selectedAvatar = useMemo(() => {
    const avatar = AVATARS.find(
      (avatar) => avatar.avatar_id === config.avatarName,
    );

    if (!avatar) {
      return {
        isCustom: true,
        name: "Custom Avatar ID",
        avatarId: null,
      };
    }

    return {
      isCustom: false,
      name: avatar.name,
      avatarId: avatar.avatar_id,
    };
  }, [config.avatarName]);

  return (
    <div className="w-full h-full content-flow p-4 overflow-y-auto">
      {/* Avatar Selection */}
      <div className="flex-shrink-0">
        <h3 className="text-xl font-bold text-zinc-100 mb-6 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
          Choose Avatar
        </h3>
        
        {/* Avatar Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {AVATARS.map((avatar) => (
            <AvatarCard
              key={avatar.avatar_id}
              avatar={avatar}
              isSelected={avatar.avatar_id === config.avatarName}
              onClick={() => onChange("avatarName", avatar.avatar_id)}
            />
          ))}
        </div>

        {/* Custom Avatar Input */}
        <div className="flex items-center gap-3 mb-6 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700/50">
          <input
            type="checkbox"
            id="customAvatar"
            checked={showCustomAvatar}
            onChange={(e) => setShowCustomAvatar(e.target.checked)}
            className="w-4 h-4 rounded border-zinc-600 bg-zinc-700 text-blue-500 focus:ring-blue-500 focus:ring-2 focus:ring-offset-2 focus:ring-offset-zinc-800 transition-all duration-200"
          />
          <label htmlFor="customAvatar" className="text-sm text-zinc-300 font-medium cursor-pointer hover:text-zinc-200 transition-colors duration-200">
            Use Custom Avatar ID
          </label>
        </div>

        {showCustomAvatar && (
          <div className="mb-6 p-4 bg-zinc-800/50 rounded-lg border border-zinc-700/50">
            <Field label="Custom Avatar ID">
              <Input
                placeholder="Enter custom avatar ID"
                value={config.avatarName}
                onChange={(value) => onChange("avatarName", value)}
              />
            </Field>
          </div>
        )}
      </div>

      {/* Configuration Section */}
      <div className="flex-overflow-scroll bg-gradient-to-br from-zinc-800/80 via-zinc-700/90 to-zinc-800/80 rounded-xl p-6 border border-zinc-600/50 overflow-y-auto shadow-lg">
        <h3 className="text-xl font-bold text-zinc-100 mb-6 bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
          Configuration
        </h3>
        
        <div className="space-y-4">
          <Field label="Language">
            <Select
              isSelected={(option) => option.value === config.language}
              options={STT_LANGUAGE_LIST}
              renderOption={(option) => option.label}
              value={
                STT_LANGUAGE_LIST.find((option) => option.value === config.language)
                  ?.label
              }
              onSelect={(option) => onChange("language", option.value)}
            />
          </Field>
          
          <Field label="Avatar Quality">
            <Select
              isSelected={(option) => option === config.quality}
              options={Object.values(AvatarQuality)}
              renderOption={(option) => option}
              value={config.quality}
              onSelect={(option) => onChange("quality", option)}
            />
          </Field>
          
          <Field label="Voice Chat Transport">
            <Select
              isSelected={(option) => option === config.voiceChatTransport}
              options={Object.values(VoiceChatTransport)}
              renderOption={(option) => option}
              value={config.voiceChatTransport}
              onSelect={(option) => onChange("voiceChatTransport", option)}
            />
          </Field>
          
          <Field label="Knowledge Base ID">
            <Input
              placeholder="Enter custom knowledge base ID"
              value={config.knowledgeId}
              onChange={(value) => onChange("knowledgeId", value)}
            />
          </Field>
        </div>

        {/* Advanced Settings */}
        <div className="mt-6 pt-4 border-t border-zinc-600/50">
          <button
            className="text-zinc-300 hover:text-zinc-100 text-sm cursor-pointer bg-gradient-to-r from-zinc-700 to-zinc-600 hover:from-zinc-600 hover:to-zinc-500 border border-zinc-500/50 hover:border-zinc-400/50 px-4 py-2 rounded-lg transition-all duration-200 font-medium shadow-md hover:shadow-lg"
            onClick={() => setShowMore(!showMore)}
          >
            {showMore ? "Hide Advanced" : "Show Advanced"}
          </button>
        </div>

        {showMore && (
          <div className="mt-6 space-y-6">
            <div className="border-t border-zinc-600/50 pt-6">
              <h4 className="text-lg font-semibold text-zinc-100 mb-4 bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                Voice Settings
              </h4>
              <div className="space-y-4">
                <Field label="Custom Voice ID">
                  <Input
                    placeholder="Enter custom voice ID"
                    value={config.voice?.voiceId}
                    onChange={(value) =>
                      onChange("voice", { ...config.voice, voiceId: value })
                    }
                  />
                </Field>
                <Field label="Emotion">
                  <Select
                    isSelected={(option) => option === config.voice?.emotion}
                    options={Object.values(VoiceEmotion)}
                    renderOption={(option) => option}
                    value={config.voice?.emotion}
                    onSelect={(option) =>
                      onChange("voice", { ...config.voice, emotion: option })
                    }
                  />
                </Field>
                <Field label="ElevenLabs Model">
                  <Select
                    isSelected={(option) => option === config.voice?.model}
                    options={Object.values(ElevenLabsModel)}
                    renderOption={(option) => option}
                    value={config.voice?.model}
                    onSelect={(option) =>
                      onChange("voice", { ...config.voice, model: option })
                    }
                  />
                </Field>
              </div>
            </div>

            <div className="border-t border-zinc-600/50 pt-6">
              <h4 className="text-lg font-semibold text-zinc-100 mb-4 bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">
                STT Settings
              </h4>
              <div className="space-y-4">
                <Field label="Provider">
                  <Select
                    isSelected={(option) => option === config.sttSettings?.provider}
                    options={Object.values(STTProvider)}
                    renderOption={(option) => option}
                    value={config.sttSettings?.provider}
                    onSelect={(option) =>
                      onChange("sttSettings", {
                        ...config.sttSettings,
                        provider: option,
                      })
                    }
                  />
                </Field>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
