import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Film,
  MessageSquareText,
  Moon,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHARACTER_LIST, CHARACTERS } from './data/characters';
import type {
  AppSettings,
  AvatarState,
  CharacterId,
  ChatMessage,
  CustomVideoMap,
} from './types/avatar';
import { askAvatarLLM } from './services/geminiService';
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from './services/voiceService';
import { AvatarStage } from './components/AvatarStage';
import { GeminiFooter } from './components/GeminiFooter';
import { TranscriptDrawer } from './components/TranscriptDrawer';
import { StudioModal } from './components/StudioModal';

const STORAGE_KEY = 'korya_avatar_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  voiceEnabled: true,
  speechLang: 'th-TH',
  speechRate: 1.0,
  showCaptions: true,
};

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [characterId, setCharacterId] = useState<CharacterId>('korya');
  const [avatarState, setAvatarState] = useState<AvatarState>('idle');
  const [speechEnergy, setSpeechEnergy] = useState<number>(0);
  const [inputValue, setInputValue] = useState<string>('');
  const [captionText, setCaptionText] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [isListening, setIsListening] = useState<boolean>(false);
  const [isLiveVoice, setIsLiveVoice] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');

  const [transcriptOpen, setTranscriptOpen] = useState<boolean>(false);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalTab, setModalTab] = useState<'api' | 'video'>('api');
  const [customVideos, setCustomVideos] = useState<CustomVideoMap>({});
  const [toast, setToast] = useState<string>('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const liveVoiceRef = useRef<boolean>(false);
  const toastTimerRef = useRef<number | null>(null);

  const character = CHARACTERS[characterId];

  useEffect(() => {
    liveVoiceRef.current = isLiveVoice;
  }, [isLiveVoice]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  // Preload speech synthesis voices
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3400);
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const stopAllSpeech = useCallback(() => {
    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;
    stopSpeaking();
    setSpeechEnergy(0);
    setAvatarState((prev) => (prev === 'speaking' || prev === 'happy' ? 'idle' : prev));
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
    setAvatarState((prev) => (prev === 'listening' ? 'idle' : prev));
  }, []);

  const startListeningRef = useRef<(() => void) | null>(null);

  const speakResponse = useCallback(
    (text: string, emotion: AvatarState, targetChar = character) => {
      cancelSpeechRef.current?.();
      setCaptionText(text);

      const activeMotion: AvatarState = emotion === 'happy' ? 'happy' : 'speaking';
      setAvatarState(activeMotion);

      if (!settings.voiceEnabled) {
        const readTime = Math.max(2400, Math.min(8000, text.length * 65));
        const timer = window.setTimeout(() => {
          setAvatarState('idle');
          if (liveVoiceRef.current) {
            startListeningRef.current?.();
          }
        }, readTime);
        cancelSpeechRef.current = () => window.clearTimeout(timer);
        return;
      }

      cancelSpeechRef.current = speakText({
        text,
        character: targetChar,
        lang: settings.speechLang,
        rateMultiplier: settings.speechRate,
        onStart: () => {
          setAvatarState(activeMotion);
        },
        onEnergy: (lvl) => setSpeechEnergy(lvl),
        onEnd: () => {
          setSpeechEnergy(0);
          setAvatarState('idle');
          if (liveVoiceRef.current) {
            window.setTimeout(() => {
              if (liveVoiceRef.current) {
                startListeningRef.current?.();
              }
            }, 350);
          }
        },
      });
    },
    [character, settings.speechLang, settings.speechRate, settings.voiceEnabled]
  );

  const handleSend = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? inputValue).trim();
      if (!text) return;

      stopListening();
      stopAllSpeech();
      setInputValue('');

      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        text,
        characterId,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setAvatarState('thinking');
      setCaptionText('');

      try {
        const reply = await askAvatarLLM({
          userText: text,
          character,
          history: [...messages, userMsg],
          apiKey: settings.geminiApiKey,
          model: settings.geminiModel,
        });

        const botMsg: ChatMessage = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: reply.text,
          emotion: reply.emotion,
          characterId,
          timestamp: Date.now(),
        };
        setMessages((prev) => [...prev, botMsg]);
        speakResponse(reply.text, reply.emotion, character);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Gemini API ได้';
        showToast(msg);
        setAvatarState('idle');
        setCaptionText('ขออภัยค่ะ ไม่สามารถเชื่อมต่อ Gemini API ได้ในขณะนี้ ลองตรวจสอบ API Key ในเมนูตั้งค่านะคะ');
      }
    },
    [
      character,
      characterId,
      inputValue,
      messages,
      settings.geminiApiKey,
      settings.geminiModel,
      showToast,
      speakResponse,
      stopAllSpeech,
      stopListening,
    ]
  );

  const handleSendRef = useRef(handleSend);
  useEffect(() => {
    handleSendRef.current = handleSend;
  }, [handleSend]);

  const startListening = useCallback(() => {
    if (!isSpeechRecognitionSupported()) {
      showToast('เบราว์เซอร์นี้ยังไม่รองรับการรับฟังเสียงอัตโนมัติ กรุณาพิมพ์ข้อความหรือลองใช้ Chrome/Edge');
      setIsLiveVoice(false);
      return;
    }

    stopAllSpeech();
    stopListening();

    const rec = createSpeechRecognition(settings.speechLang);
    if (!rec) return;
    recognitionRef.current = rec;

    let finalHeard = '';
    setIsListening(true);
    setInterimTranscript('');
    setAvatarState('listening');

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalHeard += chunk;
        } else {
          interim += chunk;
        }
      }
      setInterimTranscript((finalHeard + interim).trim());
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        showToast('กรุณาอนุญาตการใช้ไมโครโฟนในเบราว์เซอร์ก่อนครับ');
        setIsLiveVoice(false);
      } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        showToast(`ข้อผิดพลาดไมโครโฟน: ${ev.error}`);
      }
      setIsListening(false);
      setAvatarState('idle');
    };

    rec.onend = () => {
      setIsListening(false);
      const spoken = finalHeard.trim();
      setInterimTranscript('');
      recognitionRef.current = null;

      if (spoken) {
        handleSendRef.current(spoken);
      } else if (liveVoiceRef.current) {
        // Stay attentive in Live Voice mode
        setAvatarState('listening');
        window.setTimeout(() => {
          if (liveVoiceRef.current) {
            startListeningRef.current?.();
          }
        }, 400);
      } else {
        setAvatarState('idle');
      }
    };

    try {
      rec.start();
    } catch {
      setIsListening(false);
      setAvatarState('idle');
    }
  }, [settings.speechLang, showToast, stopAllSpeech, stopListening]);

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  const handleToggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleToggleLiveVoice = () => {
    if (isLiveVoice) {
      setIsLiveVoice(false);
      stopListening();
      stopAllSpeech();
      setAvatarState('idle');
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      showToast('โหมดคุยเสียงสดต้องใช้เบราว์เซอร์ที่รองรับ Web Speech API (เช่น Chrome/Edge)');
      return;
    }
    setIsLiveVoice(true);
    startListening();
  };

  const handleSwitchCharacter = (nextId: CharacterId) => {
    if (nextId === characterId) return;
    stopListening();
    stopAllSpeech();
    setIsLiveVoice(false);
    setCharacterId(nextId);
    setAvatarState('idle');
    setCaptionText(CHARACTERS[nextId].greeting);
  };

  const handleUploadClip = (
    state: AvatarState,
    file: File,
    chromaKey: 'none' | 'green' | 'blue'
  ) => {
    const url = URL.createObjectURL(file);
    setCustomVideos((prev) => ({
      ...prev,
      [characterId]: {
        ...(prev[characterId] || {}),
        [state]: { url, fileName: file.name, chromaKey },
      },
    }));
    setAvatarState(state);
    showToast(`อัปเดตวิดีโอท่าทาง "${state}" เรียบร้อย`);
  };

  const handleResetClip = (state: AvatarState) => {
    setCustomVideos((prev) => {
      const charMap = { ...(prev[characterId] || {}) };
      if (charMap[state]?.url) {
        URL.revokeObjectURL(charMap[state]!.url);
      }
      delete charMap[state];
      return { ...prev, [characterId]: charMap };
    });
    showToast(`คืนค่าคลิป "${state}" เริ่มต้นแล้ว`);
  };

  const activeCharMessages = messages.filter((m) => m.characterId === characterId);
  const activeCustomClip = customVideos[characterId]?.[avatarState];

  return (
    <div className="app-shell">
      <div className="app-ambient-backdrop" aria-hidden="true" />

      {toast && (
        <div className="toast-banner" role="alert">
          {toast}
        </div>
      )}

      {/* Minimalist Floating Top Header */}
      <header className="top-bar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
              <path
                d="M16 27C16 18 20.5 11.5 27.5 7.5C26.5 16.5 22.5 22.5 16 27Z"
                fill="var(--accent)"
              />
              <path
                d="M16 27C16 19.5 12 14 4.5 11C6.5 18.5 10.5 23.5 16 27Z"
                fill="var(--accent)"
                fillOpacity="0.58"
              />
            </svg>
          </div>
          <div className="brand-text">
            <h1 className="brand-title">
              <span>Korya</span>
              <span className="brand-thai">กอหญ้า</span>
            </h1>
            <span className="brand-sub">{character.role}</span>
          </div>
        </div>

        {/* Character Switcher */}
        <nav className="character-switcher" aria-label="เลือกคาแรคเตอร์">
          {CHARACTER_LIST.map((char) => (
            <button
              key={char.id}
              type="button"
              id={`btn-char-${char.id}`}
              className={`char-tab ${char.id === characterId ? 'active' : ''}`}
              onClick={() => handleSwitchCharacter(char.id)}
              title={`${char.nameTh} (${char.nameEn}) — ${char.role}`}
            >
              <img src={char.thumb} alt={char.nameTh} className="char-thumb" />
              <span>{char.nameTh}</span>
            </button>
          ))}
        </nav>

        {/* Minimal Action Icons */}
        <div className="top-actions">
          <button
            type="button"
            id="btn-toggle-voice-out"
            className={`icon-btn ${settings.voiceEnabled ? 'active' : ''}`}
            onClick={() => {
              if (settings.voiceEnabled) stopAllSpeech();
              updateSettings({ voiceEnabled: !settings.voiceEnabled });
            }}
            title={settings.voiceEnabled ? 'ปิดเสียงพูด Avatar' : 'เปิดเสียงพูด Avatar'}
            aria-label={settings.voiceEnabled ? 'ปิดเสียงพูด' : 'เปิดเสียงพูด'}
          >
            {settings.voiceEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>

          <button
            type="button"
            id="btn-open-video-studio"
            className="icon-btn"
            onClick={() => {
              setModalTab('video');
              setModalOpen(true);
            }}
            title="Transparent Video Studio & ทดสอบท่าทาง"
            aria-label="เปิด Video Studio"
          >
            <Film size={17} />
          </button>

          <button
            type="button"
            id="btn-open-transcript"
            className="icon-btn"
            onClick={() => setTranscriptOpen(true)}
            title="ประวัติการสนทนา"
            aria-label="เปิดประวัติการสนทนา"
          >
            <MessageSquareText size={17} />
            {activeCharMessages.length > 0 && <span className="icon-btn-badge" />}
          </button>

          <button
            type="button"
            id="btn-open-settings"
            className="icon-btn"
            onClick={() => {
              setModalTab('api');
              setModalOpen(true);
            }}
            title="ตั้งค่า Gemini API และเสียง"
            aria-label="ตั้งค่า Gemini API"
          >
            <SlidersHorizontal size={17} />
            {settings.geminiApiKey.trim() && <span className="icon-btn-badge" />}
          </button>

          <button
            type="button"
            id="btn-toggle-theme"
            className="icon-btn"
            onClick={() =>
              updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            title={settings.theme === 'dark' ? 'เปลี่ยนเป็น Light Mode' : 'เปลี่ยนเป็น Dark Mode'}
            aria-label="สลับโหมดสี Dark และ Light"
          >
            {settings.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {/* Center Stage: Large Transparent Video Avatar */}
      <AvatarStage
        character={character}
        avatarState={avatarState}
        speechEnergy={speechEnergy}
        customClip={activeCustomClip}
        captionText={captionText}
        showCaptions={settings.showCaptions}
        isLiveVoice={isLiveVoice}
      />

      {/* Footer: Gemini-style Input & Voice Dock */}
      <GeminiFooter
        character={character}
        inputValue={inputValue}
        onInputChange={setInputValue}
        onSend={handleSend}
        avatarState={avatarState}
        isListening={isListening}
        isLiveVoice={isLiveVoice}
        interimTranscript={interimTranscript}
        hasApiKey={Boolean(settings.geminiApiKey.trim())}
        showSuggestions={activeCharMessages.length === 0 && avatarState === 'idle'}
        onToggleMic={handleToggleMic}
        onToggleLiveVoice={handleToggleLiveVoice}
        onStopSpeaking={stopAllSpeech}
        onOpenSettings={() => {
          setModalTab('api');
          setModalOpen(true);
        }}
      />

      {/* Slide-over Chat Transcript */}
      <TranscriptDrawer
        open={transcriptOpen}
        onClose={() => setTranscriptOpen(false)}
        messages={messages}
        character={character}
        onReplay={(text) => speakResponse(text, 'speaking', character)}
        onClear={() =>
          setMessages((prev) => prev.filter((m) => m.characterId !== characterId))
        }
      />

      {/* Settings & Transparent Video Studio Modal */}
      <StudioModal
        open={modalOpen}
        initialTab={modalTab}
        onClose={() => setModalOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        character={character}
        avatarState={avatarState}
        onPreviewState={(st) => {
          stopAllSpeech();
          setAvatarState(st);
          setCaptionText(
            st === 'idle'
              ? ''
              : `กำลังแสดงคลิปวิดีโอพื้นหลังโปร่งแสง: ${character.id}/${st}.webm`
          );
        }}
        customClips={customVideos[characterId] || {}}
        onUploadClip={handleUploadClip}
        onResetClip={handleResetClip}
      />
    </div>
  );
}

export default App;
