export type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy';

export type CharacterId = 'korya' | 'phupha' | 'puifai';

export type ThemeMode = 'dark' | 'light';

export interface CharacterProfile {
  id: CharacterId;
  nameTh: string;
  nameEn: string;
  role: string;
  tagline: string;
  accentHex: string;
  voicePitch: number;
  voiceRate: number;
  voiceGender: 'female' | 'male' | 'playful';
  greeting: string;
  systemPrompt: string;
  suggestions: string[];
  poster: string;
  thumb: string;
  videos: Record<AvatarState, string>;
  fallbackImages: Record<AvatarState, string>;
}

export interface CustomVideoClip {
  url: string;
  fileName: string;
  chromaKey: 'none' | 'green' | 'blue';
}

export type CustomVideoMap = Partial<Record<CharacterId, Partial<Record<AvatarState, CustomVideoClip>>>>;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  emotion?: AvatarState;
  characterId: CharacterId;
  timestamp: number;
}

export interface AppSettings {
  theme: ThemeMode;
  geminiApiKey: string;
  geminiModel: string;
  voiceEnabled: boolean;
  speechLang: 'th-TH' | 'en-US';
  speechRate: number;
  showCaptions: boolean;
}
