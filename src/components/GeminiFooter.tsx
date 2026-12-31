import React, { useRef } from 'react';
import { AudioLines, Mic, MicOff, SendHorizontal, Square, X } from 'lucide-react';
import type { AvatarState, CharacterProfile } from '../types/avatar';

interface GeminiFooterProps {
  character: CharacterProfile;
  inputValue: string;
  onInputChange: (val: string) => void;
  onSend: (text?: string) => void;
  avatarState: AvatarState;
  isListening: boolean;
  isLiveVoice: boolean;
  interimTranscript: string;
  hasApiKey: boolean;
  showSuggestions: boolean;
  onToggleMic: () => void;
  onToggleLiveVoice: () => void;
  onStopSpeaking: () => void;
  onOpenSettings: () => void;
}

export const GeminiFooter: React.FC<GeminiFooterProps> = ({
  character,
  inputValue,
  onInputChange,
  onSend,
  avatarState,
  isListening,
  isLiveVoice,
  interimTranscript,
  hasApiKey,
  showSuggestions,
  onToggleMic,
  onToggleLiveVoice,
  onStopSpeaking,
  onOpenSettings,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isBusy = avatarState === 'thinking';
  const isSpeaking = avatarState === 'speaking' || avatarState === 'happy';
  const canSend = inputValue.trim().length > 0 && !isBusy;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSend();
      }
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onInputChange(e.target.value);
    const el = textareaRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }
  };

  return (
    <footer className="footer-dock">
      {showSuggestions && !isLiveVoice && (
        <div className="suggestion-row" aria-label="คำถามแนะนำ">
          {character.suggestions.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="suggestion-chip"
              onClick={() => onSend(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {isLiveVoice ? (
        <div className="live-dock" role="region" aria-label="โหมดสนทนาด้วยเสียงสด">
          <div className="live-dock-left">
            <div className="wave-bars" aria-hidden="true">
              <span className="wave-bar" />
              <span className="wave-bar" />
              <span className="wave-bar" />
              <span className="wave-bar" />
            </div>
            <div className="live-dock-text">
              {interimTranscript
                ? `“${interimTranscript}”`
                : isListening
                ? `กำลังฟังเสียงคุณ... พูดคุยกับ${character.nameTh}ได้เลย`
                : isBusy
                ? `${character.nameTh}กำลังคิดคำตอบ...`
                : `${character.nameTh}กำลังพูด...`}
            </div>
          </div>

          <div className="live-dock-controls">
            <button
              type="button"
              id="btn-live-mic-toggle"
              className={`composer-btn ${isListening ? 'recording' : ''}`}
              onClick={onToggleMic}
              title={isListening ? 'พักไมโครโฟน' : 'เริ่มฟัง'}
              aria-label={isListening ? 'พักไมโครโฟน' : 'เริ่มฟัง'}
            >
              {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>

            <button
              type="button"
              id="btn-live-end"
              className="live-end-btn"
              onClick={onToggleLiveVoice}
            >
              <X size={16} />
              <span>สิ้นสุด</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="composer-bar">
          <textarea
            ref={textareaRef}
            id="korya-chat-input"
            className="composer-input"
            rows={1}
            value={isListening && interimTranscript ? interimTranscript : inputValue}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder={`ถามหรือคุยกับ${character.nameTh} (${character.nameEn})...`}
            aria-label={`พิมพ์ข้อความคุยกับ${character.nameTh}`}
          />

          <div className="composer-actions">
            <button
              type="button"
              id="btn-voice-mic"
              className={`composer-btn ${isListening ? 'recording' : ''}`}
              onClick={onToggleMic}
              title={isListening ? 'หยุดฟัง' : 'พูดด้วยเสียง'}
              aria-label={isListening ? 'หยุดฟัง' : 'พูดด้วยเสียง'}
            >
              {isListening ? <MicOff size={19} /> : <Mic size={19} />}
            </button>

            {isSpeaking ? (
              <button
                type="button"
                id="btn-stop-speech"
                className="composer-btn primary"
                onClick={onStopSpeaking}
                title="หยุดเสียงพูด"
                aria-label="หยุดเสียงพูด"
              >
                <Square size={15} fill="currentColor" />
              </button>
            ) : canSend ? (
              <button
                type="button"
                id="btn-send-message"
                className="composer-btn primary"
                onClick={() => onSend()}
                title="ส่งข้อความ"
                aria-label="ส่งข้อความ"
              >
                <SendHorizontal size={18} />
              </button>
            ) : (
              <button
                type="button"
                id="btn-live-voice"
                className="composer-btn live-trigger"
                onClick={onToggleLiveVoice}
                title="เปิดโหมดคุยเสียงสดแบบ Gemini Live"
              >
                <AudioLines size={17} />
                <span>Live</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="footer-hint">
        <span>
          {hasApiKey
            ? 'เชื่อมต่อ Gemini API พร้อมใช้งาน'
            : 'โหมดทดลองอัจฉริยะ (Demo Mode)'}
        </span>
        <span>·</span>
        <button type="button" className="footer-hint-btn" onClick={onOpenSettings}>
          {hasApiKey ? 'ตั้งค่า Gemini & วิดีโอ' : 'ใส่ Gemini API Key'}
        </button>
      </div>
    </footer>
  );
};
