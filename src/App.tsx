import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { CameraCaptureModal } from './components/CameraCaptureModal';
import { ChannelDirectory } from './components/ChannelDirectory';
import { DialoguePanel } from './components/DialoguePanel';
import { FrequencyDial } from './components/FrequencyDial';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RoomPanel } from './components/RoomPanel';
import { ShareModal } from './components/ShareModal';
import { TransceiverControls } from './components/TransceiverControls';
import { useFmRadio } from './hooks/useFmRadio';
import { TRANSLATIONS, type Locale } from './i18n/translations';
import { DEFAULT_FREQUENCY } from './utils/frequency';
import { sanitizeAvatarDataUrl } from './utils/roomState';

function getStoredIdentity(): {
  name: string;
  department: string;
  avatarDataUrl: string;
} {
  if (typeof window === 'undefined') {
    return { name: '', department: '', avatarDataUrl: '' };
  }
  const storedName = window.localStorage.getItem('airband_callsign') ?? '';
  const storedDept = window.localStorage.getItem('airband_department') ?? '';
  const storedAvatar = window.localStorage.getItem('airband_avatar') ?? '';
  return {
    name: storedName.trim(),
    department: storedDept.trim(),
    avatarDataUrl: sanitizeAvatarDataUrl(storedAvatar) ?? '',
  };
}

export default function App() {
  const [locale, setLocale] = useState<Locale>('si');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [cameraMode, setCameraMode] = useState<'dialogue' | 'avatar' | null>(
    null,
  );

  const initialFreq = DEFAULT_FREQUENCY;

  const stored = getStoredIdentity();
  const radio = useFmRadio(
    initialFreq,
    stored.name,
    stored.department,
    stored.avatarDataUrl,
    locale,
  );
  const t = TRANSLATIONS[locale];

  const handleRequireProfile = () => {
    radio.setProfileRequiredNotice(true);
    const el = document.getElementById('member-name-input');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.focus();
  };

  const connectionLabel =
    radio.connectionStatus === 'connected'
      ? t.connectedLabel
      : radio.connectionStatus === 'reconnecting'
        ? t.reconnectingLabel
        : t.connectingLabel;

  const activeSpeakerCount = radio.participants.filter(
    (p) => p.isTransmitting || Boolean(radio.speakingPeers[p.id]),
  ).length;
  const isAnyTransmitting = activeSpeakerCount > 0;

  return (
    <div
      onPointerDown={() => radio.ensureAudioContext()}
      className="min-h-screen bg-[#F3F3EF] text-[#141619] flex flex-col"
    >
      {/* Top Event Title Banner */}
      <div className="bg-[#141619] text-white border-b border-[#272B33] px-4 py-2.5 text-center">
        <p className="max-w-7xl mx-auto font-display font-bold text-sm sm:text-base tracking-wide text-white">
          ALUMEX Get Together Committee Members Live Talk
        </p>
      </div>

      {/* Three-Zone Top Bar Contract */}
      <header className="bg-white border-b border-[#E2E4E8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="/"
            className="font-display font-bold text-xl tracking-tight text-[#141619] whitespace-nowrap shrink-0"
          >
            {t.brandName}
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4B5563]">
            <a
              href="#tuner-console"
              className="hover:text-[#141619] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navTuner}
            </a>
            <a
              href="#dialogue-feed"
              className="hover:text-[#141619] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navDialogue}
            </a>
            <a
              href="#active-bands"
              className="hover:text-[#141619] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navBands}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#141619] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navGuide}
            </a>
          </nav>

          {/* Zone 3: Single Primary Action CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              data-testid="open-share-modal-button"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#141619] hover:bg-[#E5481B] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Share2 className="w-4 h-4" aria-hidden="true" />
              <span>{t.shareFreq}</span>
            </button>
          </div>
        </div>
      </header>

      <OfflineIndicator t={t} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Workspace Hero Banner & Status/Controls Bar */}
        <div className="space-y-4">
          <div className="rounded-2xl overflow-hidden border border-[#272B33] bg-[#141619] shadow-sm">
            <img
              src="/assets/aistudio/banner_ff9cc60b.jpg"
              alt={t.tagline}
              className="w-full h-auto block"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] font-mono">
              <span
                data-testid="connection-status"
                className={
                  radio.connectionStatus === 'connected'
                    ? 'text-[#15803D] font-semibold'
                    : 'text-[#D97706] font-semibold'
                }
              >
                {connectionLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{radio.frequency} MHz</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {radio.isProfileComplete
                  ? `${radio.participants.length} ${t.listenersUnit}`
                  : t.awaitingCheckIn}
              </span>
            </div>

            {/* Install Phone App & Bilingual EN / Sinhala Switch */}
            <div className="flex flex-wrap items-center gap-2.5">
              <PWAInstallButton t={t} />
              <div
                role="group"
                aria-label="Language"
                className="inline-flex items-center p-1 bg-white rounded-xl border border-[#E2E4E8]"
              >
                <button
                  type="button"
                  onClick={() => setLocale('en')}
                  className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    locale === 'en'
                      ? 'bg-[#141619] text-white'
                      : 'text-[#6B7280] hover:text-[#141619]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLocale('si')}
                  className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    locale === 'si'
                      ? 'bg-[#141619] text-white'
                      : 'text-[#6B7280] hover:text-[#141619]'
                  }`}
                >
                  සිංහල
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main 12-Column Transceiver Console */}
        <div
          id="tuner-console"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
        >
          <div className="lg:col-span-7 flex flex-col gap-6">
            <FrequencyDial
              frequency={radio.frequency}
              listenerCount={radio.participants.length}
              isAnyTransmitting={isAnyTransmitting}
              isSelfTransmitting={radio.isTransmitting}
              isProfileComplete={radio.isProfileComplete}
              onAlumexLiveClick={() => {
                if (!radio.isProfileComplete) {
                  handleRequireProfile();
                  return;
                }
                void radio.setTransmitting(!radio.isTransmitting);
              }}
              t={t}
            />
            <TransceiverControls
              callsign={radio.callsign}
              department={radio.department}
              avatarDataUrl={radio.avatarDataUrl}
              isProfileComplete={radio.isProfileComplete}
              profileRequiredNotice={radio.profileRequiredNotice}
              onUpdateIdentity={radio.updateIdentity}
              onUpdateAvatar={radio.updateAvatar}
              onOpenAvatarCamera={() => setCameraMode('avatar')}
              voiceMode={radio.voiceMode}
              onVoiceModeChange={radio.setVoiceMode}
              isTransmitting={radio.isTransmitting}
              onSetTransmitting={radio.setTransmitting}
              soundProfile={radio.soundProfile}
              onSoundProfileChange={radio.setSoundProfile}
              volume={radio.volume}
              onVolumeChange={(val) => {
                if (radio.isSpeakerMuted && val > 0) {
                  radio.setIsSpeakerMuted(false);
                }
                radio.setVolume(val);
              }}
              isSpeakerMuted={radio.isSpeakerMuted}
              onToggleSpeakerMute={() =>
                radio.setIsSpeakerMuted(!radio.isSpeakerMuted)
              }
              micPermission={radio.micPermission}
              onEnableMic={radio.ensureMicCapture}
              isAudioUnlocked={radio.isAudioUnlocked}
              onUnlockAudio={() => void radio.ensureAudioContext()}
              onOpenCamera={() => setCameraMode('dialogue')}
              inputLevel={radio.inputLevel}
              outputLevel={radio.outputLevel}
              activeSpeakerCount={activeSpeakerCount}
              t={t}
            />
          </div>

          <div className="lg:col-span-5">
            <RoomPanel
              frequency={radio.frequency}
              clientId={radio.clientId}
              participants={radio.participants}
              speakingPeers={radio.speakingPeers}
              messages={radio.messages}
              isProfileComplete={radio.isProfileComplete}
              onSendMessage={radio.sendChatMessage}
              onOpenCamera={() => setCameraMode('dialogue')}
              onRequireProfile={handleRequireProfile}
              t={t}
            />
          </div>
        </div>

        {/* Live Conversation Dialogue Below Transceiver */}
        <DialoguePanel
          frequency={radio.frequency}
          clientId={radio.clientId}
          participants={radio.participants}
          dialogue={radio.dialogue}
          isProfileComplete={radio.isProfileComplete}
          onSendMessage={radio.sendChatMessage}
          onOpenCamera={() => setCameraMode('dialogue')}
          onRequireProfile={handleRequireProfile}
          t={t}
        />

        {/* Shared Channel & Live Active Frequencies */}
        <ChannelDirectory
          currentFrequency={radio.frequency}
          activeChannels={radio.activeChannels}
          isProfileComplete={radio.isProfileComplete}
          onTune={radio.tuneFrequency}
          onRequireProfile={handleRequireProfile}
          t={t}
        />

        {/* How It Works Guide */}
        <section
          id="how-it-works"
          aria-label={t.howItWorksTitle}
          className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E2E4E8]"
        >
          <h2 className="font-display font-semibold text-lg text-[#141619]">
            {t.howItWorksTitle}
          </h2>
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h3 className="font-display font-semibold text-sm text-[#141619]">
                {t.guideStep1Title}
              </h3>
              <p className="mt-1.5 text-sm text-[#4B5563] leading-relaxed">
                {t.guideStep1Body}
              </p>
            </div>
            <div>
              <h3 className="font-display font-semibold text-sm text-[#141619]">
                {t.guideStep2Title}
              </h3>
              <p className="mt-1.5 text-sm text-[#4B5563] leading-relaxed">
                {t.guideStep2Body}
              </p>
            </div>
            <div>
              <h3 className="font-display font-semibold text-sm text-[#141619]">
                {t.guideStep3Title}
              </h3>
              <p className="mt-1.5 text-sm text-[#4B5563] leading-relaxed">
                {t.guideStep3Body}
              </p>
            </div>
          </div>
        </section>
      </main>

      <CameraCaptureModal
        isOpen={cameraMode !== null}
        mode={cameraMode ?? 'dialogue'}
        onClose={() => setCameraMode(null)}
        onSendPhoto={(imageDataUrl, caption) =>
          radio.sendPhoto(imageDataUrl, caption)
        }
        onSaveAvatar={(avatarDataUrl) => radio.updateAvatar(avatarDataUrl)}
        t={t}
      />

      <ShareModal
        isOpen={isShareOpen}
        frequency={radio.frequency}
        onClose={() => setIsShareOpen(false)}
        t={t}
      />
    </div>
  );
}
