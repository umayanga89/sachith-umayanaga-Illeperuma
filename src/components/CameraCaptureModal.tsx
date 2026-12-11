import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Check, ImagePlus, RotateCcw, Send, Smartphone, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';

import { compressAvatarSource, readAvatarFileAsDataUrl } from '../utils/avatarImage';

interface CameraCaptureModalProps {
  isOpen: boolean;
  mode?: 'dialogue' | 'avatar';
  onClose: () => void;
  onSendPhoto: (imageDataUrl: string, caption?: string) => void;
  onSaveAvatar?: (avatarDataUrl: string) => void;
  t: Translations;
}

async function compressImageSource(
  source: HTMLVideoElement | HTMLImageElement,
  naturalWidth: number,
  naturalHeight: number,
): Promise<string> {
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(naturalWidth || 1, naturalHeight || 1));
  const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL('image/jpeg', 0.78);
}

function readFileAsCompressedDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        void compressImageSource(img, img.naturalWidth, img.naturalHeight)
          .then(resolve)
          .catch(reject);
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  mode = 'dialogue',
  onClose,
  onSendPhoto,
  onSaveAvatar,
  t,
}) => {
  const isAvatarMode = mode === 'avatar';
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const phoneCamInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [cameraUnavailable, setCameraUnavailable] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startLiveCamera = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraUnavailable(true);
      return;
    }
    stopCameraStream();
    setCameraUnavailable(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: isAvatarMode ? 'user' : 'environment' },
          width: { ideal: isAvatarMode ? 720 : 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch {
      setCameraUnavailable(true);
    }
  }, [isAvatarMode, stopCameraStream]);

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      setPreviewUrl(null);
      setCaption('');
      return;
    }
    if (!previewUrl) {
      void startLiveCamera();
    }
    return () => {
      stopCameraStream();
    };
  }, [isOpen, previewUrl, startLiveCamera, stopCameraStream]);

  if (!isOpen) return null;

  const handleCaptureFromVideo = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    try {
      const dataUrl = isAvatarMode
        ? compressAvatarSource(video, video.videoWidth, video.videoHeight)
        : await compressImageSource(video, video.videoWidth, video.videoHeight);
      stopCameraStream();
      setPreviewUrl(dataUrl);
    } catch {
      // Ignore failed capture
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = isAvatarMode
        ? await readAvatarFileAsDataUrl(file)
        : await readFileAsCompressedDataUrl(file);
      stopCameraStream();
      setPreviewUrl(compressed);
    } catch {
      // Ignore unreadable image
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewUrl) return;
    if (isAvatarMode) {
      onSaveAvatar?.(previewUrl);
    } else {
      onSendPhoto(previewUrl, caption);
    }
    onClose();
  };

  const modalTitle = isAvatarMode ? t.avatarModalTitle : t.cameraModalTitle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl border border-[#E2E4E8] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2E4E8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#E5481B]" aria-hidden="true" />
            <h2 className="font-display font-semibold text-base text-[#141619]">
              {modalTitle}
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
          {previewUrl ? (
            <form onSubmit={handleSend} className="space-y-4">
              {isAvatarMode ? (
                <div className="py-4 flex items-center justify-center bg-[#F8F8F6] rounded-xl border border-[#E2E4E8]">
                  <img
                    src={previewUrl}
                    alt={t.profilePhotoLabel}
                    className="w-40 h-40 rounded-full object-cover border-2 border-[#E5481B]"
                  />
                </div>
              ) : (
                <>
                  <div className="rounded-xl overflow-hidden bg-[#141619] border border-[#E2E4E8] max-h-72 flex items-center justify-center">
                    <img
                      src={previewUrl}
                      alt={t.dialoguePhotoLabel}
                      className="max-h-72 w-auto object-contain"
                    />
                  </div>

                  <input
                    type="text"
                    maxLength={200}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder={t.cameraCaptionPlaceholder}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8F8F6] border border-[#E2E4E8] text-sm text-[#141619] focus:outline-none focus:border-[#E5481B]"
                  />
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewUrl(null);
                    setCaption('');
                  }}
                  className="min-h-[44px] px-4 rounded-xl bg-[#F3F3EF] hover:bg-[#E5E7EB] text-[#141619] text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{t.cameraRetake}</span>
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#E5481B] hover:bg-[#CC3B12] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {isAvatarMode ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Send className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {isAvatarMode ? t.saveAvatarPhoto : t.cameraSendPhoto}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="relative rounded-xl overflow-hidden bg-[#141619] border border-[#272B33] aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover ${cameraReady ? 'block' : 'hidden'}`}
                />
                {!cameraReady && (
                  <div className="p-6 text-center text-xs text-[#A3ABB8] max-w-xs leading-relaxed">
                    {cameraUnavailable ? t.cameraUnavailableHint : '...'}
                  </div>
                )}
              </div>

              {cameraReady && (
                <button
                  type="button"
                  onClick={() => void handleCaptureFromVideo()}
                  className="w-full min-h-[48px] rounded-xl bg-[#E5481B] hover:bg-[#CC3B12] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>{t.cameraCaptureFrame}</span>
                </button>
              )}

              {/* Direct mobile camera & gallery fallback inputs */}
              <input
                ref={phoneCamInputRef}
                type="file"
                accept="image/*"
                capture={isAvatarMode ? 'user' : 'environment'}
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => phoneCamInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-xl bg-[#141619] hover:bg-[#272B33] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>{t.cameraUsePhoneCam}</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-xl bg-[#F3F3EF] hover:bg-[#E5E7EB] text-[#141619] border border-[#E2E4E8] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  <span>{t.cameraChooseGallery}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
