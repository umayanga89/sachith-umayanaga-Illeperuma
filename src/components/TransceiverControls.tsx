import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Lock,
  Mic,
  MicOff,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type {
  MicPermissionState,
  SoundProfile,
  VoiceMode,
} from '../hooks/useFmRadio';
import { readAvatarFileAsDataUrl } from '../utils/avatarImage';
import { getInitials } from '../utils/roomState';

interface TransceiverControlsProps {
  callsign: string;
  department: string;
  avatarDataUrl: string;
  isProfileComplete: boolean;
  profileRequiredNotice: boolean;
  onUpdateIdentity: (name: string, department: string) => boolean;
  onUpdateAvatar: (avatarDataUrl: string) => void;
  onOpenAvatarCamera: () => void;
  voiceMode: VoiceMode;
  onVoiceModeChange: (mode: VoiceMode) => void;
  isTransmitting: boolean;
  onSetTransmitting: (active: boolean) => Promise<void>;
  soundProfile: SoundProfile;
  onSoundProfileChange: (profile: SoundProfile) => void;
  volume: number;
  onVolumeChange: (val: number) => void;
  isSpeakerMuted: boolean;
  onToggleSpeakerMute: () => void;
  micPermission: MicPermissionState;
  onEnableMic: () => Promise<boolean>;
  isAudioUnlocked: boolean;
  onUnlockAudio: () => void;
  onOpenCamera: () => void;
  inputLevel: number;
  outputLevel: number;
  activeSpeakerCount: number;
  t: Translations;
}

export const TransceiverControls: React.FC<TransceiverControlsProps> = ({
  callsign,
  department,
  avatarDataUrl,
  isProfileComplete,
  profileRequiredNotice,
  onUpdateIdentity,
  onUpdateAvatar,
  onOpenAvatarCamera,
  voiceMode,
  onVoiceModeChange,
  isTransmitting,
  onSetTransmitting,
  soundProfile,
  onSoundProfileChange,
  volume,
  onVolumeChange,
  isSpeakerMuted,
  onToggleSpeakerMute,
  micPermission,
  onEnableMic,
  isAudioUnlocked,
  onUnlockAudio,
  onOpenCamera,
  inputLevel,
  outputLevel,
  activeSpeakerCount,
  t,
}) => {
  const [nameDraft, setNameDraft] = useState(callsign);
  const [deptDraft, setDeptDraft] = useState(department);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const deptInputRef = useRef<HTMLInputElement | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNameDraft(callsign);
  }, [callsign]);

  useEffect(() => {
    setDeptDraft(department);
  }, [department]);

  useEffect(() => {
    if (profileRequiredNotice && !isProfileComplete) {
      if (!nameDraft.trim()) {
        nameInputRef.current?.focus();
      } else if (!deptDraft.trim()) {
        deptInputRef.current?.focus();
      }
    }
  }, [profileRequiredNotice, isProfileComplete, nameDraft, deptDraft]);

  // Spacebar Push-to-Talk shortcut when unlocked and focus is not inside an input/textarea
  useEffect(() => {
    if (voiceMode !== 'ptt') return;

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && !isEditableTarget(e.target)) {
        e.preventDefault();
        if (isProfileComplete) {
          void onSetTransmitting(true);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isEditableTarget(e.target)) {
        e.preventDefault();
        if (isProfileComplete) {
          void onSetTransmitting(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [voiceMode, isProfileComplete, onSetTransmitting]);

  const handleIdentitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onUpdateIdentity(nameDraft, deptDraft);
    if (!ok) {
      if (!nameDraft.trim()) {
        nameInputRef.current?.focus();
      } else {
        deptInputRef.current?.focus();
      }
    }
  };

  const handleLockedAttempt = () => {
    if (!nameDraft.trim()) {
      nameInputRef.current?.focus();
    } else if (!deptDraft.trim()) {
      deptInputRef.current?.focus();
    } else {
      onUpdateIdentity(nameDraft, deptDraft);
    }
  };

  const handleAvatarFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await readAvatarFileAsDataUrl(file);
      onUpdateAvatar(compressed);
    } catch {
      // Ignore unreadable image file
    }
  };

  const activeMeterLevel = isTransmitting ? inputLevel : outputLevel;
  const activeBars = Math.round(activeMeterLevel * 16);
  const previewInitials = getInitials(nameDraft || callsign || '?');

  return (
    <section
      aria-label={t.voiceModeLabel}
      className="bg-white rounded-2xl p-6 border border-[#E2E4E8] flex flex-col gap-6"
    >
      {/* Mandatory Member Check-In (Name + Department + Profile Picture) */}
      <div
        className={`rounded-2xl p-4 sm:p-5 border transition-colors ${
          isProfileComplete
            ? 'bg-[#F8F8F6] border-[#E2E4E8]'
            : 'bg-[#FFF7ED] border-[#FDBA74]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display font-semibold text-sm text-[#141619]">
              {t.checkInBannerTitle}
            </h2>
            {!isProfileComplete && (
              <p className="text-xs text-[#9A3412] mt-0.5">
                {t.checkInBannerDesc}
              </p>
            )}
          </div>
          {isProfileComplete && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{t.identitySaved}</span>
            </span>
          )}
        </div>

        {/* Member Profile Picture Selector */}
        <div className="mb-4 p-3 rounded-xl bg-white border border-[#E2E4E8] flex flex-wrap items-center gap-3.5">
          <div
            data-testid="self-avatar-preview"
            className="w-14 h-14 rounded-full shrink-0 overflow-hidden bg-[#141619] text-white border border-[#D1D5DB] flex items-center justify-center font-display font-bold text-base"
          >
            {avatarDataUrl ? (
              <img
                src={avatarDataUrl}
                alt={nameDraft || callsign || t.profilePhotoLabel}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{previewInitials}</span>
            )}
          </div>

          <div className="flex-1 min-w-[190px] flex flex-col gap-1.5">
            <span className="text-xs font-medium text-[#4B5563]">
              {t.profilePhotoLabel}
            </span>
            <input
              ref={avatarFileInputRef}
              data-testid="avatar-file-input"
              type="file"
              accept="image/*"
              onChange={(e) => void handleAvatarFileSelect(e)}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenAvatarCamera}
                data-testid="avatar-camera-button"
                className="min-h-[36px] px-3 rounded-lg bg-[#141619] hover:bg-[#272B33] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.takeAvatarPhoto}</span>
              </button>
              <button
                type="button"
                onClick={() => avatarFileInputRef.current?.click()}
                data-testid="avatar-upload-button"
                className="min-h-[36px] px-3 rounded-lg bg-[#F3F3EF] hover:bg-[#E5E7EB] text-[#141619] border border-[#E2E4E8] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#E5481B]" aria-hidden="true" />
                <span>{t.chooseAvatarPhoto}</span>
              </button>
              {avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => onUpdateAvatar('')}
                  data-testid="avatar-remove-button"
                  className="min-h-[36px] px-2.5 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.removeAvatarPhoto}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleIdentitySubmit}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end"
        >
          <div>
            <label
              htmlFor="member-name-input"
              className="block text-xs font-medium text-[#4B5563] mb-1"
            >
              {t.yourCallsign} *
            </label>
            <input
              ref={nameInputRef}
              id="member-name-input"
              data-testid="member-name-input"
              type="text"
              maxLength={24}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder={t.namePlaceholder}
              className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#E2E4E8] text-sm font-medium text-[#141619] focus:outline-none focus:border-[#E5481B]"
            />
          </div>

          <div>
            <label
              htmlFor="member-department-input"
              className="block text-xs font-medium text-[#4B5563] mb-1"
            >
              {t.departmentLabel} *
            </label>
            <input
              ref={deptInputRef}
              id="member-department-input"
              data-testid="member-department-input"
              type="text"
              maxLength={36}
              value={deptDraft}
              onChange={(e) => setDeptDraft(e.target.value)}
              placeholder={t.departmentPlaceholder}
              className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#E2E4E8] text-sm font-medium text-[#141619] focus:outline-none focus:border-[#E5481B]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              data-testid="save-identity-button"
              className={`w-full min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                isProfileComplete
                  ? 'bg-[#141619] hover:bg-[#272B33] text-white'
                  : 'bg-[#E5481B] hover:bg-[#CC3B12] text-white'
              }`}
            >
              {isProfileComplete ? t.saveCallsign : t.unlockTalkButton}
            </button>
          </div>
        </form>

        {profileRequiredNotice && !isProfileComplete && (
          <p
            role="alert"
            className="mt-2.5 text-xs font-medium text-[#B91C1C]"
          >
            {t.identityRequiredAlert}
          </p>
        )}
      </div>

      {/* Mode Switch & Camera Quick Button Row */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${
          !isProfileComplete ? 'opacity-60' : ''
        }`}
      >
        <div>
          <span className="block text-xs font-medium text-[#6B7280] mb-1.5">
            {t.voiceModeLabel}
          </span>
          <div
            role="group"
            aria-label={t.voiceModeLabel}
            className="inline-flex items-center p-1 bg-[#F3F3EF] rounded-xl border border-[#E2E4E8]"
          >
            <button
              type="button"
              disabled={!isProfileComplete}
              onClick={() => {
                if (!isProfileComplete) {
                  handleLockedAttempt();
                  return;
                }
                if (isTransmitting) void onSetTransmitting(false);
                onVoiceModeChange('open-mic');
              }}
              className={`min-h-[38px] px-4 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                !isProfileComplete ? 'cursor-not-allowed' : 'cursor-pointer'
              } ${
                voiceMode === 'open-mic'
                  ? 'bg-white text-[#141619] shadow-xs border border-[#E2E4E8]'
                  : 'text-[#6B7280] hover:text-[#141619]'
              }`}
            >
              {t.openMicMode}
            </button>
            <button
              type="button"
              disabled={!isProfileComplete}
              onClick={() => {
                if (!isProfileComplete) {
                  handleLockedAttempt();
                  return;
                }
                if (isTransmitting) void onSetTransmitting(false);
                onVoiceModeChange('ptt');
              }}
              className={`min-h-[38px] px-4 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                !isProfileComplete ? 'cursor-not-allowed' : 'cursor-pointer'
              } ${
                voiceMode === 'ptt'
                  ? 'bg-white text-[#141619] shadow-xs border border-[#E2E4E8]'
                  : 'text-[#6B7280] hover:text-[#141619]'
              }`}
            >
              {t.pttMode}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isProfileComplete) {
              handleLockedAttempt();
              return;
            }
            onOpenCamera();
          }}
          data-testid="transceiver-camera-button"
          className="min-h-[44px] px-4 rounded-xl bg-[#F3F3EF] hover:bg-[#E5E7EB] text-[#141619] border border-[#E2E4E8] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-end"
        >
          <Camera className="w-4 h-4 text-[#E5481B]" aria-hidden="true" />
          <span>{t.cameraButton}</span>
        </button>
      </div>

      {/* One-Tap Speaker Sound Unlock when browser autoplay pauses AudioContext */}
      {isProfileComplete && !isAudioUnlocked && (
        <button
          type="button"
          onClick={onUnlockAudio}
          data-testid="unlock-speaker-audio-button"
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#FDBA74] text-[#9A3412] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-[#E5481B] shrink-0" aria-hidden="true" />
          <span>{t.enableSpeakerAudio}</span>
        </button>
      )}

      {/* Primary Voice Transmission Button (Gated behind Name + Department) */}
      <div className="flex flex-col gap-3">
        {!isProfileComplete ? (
          <button
            type="button"
            onClick={handleLockedAttempt}
            data-testid="locked-talk-button"
            className="w-full min-h-[76px] rounded-2xl px-6 py-4 flex items-center justify-center gap-3 text-base font-semibold bg-[#E5E7EB] text-[#4B5563] border border-[#D1D5DB] cursor-pointer hover:bg-[#D1D5DB]/70 transition-colors"
          >
            <Lock className="w-5 h-5 shrink-0 text-[#6B7280]" aria-hidden="true" />
            <span>{t.lockedMicLabel}</span>
          </button>
        ) : voiceMode === 'ptt' ? (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              void onSetTransmitting(true);
            }}
            onPointerUp={() => void onSetTransmitting(false)}
            onPointerLeave={() => {
              if (isTransmitting) void onSetTransmitting(false);
            }}
            onPointerCancel={() => {
              if (isTransmitting) void onSetTransmitting(false);
            }}
            data-testid="ptt-button"
            className={`w-full min-h-[76px] rounded-2xl px-6 py-4 flex items-center justify-center gap-3 text-base sm:text-lg font-semibold transition-all select-none touch-none cursor-pointer ${
              isTransmitting
                ? 'bg-[#E5481B] text-white shadow-md scale-[0.99]'
                : 'bg-[#141619] hover:bg-[#23262C] text-white'
            }`}
          >
            <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
            <span>{isTransmitting ? t.talkingNow : t.holdToTalk}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void onSetTransmitting(!isTransmitting)}
            data-testid="open-mic-button"
            className={`w-full min-h-[76px] rounded-2xl px-6 py-4 flex items-center justify-center gap-3 text-base sm:text-lg font-semibold transition-all select-none cursor-pointer ${
              isTransmitting
                ? 'bg-[#E5481B] text-white shadow-md'
                : 'bg-[#141619] hover:bg-[#23262C] text-white'
            }`}
          >
            {isTransmitting ? (
              <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
            ) : (
              <MicOff className="w-6 h-6 shrink-0" aria-hidden="true" />
            )}
            <span>{isTransmitting ? t.openMicActive : t.openMicMuted}</span>
          </button>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span>
            {!isProfileComplete
              ? t.identityRequiredAlert
              : voiceMode === 'ptt'
                ? t.spacebarHint
                : t.simultaneousHint}
          </span>
          {isProfileComplete && activeSpeakerCount > 0 ? (
            <span className="font-mono font-semibold text-[#E5481B] tabular-nums">
              {activeSpeakerCount} {t.speakingTogetherCount}
            </span>
          ) : (
            isProfileComplete &&
            micPermission === 'prompt' && (
              <button
                type="button"
                onClick={() => void onEnableMic()}
                className="text-[#E5481B] hover:underline font-medium cursor-pointer"
              >
                {t.enableMic}
              </button>
            )
          )}
        </div>

        {isProfileComplete && micPermission === 'denied' && (
          <p
            role="alert"
            className="text-xs text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5"
          >
            {t.micDenied}
          </p>
        )}
      </div>

      {/* Live Audio VU Meter + Sound Profile & Speaker Volume (Locked until Check-In) */}
      <div
        className={`pt-5 border-t border-[#E2E4E8] grid grid-cols-1 sm:grid-cols-12 gap-4 items-center ${
          !isProfileComplete ? 'opacity-55' : ''
        }`}
      >
        {/* 16-segment VU Level Meter */}
        <div className="sm:col-span-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs text-[#6B7280] font-mono">
            <span>
              {!isProfileComplete
                ? 'RX / TX'
                : isTransmitting
                  ? 'TX MIC'
                  : 'RX AUDIO'}
            </span>
            <span className="tabular-nums">
              {!isProfileComplete
                ? t.lockedAudioMeterLabel
                : `${Math.round(activeMeterLevel * 100)}%`}
            </span>
          </div>
          <div
            className="flex items-center gap-1 h-4"
            aria-label="Audio Signal Meter"
          >
            {Array.from({ length: 16 }).map((_, idx) => {
              const lit = isProfileComplete && idx < activeBars;
              const barColor = !lit
                ? 'bg-[#E5E7EB]'
                : idx >= 13
                  ? 'bg-[#E5481B]'
                  : idx >= 9
                    ? 'bg-[#D97706]'
                    : 'bg-[#15803D]';
              return (
                <span
                  key={idx}
                  className={`flex-1 h-3 rounded-xs transition-colors ${barColor}`}
                />
              );
            })}
          </div>
        </div>

        {/* Sound Profile Toggle */}
        <div className="sm:col-span-4 flex flex-col gap-1.5">
          <span className="text-xs text-[#6B7280] font-medium">
            {t.audioProfile}
          </span>
          <div className="inline-flex items-center p-1 bg-[#F3F3EF] rounded-xl border border-[#E2E4E8]">
            <button
              type="button"
              disabled={!isProfileComplete}
              onClick={() => onSoundProfileChange('fm-warm')}
              className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                !isProfileComplete ? 'cursor-not-allowed' : 'cursor-pointer'
              } ${
                soundProfile === 'fm-warm'
                  ? 'bg-white text-[#141619] border border-[#E2E4E8]'
                  : 'text-[#6B7280] hover:text-[#141619]'
              }`}
            >
              {t.fmWarmFilter}
            </button>
            <button
              type="button"
              disabled={!isProfileComplete}
              onClick={() => onSoundProfileChange('studio-clear')}
              className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                !isProfileComplete ? 'cursor-not-allowed' : 'cursor-pointer'
              } ${
                soundProfile === 'studio-clear'
                  ? 'bg-white text-[#141619] border border-[#E2E4E8]'
                  : 'text-[#6B7280] hover:text-[#141619]'
              }`}
            >
              {t.studioClear}
            </button>
          </div>
        </div>

        {/* Speaker Volume */}
        <div className="sm:col-span-4 flex items-center gap-2.5">
          <button
            type="button"
            disabled={!isProfileComplete}
            onClick={onToggleSpeakerMute}
            aria-label={isSpeakerMuted ? t.unmuteSpeaker : t.muteSpeaker}
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#F3F3EF] text-[#141619] transition-colors shrink-0 ${
              !isProfileComplete
                ? 'cursor-not-allowed'
                : 'hover:bg-[#E5E7EB] cursor-pointer'
            }`}
          >
            {!isProfileComplete || isSpeakerMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <div className="flex-1 flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs text-[#6B7280]">
              <span>{t.speakerVolume}</span>
              <span className="font-mono tabular-nums">
                {!isProfileComplete
                  ? t.lockedAudioMeterLabel
                  : isSpeakerMuted
                    ? '0%'
                    : `${Math.round(volume * 100)}%`}
              </span>
            </div>
            <input
              aria-label={t.speakerVolume}
              data-testid="speaker-volume-slider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              disabled={!isProfileComplete}
              value={!isProfileComplete || isSpeakerMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(Number.parseFloat(e.target.value))}
              className={`w-full accent-[#141619] ${
                !isProfileComplete ? 'cursor-not-allowed' : 'cursor-pointer'
              }`}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
