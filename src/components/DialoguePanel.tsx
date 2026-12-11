import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Lock, MessageSquareText, Mic, Send, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  getInitials,
  type DialogueEntry,
  type Participant,
} from '../utils/roomState';

interface DialoguePanelProps {
  frequency: string;
  clientId: string | null;
  participants?: Participant[];
  dialogue: DialogueEntry[];
  isProfileComplete: boolean;
  onSendMessage: (text: string) => void;
  onOpenCamera: () => void;
  onRequireProfile: () => void;
  t: Translations;
}

export const DialoguePanel: React.FC<DialoguePanelProps> = ({
  frequency,
  clientId,
  participants = [],
  dialogue,
  isProfileComplete,
  onSendMessage,
  onOpenCamera,
  onRequireProfile,
  t,
}) => {
  const [draft, setDraft] = useState('');
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    sender: string;
    caption?: string;
  } | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);

  const participantAvatars = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of participants) {
      if (p.avatarDataUrl) {
        map.set(p.id, p.avatarDataUrl);
      }
    }
    return map;
  }, [participants]);

  useEffect(() => {
    if (dialogue.length > 0 && feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [dialogue.length, dialogue[dialogue.length - 1]?.text]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isProfileComplete) {
      onRequireProfile();
      return;
    }
    if (!draft.trim()) return;
    onSendMessage(draft);
    setDraft('');
  };

  const handleCameraClick = () => {
    if (!isProfileComplete) {
      onRequireProfile();
      return;
    }
    onOpenCamera();
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  return (
    <section
      id="dialogue-feed"
      aria-label={t.dialogueTitle}
      className="bg-white rounded-2xl border border-[#E2E4E8] overflow-hidden"
    >
      {/* Dialogue Header */}
      <div className="px-6 py-5 border-b border-[#E2E4E8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquareText
              className="w-5 h-5 text-[#E5481B]"
              aria-hidden="true"
            />
            <h2 className="font-display font-semibold text-lg text-[#141619]">
              {t.dialogueTitle}
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#6B7280]">
            {t.dialogueSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-mono text-xs tabular-nums text-[#6B7280]">
            {frequency} MHz ·{' '}
            {isProfileComplete ? dialogue.length : t.lockedAudioMeterLabel}
          </span>
          <button
            type="button"
            onClick={handleCameraClick}
            data-testid="dialogue-camera-button"
            className="min-h-[40px] px-4 rounded-xl bg-[#E5481B] hover:bg-[#CC3B12] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>{t.cameraButton}</span>
          </button>
        </div>
      </div>

      {/* Script / Two-sided Dialogue Timeline */}
      {!isProfileComplete ? (
        <div
          data-testid="dialogue-panel-locked"
          className="p-8 sm:p-10 bg-[#F8F8F6] flex flex-col items-center justify-center text-center gap-3.5"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] flex items-center justify-center text-[#E5481B]">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="font-display font-semibold text-base text-[#141619]">
            {t.lockedListenTitle}
          </h3>
          <p className="text-xs sm:text-sm text-[#6B7280] max-w-md leading-relaxed">
            {t.lockedListenDesc}
          </p>
          <button
            type="button"
            onClick={onRequireProfile}
            className="min-h-[40px] px-5 rounded-xl bg-[#E5481B] hover:bg-[#CC3B12] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {t.goToCheckInButton}
          </button>
        </div>
      ) : (
      <div
        ref={feedRef}
        data-testid="dialogue-list"
        className="p-5 sm:p-6 bg-[#F8F8F6] min-h-[220px] max-h-[460px] overflow-y-auto space-y-4"
      >
        {dialogue.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#6B7280] max-w-md mx-auto">
            {t.dialogueEmpty}
          </div>
        ) : (
          dialogue.map((entry) => {
            const isSelf = entry.senderId === clientId;
            const avatarUrl =
              entry.senderAvatar || participantAvatars.get(entry.senderId);
            return (
              <article
                key={entry.id}
                className={`flex flex-col ${
                  isSelf ? 'items-end' : 'items-start'
                }`}
              >
                {/* Speaker Avatar + Name + Department + Time */}
                <div
                  className={`flex items-center gap-2 text-xs mb-1.5 ${
                    isSelf ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full shrink-0 overflow-hidden bg-[#141619] text-white border border-[#D1D5DB] flex items-center justify-center text-[10px] font-display font-bold">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={entry.senderName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(entry.senderName)}</span>
                    )}
                  </div>
                  <div
                    className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${
                      isSelf ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <span className="font-semibold text-[#141619]">
                      {entry.senderName}
                      {isSelf ? ` (${t.youLabel})` : ''}
                    </span>
                    {entry.senderDepartment && (
                      <span className="font-medium text-[#E5481B]">
                        {entry.senderDepartment}
                      </span>
                    )}
                    <span aria-hidden="true" className="text-[#9CA3AF]">
                      ·
                    </span>
                    <span className="font-mono tabular-nums text-[#6B7280]">
                      {formatTime(entry.timestamp)}
                    </span>
                  </div>
                </div>

                {/* Dialogue Turn Bubble */}
                <div
                  className={`max-w-[90%] sm:max-w-[75%] rounded-2xl px-4 py-3 border ${
                    isSelf
                      ? 'bg-[#141619] text-white border-[#141619]'
                      : 'bg-white text-[#141619] border-[#E2E4E8]'
                  }`}
                >
                  {entry.kind === 'speech' && (
                    <div className="space-y-1">
                      <div
                        className={`flex items-center gap-1.5 text-[11px] font-mono ${
                          isSelf ? 'text-[#FCA5A5]' : 'text-[#E5481B]'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {entry.isFinal === false
                            ? t.dialogueSpeakingNow
                            : t.dialogueVoiceTurnPrefix}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed break-words">
                        “{entry.text}”
                      </p>
                    </div>
                  )}

                  {entry.kind === 'voice-turn' && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mic
                        className={`w-4 h-4 shrink-0 ${
                          isSelf ? 'text-[#FCA5A5]' : 'text-[#E5481B]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {t.dialogueVoiceTurnPrefix} ({entry.durationSec ?? 1}{' '}
                        {t.dialogueSecUnit})
                      </span>
                    </div>
                  )}

                  {entry.kind === 'text' && (
                    <p className="text-sm leading-relaxed break-words">
                      {entry.text}
                    </p>
                  )}

                  {entry.kind === 'photo' && entry.imageDataUrl && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxImage({
                            src: entry.imageDataUrl!,
                            sender: `${entry.senderName}${entry.senderDepartment ? ` · ${entry.senderDepartment}` : ''}`,
                            caption: entry.text,
                          })
                        }
                        className="block rounded-xl overflow-hidden border border-black/10 cursor-pointer"
                      >
                        <img
                          src={entry.imageDataUrl}
                          alt={entry.text || t.dialoguePhotoLabel}
                          className="max-h-60 w-auto object-cover"
                        />
                      </button>
                      {entry.text && (
                        <p className="text-sm leading-snug break-words">
                          {entry.text}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
      )}

      {/* Bottom Composer with Text + Camera Button */}
      <form
        onSubmit={handleSubmit}
        className="px-5 py-4 bg-white border-t border-[#E2E4E8] flex flex-wrap sm:flex-nowrap items-center gap-2.5"
      >
        <button
          type="button"
          onClick={handleCameraClick}
          aria-label={t.cameraButton}
          className="min-h-[44px] px-4 rounded-xl bg-[#F3F3EF] hover:bg-[#E5E7EB] text-[#141619] border border-[#E2E4E8] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="w-4 h-4 text-[#E5481B]" aria-hidden="true" />
          <span>{t.cameraButton}</span>
        </button>

        <label htmlFor="dialogue-chat-input" className="sr-only">
          {t.chatPlaceholder}
        </label>
        <input
          id="dialogue-chat-input"
          type="text"
          maxLength={280}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            isProfileComplete ? t.chatPlaceholder : t.identityRequiredAlert
          }
          className="flex-1 min-w-[180px] min-h-[44px] px-3.5 rounded-xl bg-[#F8F8F6] border border-[#E2E4E8] text-sm text-[#141619] focus:outline-none focus:border-[#E5481B]"
        />

        <button
          type="submit"
          className="min-h-[44px] px-5 rounded-xl bg-[#141619] hover:bg-[#272B33] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>{t.sendButton}</span>
        </button>
      </form>

      {/* Photo Lightbox */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full bg-[#141619] rounded-2xl overflow-hidden border border-[#272B33]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 flex items-center justify-between text-white border-b border-[#272B33]">
              <span className="text-sm font-medium">{lightboxImage.sender}</span>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label={t.closeDialog}
                className="min-w-[36px] min-h-[36px] rounded-xl bg-[#272B33] hover:bg-[#374151] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 flex flex-col items-center gap-3">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.caption || t.dialoguePhotoLabel}
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
              {lightboxImage.caption && (
                <p className="text-sm text-[#E5E7EB] text-center">
                  {lightboxImage.caption}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
