import React, { useState } from 'react';
import { Film, Play, RotateCcw, Sparkles, Upload, X } from 'lucide-react';
import type {
  AppSettings,
  AvatarState,
  CharacterProfile,
  CustomVideoClip,
} from '../types/avatar';
import { STATE_LABELS } from '../data/characters';

interface StudioModalProps {
  open: boolean;
  initialTab: 'api' | 'video';
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  character: CharacterProfile;
  avatarState: AvatarState;
  onPreviewState: (state: AvatarState) => void;
  customClips: Partial<Record<AvatarState, CustomVideoClip>>;
  onUploadClip: (state: AvatarState, file: File, chromaKey: 'none' | 'green' | 'blue') => void;
  onResetClip: (state: AvatarState) => void;
}

const STATES: AvatarState[] = ['idle', 'listening', 'thinking', 'speaking', 'happy'];

export const StudioModal: React.FC<StudioModalProps> = ({
  open,
  initialTab,
  onClose,
  settings,
  onUpdateSettings,
  character,
  avatarState,
  onPreviewState,
  customClips,
  onUploadClip,
  onResetClip,
}) => {
  const [tab, setTab] = useState<'api' | 'video'>(initialTab);
  const [uploadChroma, setUploadChroma] = useState<'none' | 'green' | 'blue'>('none');

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="ตั้งค่า Gemini API และ Transparent Video Studio"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="drawer-title">
            {tab === 'api' ? 'ตั้งค่า Gemini API & เสียง' : `Avatar Video Studio · ${character.nameTh}`}
          </h2>
          <button
            type="button"
            className="icon-btn"
            style={{ width: 32, height: 32 }}
            onClick={onClose}
            aria-label="ปิดหน้าต่างตั้งค่า"
          >
            <X size={16} />
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            id="tab-api-settings"
            className={`modal-tab ${tab === 'api' ? 'active' : ''}`}
            onClick={() => setTab('api')}
          >
            <Sparkles size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: -2 }} />
            Gemini API & เสียง
          </button>
          <button
            type="button"
            id="tab-video-studio"
            className={`modal-tab ${tab === 'video' ? 'active' : ''}`}
            onClick={() => setTab('video')}
          >
            <Film size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: -2 }} />
            Transparent Video Studio
          </button>
        </div>

        <div className="modal-body">
          {tab === 'api' ? (
            <>
              <div className="field-group">
                <label className="field-label" htmlFor="gemini-api-key-input">
                  <span>Gemini API Key</span>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--accent)', fontSize: '0.76rem', fontWeight: 500 }}
                  >
                    รับคีย์ที่ Google AI Studio ↗
                  </a>
                </label>
                <input
                  id="gemini-api-key-input"
                  type="password"
                  className="text-input"
                  placeholder="AIzaSy... (เว้นว่างไว้เพื่อใช้งานโหมดทดลองอัจฉริยะ)"
                  value={settings.geminiApiKey}
                  onChange={(e) => onUpdateSettings({ geminiApiKey: e.target.value })}
                />
                <div className="field-hint">
                  API Key จะถูกเก็บไว้เฉพาะในเบราว์เซอร์ของคุณ (localStorage) และส่งตรงไปยัง Google Gemini API เท่านั้น
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="gemini-model-select">
                  โมเดล Gemini
                </label>
                <select
                  id="gemini-model-select"
                  className="select-input"
                  value={settings.geminiModel}
                  onChange={(e) => onUpdateSettings({ geminiModel: e.target.value })}
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash (แนะนำ — เร็วและฉลาด)</option>
                  <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite (ตอบไวพิเศษ)</option>
                  <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                </select>
              </div>

              <div className="toggle-row">
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>อ่านออกเสียงตอบกลับอัตโนมัติ</div>
                  <div className="field-hint">ให้ Avatar พูดออกเสียงภาษาไทย/อังกฤษทันทีเมื่อได้รับคำตอบ</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.voiceEnabled}
                  className={`toggle-switch ${settings.voiceEnabled ? 'on' : ''}`}
                  onClick={() => onUpdateSettings({ voiceEnabled: !settings.voiceEnabled })}
                >
                  <span className="toggle-knob" />
                </button>
              </div>

              <div className="toggle-row">
                <div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>แสดงคำบรรยายสด (Live Captions)</div>
                  <div className="field-hint">แสดงข้อความคำพูดลอยด้านล่าง Avatar ระหว่างสนทนา</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showCaptions}
                  className={`toggle-switch ${settings.showCaptions ? 'on' : ''}`}
                  onClick={() => onUpdateSettings({ showCaptions: !settings.showCaptions })}
                >
                  <span className="toggle-knob" />
                </button>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="speech-lang-select">
                  ภาษาสำหรับรับฟังเสียง (Voice Input)
                </label>
                <select
                  id="speech-lang-select"
                  className="select-input"
                  value={settings.speechLang}
                  onChange={(e) =>
                    onUpdateSettings({ speechLang: e.target.value as 'th-TH' | 'en-US' })
                  }
                >
                  <option value="th-TH">ภาษาไทย (th-TH)</option>
                  <option value="en-US">English (en-US)</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="field-hint">
                ตัวละครแต่ละตัวขับเคลื่อนด้วยคลิปวิดีโอ <strong>VP9 WebM พื้นหลังโปร่งแสง (Alpha Channel)</strong> แยกตามสถานะ
                คุณสามารถกดทดสอบแต่ละท่าทาง หรืออัปโหลดคลิป <code>.webm</code> โปร่งแสง / <code>.mp4</code> ฉากเขียว-น้ำเงินของคุณเองมาแทนที่แต่ละสถานะได้ทันที
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="upload-chroma-select">
                  โหมดพื้นหลังสำหรับคลิปที่อัปโหลดใหม่
                </label>
                <select
                  id="upload-chroma-select"
                  className="select-input"
                  value={uploadChroma}
                  onChange={(e) =>
                    setUploadChroma(e.target.value as 'none' | 'green' | 'blue')
                  }
                >
                  <option value="none">วิดีโอโปร่งแสงอยู่แล้ว (Transparent .webm VP9 Alpha)</option>
                  <option value="green">เจาะฉากสีเขียวอัตโนมัติ (Chroma Key Green .mp4)</option>
                  <option value="blue">เจาะฉากสีน้ำเงินอัตโนมัติ (Chroma Key Blue .mp4)</option>
                </select>
              </div>

              <div className="studio-list">
                {STATES.map((st) => {
                  const custom = customClips[st];
                  const isActive = avatarState === st;
                  return (
                    <div key={st} className="studio-clip-row">
                      <div className="studio-clip-info">
                        <div className="studio-clip-title">
                          <span>{STATE_LABELS[st].th}</span>
                          <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '0.76rem' }}>
                            ({st}.webm)
                          </span>
                        </div>
                        <div className="studio-clip-sub">
                          {custom
                            ? `คลิปของคุณ: ${custom.fileName}${
                                custom.chromaKey !== 'none' ? ` · Chroma ${custom.chromaKey}` : ''
                              }`
                            : `Built-in Transparent VP9 Alpha (${character.id}/${st}.webm)`}
                        </div>
                      </div>

                      <div className="studio-clip-actions">
                        <button
                          type="button"
                          className={`small-btn ${isActive ? 'active' : ''}`}
                          onClick={() => onPreviewState(st)}
                        >
                          <Play size={12} />
                          <span>ทดสอบ</span>
                        </button>

                        <label className="small-btn" style={{ cursor: 'pointer' }}>
                          <Upload size={12} />
                          <span>เปลี่ยนคลิป</span>
                          <input
                            type="file"
                            accept="video/webm,video/mp4,video/quicktime"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) onUploadClip(st, file, uploadChroma);
                              e.target.value = '';
                            }}
                          />
                        </label>

                        {custom && (
                          <button
                            type="button"
                            className="small-btn"
                            onClick={() => onResetClip(st)}
                            title="คืนค่าคลิปเริ่มต้น"
                          >
                            <RotateCcw size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
