import React from 'react';
import { Trash2, Volume2, X } from 'lucide-react';
import type { CharacterProfile, ChatMessage } from '../types/avatar';

interface TranscriptDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  character: CharacterProfile;
  onReplay: (text: string) => void;
  onClear: () => void;
}

export const TranscriptDrawer: React.FC<TranscriptDrawerProps> = ({
  open,
  onClose,
  messages,
  character,
  onReplay,
  onClear,
}) => {
  if (!open) return null;

  const filtered = messages.filter((m) => m.characterId === character.id);

  return (
    <div className="drawer-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="ประวัติการสนทนา">
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2 className="drawer-title">ประวัติสนทนากับ{character.nameTh}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {filtered.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                style={{ width: 32, height: 32 }}
                onClick={onClear}
                title="ล้างประวัติแชท"
                aria-label="ล้างประวัติแชท"
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              type="button"
              className="icon-btn"
              style={{ width: 32, height: 32 }}
              onClick={onClose}
              title="ปิด"
              aria-label="ปิดประวัติสนทนา"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {filtered.length === 0 ? (
            <div className="empty-state">
              ยังไม่มีประวัติการสนทนา ลองพิมพ์หรือกดปุ่มไมค์พูดคุยกับ{character.nameTh}ได้เลยครับ
            </div>
          ) : (
            filtered.map((msg) => (
              <div key={msg.id} className={`msg-bubble ${msg.role}`}>
                <div>{msg.text}</div>
                <div className="msg-meta">
                  <span>
                    {new Date(msg.timestamp).toLocaleTimeString('th-TH', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      className="msg-replay"
                      onClick={() => onReplay(msg.text)}
                    >
                      <Volume2 size={13} />
                      <span>ฟังซ้ำ</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
