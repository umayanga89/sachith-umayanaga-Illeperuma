import React from 'react';
import type { Translations } from '../i18n/translations';
import { DEFAULT_FREQUENCY } from '../utils/frequency';
import type { ActiveChannelSummary } from '../utils/roomState';

interface ChannelDirectoryProps {
  currentFrequency: string;
  activeChannels: ActiveChannelSummary[];
  isProfileComplete: boolean;
  onTune: (freq: string) => void;
  onRequireProfile: () => void;
  t: Translations;
}

export const ChannelDirectory: React.FC<ChannelDirectoryProps> = ({
  currentFrequency,
  activeChannels,
  isProfileComplete,
  onTune,
  onRequireProfile,
  t,
}) => {
  const mainRoom = activeChannels.find((c) => c.frequency === DEFAULT_FREQUENCY);
  const isOnMain = currentFrequency === DEFAULT_FREQUENCY;

  return (
    <section
      id="active-bands"
      aria-label={t.sharedRoomTitle}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6"
    >
      {/* Unified Shared FM Channel */}
      <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#E2E4E8] flex flex-col justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display font-semibold text-base text-[#141619]">
              {t.sharedRoomTitle}
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#6B7280]">
              {mainRoom?.listenerCount ?? 0} {t.listenersUnit}
            </span>
          </div>
          <p className="mt-2.5 text-sm text-[#4B5563] leading-relaxed">
            {t.sharedRoomDesc}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#F0F1F3]">
          <div className="font-mono text-xl font-bold tabular-nums text-[#141619]">
            {DEFAULT_FREQUENCY} <span className="text-sm text-[#E5481B]">MHz</span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!isProfileComplete) {
                onRequireProfile();
                return;
              }
              onTune(DEFAULT_FREQUENCY);
            }}
            disabled={isProfileComplete && isOnMain}
            className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isProfileComplete && isOnMain
                ? 'bg-[#F3F3EF] text-[#6B7280] cursor-default'
                : 'bg-[#E5481B] hover:bg-[#CC3B12] text-white cursor-pointer'
            }`}
          >
            {!isProfileComplete
              ? t.goToCheckInButton
              : isOnMain
                ? t.currentlyTuned
                : t.tuneAction}
          </button>
        </div>
      </div>

      {/* Live Active Frequencies */}
      <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#E2E4E8]">
        <h2 className="font-display font-semibold text-base text-[#141619]">
          {t.activeBandsTitle}
        </h2>

        {activeChannels.length === 0 ? (
          <p className="mt-4 text-sm text-[#6B7280]">{t.activeBandsEmpty}</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#F0F1F3]">
            {activeChannels.map((ch) => {
              const isCurrent = ch.frequency === currentFrequency;
              return (
                <li
                  key={ch.frequency}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-mono font-semibold text-base tabular-nums text-[#141619]">
                      {ch.frequency} MHz
                    </div>
                    <div className="text-xs text-[#6B7280] font-mono tabular-nums">
                      {ch.listenerCount} {t.listenersUnit}
                      {isProfileComplete &&
                        ch.transmittingCount > 0 &&
                        ` · ${ch.transmittingCount} TX`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isProfileComplete) {
                        onRequireProfile();
                        return;
                      }
                      onTune(ch.frequency);
                    }}
                    disabled={isProfileComplete && isCurrent}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isProfileComplete && isCurrent
                        ? 'bg-[#F3F3EF] text-[#6B7280] cursor-default'
                        : 'bg-[#141619] hover:bg-[#E5481B] text-white cursor-pointer'
                    }`}
                  >
                    {!isProfileComplete
                      ? t.goToCheckInButton
                      : isCurrent
                        ? t.currentlyTuned
                        : t.tuneAction}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
