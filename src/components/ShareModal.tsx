import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Link2,
  MessageCircle,
  QrCode,
  Share2,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { resolvePublicShareUrl } from '../utils/shareUrl';

interface ShareModalProps {
  isOpen: boolean;
  frequency: string;
  onClose: () => void;
  t: Translations;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  frequency,
  onClose,
  t,
}) => {
  const [copiedType, setCopiedType] = useState<'link' | 'invite' | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const { shareUrl, isDevPreview } = resolvePublicShareUrl(origin);
  const shareMessage = `${t.shareInviteMessage} (${frequency} MHz): ${shareUrl}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const supportsWebShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    if (!isOpen || !shareUrl) return;
    let active = true;
    void QRCode.toDataURL(shareUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#141619',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const copyText = async (text: string, type: 'link' | 'invite') => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.setAttribute('readonly', '');
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      document.body.removeChild(temp);
    }

    if (!ok && type === 'link' && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2200);
    }
  };

  const handleNativeShare = async () => {
    if (!supportsWebShare) return;
    try {
      await navigator.share({
        title: `ALUMEX Live Talk · ${frequency} MHz`,
        text: `${t.shareInviteMessage} (${frequency} MHz)`,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.shareModalTitle}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-[#E2E4E8] shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2E4E8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-[#E5481B]" aria-hidden="true" />
            <h2 className="font-display font-semibold text-base text-[#141619]">
              {t.shareModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeDialog}
            className="min-w-[36px] min-h-[36px] rounded-xl bg-[#F3F3EF] hover:bg-[#E5E7EB] flex items-center justify-center text-[#141619] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-[#4B5563] leading-relaxed">
            {t.shareModalDesc}
          </p>

          {/* Scannable QR Code for Instant Group Joining */}
          <div className="p-4 rounded-2xl bg-[#F8F8F6] border border-[#E2E4E8] flex flex-col sm:flex-row items-center gap-4">
            <div className="w-28 h-28 rounded-xl bg-white border border-[#E2E4E8] flex items-center justify-center shrink-0 overflow-hidden p-1.5">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={t.shareModalTitle}
                  data-testid="share-qr-image"
                  className="w-full h-full object-contain"
                />
              ) : (
                <QrCode className="w-10 h-10 text-[#9CA3AF]" aria-hidden="true" />
              )}
            </div>
            <div className="flex-1 text-center sm:text-left space-y-2">
              <p className="text-xs text-[#4B5563] leading-relaxed">
                {t.shareQrHint}
              </p>
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download="alumex-live-talk-qr.png"
                  data-testid="download-qr-button"
                  className="min-h-[36px] px-3 rounded-lg bg-white hover:bg-[#F3F3EF] border border-[#E2E4E8] text-xs font-semibold text-[#141619] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#E5481B]" aria-hidden="true" />
                  <span>{t.downloadQrButton}</span>
                </a>
              )}
            </div>
          </div>

          {/* Public Link Input + Copy Link */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <label htmlFor="share-link-input" className="sr-only">
              {t.shareModalTitle}
            </label>
            <input
              ref={inputRef}
              id="share-link-input"
              data-testid="share-link-input"
              type="text"
              readOnly
              value={shareUrl}
              onClick={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-[#F8F8F6] border border-[#E2E4E8] font-mono text-xs text-[#141619] focus:outline-none focus:border-[#E5481B]"
            />
            <button
              type="button"
              onClick={() => void copyText(shareUrl, 'link')}
              data-testid="share-copy-button"
              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                copiedType === 'link'
                  ? 'bg-[#15803D] text-white'
                  : 'bg-[#141619] hover:bg-[#272B33] text-white'
              }`}
            >
              {copiedType === 'link' ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {copiedType === 'link' ? t.copiedLink : t.copyLinkButton}
              </span>
            </button>
          </div>

          {/* Copy Invite + WhatsApp + Native Share */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void copyText(shareMessage, 'invite')}
              data-testid="copy-invite-button"
              className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 border transition-colors cursor-pointer ${
                copiedType === 'invite'
                  ? 'bg-[#15803D] text-white border-[#15803D]'
                  : 'bg-[#F3F3EF] hover:bg-[#E5E7EB] text-[#141619] border-[#E2E4E8]'
              }`}
            >
              {copiedType === 'invite' ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {copiedType === 'invite' ? t.copiedInvite : t.copyInviteButton}
              </span>
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="whatsapp-share-link"
              className="min-h-[44px] px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>{t.shareWhatsAppButton}</span>
            </a>

            {supportsWebShare && (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                className="sm:col-span-2 min-h-[44px] px-4 rounded-xl bg-[#E5481B] hover:bg-[#CC3B12] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>{t.nativeShareButton}</span>
              </button>
            )}
          </div>

          {isDevPreview && (
            <p
              data-testid="share-dev-preview-note"
              className="text-xs text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl px-3.5 py-2.5 leading-relaxed"
            >
              {t.shareDevPreviewNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
