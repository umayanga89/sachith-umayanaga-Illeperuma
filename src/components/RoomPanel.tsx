import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Lock, Send, Users } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  getInitials,
  type ChatMessage,
  type Participant,
} from '../utils/roomState';

interface RoomPanelProps {
  frequency: string;
  clientId: string | null;
  participants: Participant[];
  speakingPeers: Record<string, number>;
  messages: ChatMessage[];
  isProfileComplete: boolean;
  onSendMessage: (text: string) => void;
  onOpenCamera: () => void;
  onRequireProfile: () => void;
  t: Translations;
}

export const RoomPanel: React.FC<RoomPanelProps> = ({
  frequency,
  clientId,
  participants,
  speakingPeers,
  messages,
  isProfileComplete,
  onSendMessage,
  onOpenCamera,
  onRequireProfile,
  t,
}) => {
  const [draftMessage, setDraftMessage] = useState('');
  const chatListRef = useRef<HTMLDivElement | null>(null);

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
    if (messages.length > 0 && chatListRef.current) {
      chatListRef.current.scrollTop = chatListRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isProfileComplete) {
      onRequireProfile();
      return;
    }
    if (!draftMessage.trim()) return;
    onSendMessage(draftMessage);
    setDraftMessage('');
  };

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isProfileComplete) {
    return (
      <aside
        data-testid="room-panel-locked"
        className="bg-white rounded-2xl border border-[#E2E4E8] flex flex-col h-full overflow-hidden px-6 pt-10 pb-8 justify-start items-center text-center gap-4 min-h-[260px]"
      >
        <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] border border-[#FDBA74] flex items-center justify-center text-[#E5481B]">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 max-w-sm">
          <h2 className="font-display font-semibold text-base text-[#141619]">
            {t.lockedListenTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
            {t.lockedListenDesc}
          </p>
        </div>
        <button
          type="button"
          onClick={onRequireProfile}
          className="min-h-[42px] px-5 rounded-xl bg-[#E5481B] hover:bg-[#CC3B12] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
        >
          {t.goToCheckInButton}
        </button>
      </aside>
    );
  }

  return (
    <aside className="bg-white rounded-2xl border border-[#E2E4E8] flex flex-col h-full overflow-hidden">
      {/* Participants Section */}
      <div className="p-5 border-b border-[#E2E4E8]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#6B7280]" aria-hidden="true" />
            <h2 className="font-display font-semibold text-base text-[#141619]">
              {t.channelRosterTitle}
            </h2>
          </div>
          <span
            data-testid="participant-count"
            className="text-xs font-mono tabular-nums text-[#6B7280]"
          >
            {participants.length} {t.listenersUnit} · {frequency} MHz
          </span>
        </div>

        <ul className="mt-4 divide-y divide-[#F0F1F3] max-h-60 overflow-y-auto">
          {participants.map((person) => {
            const isSelf = person.id === clientId;
            const isActiveAudio =
              person.isTransmitting || Boolean(speakingPeers[person.id]);

            return (
              <li
                key={person.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-full shrink-0 overflow-hidden bg-[#141619] text-white flex items-center justify-center text-xs font-display font-bold ${
                      isActiveAudio
                        ? 'ring-2 ring-[#E5481B] ring-offset-2'
                        : 'border border-[#D1D5DB]'
                    }`}
                  >
                    {person.avatarDataUrl ? (
                      <img
                        src={person.avatarDataUrl}
                        alt={person.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(person.name)}</span>
                    )}
                  </div>

                  <div className="min-w-0 flex flex-col">
                    <div className="flex items-center gap-1.5">
                      <span className="font-medium text-sm text-[#141619] truncate">
                        {person.name}
                      </span>
                      {isSelf && (
                        <span className="text-xs text-[#6B7280] shrink-0">
                          ({t.youLabel})
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#6B7280] truncate">
                      {person.isProfileComplete && person.department
                        ? person.department
                        : t.awaitingCheckIn}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-xs font-mono shrink-0 ${
                    isActiveAudio
                      ? 'text-[#E5481B] font-semibold'
                      : 'text-[#6B7280]'
                  }`}
                >
                  {isActiveAudio ? t.speakingBadge : t.listeningState}
                </span>
              </li>
            );
          })}
        </ul>

        {participants.length <= 1 && (
          <p className="mt-3 text-xs text-[#6B7280] leading-relaxed">
            {t.emptyRoomHint}
          </p>
        )}
      </div>

      {/* Quick Dispatch & Camera Section */}
      <div className="p-5 flex-1 flex flex-col min-h-[240px]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display font-semibold text-sm text-[#141619]">
            {t.channelChatTitle}
          </h3>
          <button
            type="button"
            onClick={onOpenCamera}
            data-testid="sidebar-camera-button"
            className="min-h-[34px] px-3 rounded-lg bg-[#F3F3EF] hover:bg-[#E5E7EB] text-[#141619] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#E5481B]" aria-hidden="true" />
            <span>{t.cameraButton}</span>
          </button>
        </div>

        <div
          ref={chatListRef}
          className="mt-3 flex-1 overflow-y-auto space-y-3 max-h-64 pr-1"
        >
          {messages.length === 0 ? (
            <p className="text-xs text-[#6B7280] py-6 text-center">
              {t.emptyChatHint}
            </p>
          ) : (
            messages.map((msg) => {
              const msgAvatar =
                msg.senderAvatar || participantAvatars.get(msg.senderId);
              return (
                <div key={msg.id} className="flex items-start gap-2.5 text-sm">
                  <div className="w-7 h-7 rounded-full shrink-0 overflow-hidden bg-[#141619] text-white border border-[#D1D5DB] flex items-center justify-center text-[10px] font-display font-bold mt-0.5">
                    {msgAvatar ? (
                      <img
                        src={msgAvatar}
                        alt={msg.senderName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{getInitials(msg.senderName)}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-[#6B7280]">
                      <span className="font-semibold text-[#141619]">
                        {msg.senderName}
                      </span>
                      {msg.senderDepartment && (
                        <span className="text-[#E5481B] font-medium">
                          {msg.senderDepartment}
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatTime(msg.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[#374151] leading-snug break-words">
                      {msg.text}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
          <label htmlFor="channel-chat-input" className="sr-only">
            {t.chatPlaceholder}
          </label>
          <input
            id="channel-chat-input"
            type="text"
            maxLength={280}
            value={draftMessage}
            onChange={(e) => setDraftMessage(e.target.value)}
            placeholder={t.chatPlaceholder}
            className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-[#F8F8F6] border border-[#E2E4E8] text-sm text-[#141619] focus:outline-none focus:border-[#E5481B]"
          />
          <button
            type="submit"
            aria-label={t.sendButton}
            className="min-h-[44px] px-4 rounded-xl bg-[#141619] hover:bg-[#272B33] text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>{t.sendButton}</span>
          </button>
        </form>
      </div>
    </aside>
  );
};
