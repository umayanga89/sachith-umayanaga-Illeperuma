import React from 'react';
import { Lock, Radio } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { DEFAULT_FREQUENCY } from '../utils/frequency';

interface FrequencyDialProps {
  frequency: string;
  listenerCount: number;
  isAnyTransmitting: boolean;
  isSelfTransmitting: boolean;
  isProfileComplete: boolean;
  onAlumexLiveClick: () => void;
  t: Translations;
}

export const FrequencyDial: React.FC<FrequencyDialProps> = ({
  frequency,
  listenerCount,
  isAnyTransmitting,
  isSelfTransmitting,
  isProfileComplete,
  onAlumexLiveClick,
  t,
}) => {
  const lockedFreq = frequency || DEFAULT_FREQUENCY;

  return (
    <section
      aria-label={t.frequencyBandLabel}
      className="bg-[#141619] text-[#F5F5F2] rounded-2xl p-4 sm:p-5 border border-[#272B33]"
    >
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9CA3AF]">
        <div className="flex items-center gap-1.5 font-mono tracking-wide">
          <Radio className="w-3.5 h-3.5 text-[#E5481B]" aria-hidden="true" />
          <span>{t.frequencyBandLabel}</span>
        </div>
        <div className="flex items-center gap-2.5 font-mono tabular-nums">
          {isProfileComplete ? (
            <>
              <span>
                {listenerCount} {t.listenersUnit}
              </span>
              {isAnyTransmitting && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#E5481B] font-semibold">TX ACTIVE</span>
                </>
              )}
            </>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#FDBA74] font-semibold">
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>{t.awaitingCheckIn}</span>
            </span>
          )}
        </div>
      </div>

      {/* Compact Locked 98.5 MHz Readout + Embedded Alumex Live Button Image */}
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div
            className="flex items-baseline gap-2 select-none"
            data-testid="frequency-readout"
          >
            <span className="font-mono font-bold text-3xl sm:text-4xl tracking-tight tabular-nums text-white leading-none">
              {lockedFreq}
            </span>
            <span className="font-mono text-base font-semibold text-[#E5481B]">
              MHz
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#9CA3AF]">
            <Lock className="w-3 h-3 text-[#E5481B]" aria-hidden="true" />
            <span>{t.lockedFrequencyLabel}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onAlumexLiveClick}
          data-testid="alumex-live-button"
          aria-pressed={isSelfTransmitting}
          aria-label={t.alumexLiveButtonLabel}
          title={t.alumexLiveButtonLabel}
          className={`group relative rounded-xl overflow-hidden border bg-[#192328] transition-all cursor-pointer shrink-0 self-start sm:self-auto focus:outline-none focus:ring-2 focus:ring-[#E5481B] ${
            isSelfTransmitting
              ? 'border-[#E5481B] ring-2 ring-[#E5481B]/70 shadow-lg shadow-[#E5481B]/25'
              : 'border-[#2F343D] hover:border-[#E5481B]'
          }`}
        >
          <img
            src="/assets/aistudio/upsampled_img_11799298866854852942_f43186a8.jpg"
            alt="ALUMEX LIVE"
            className="w-56 sm:w-64 h-16 sm:h-[72px] object-cover object-center group-hover:scale-[1.03] transition-transform"
          />
          {isSelfTransmitting && (
            <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-md bg-[#E5481B] text-white text-[10px] font-mono font-bold tracking-wider">
              ON AIR
            </span>
          )}
        </button>
      </div>
    </section>
  );
};
