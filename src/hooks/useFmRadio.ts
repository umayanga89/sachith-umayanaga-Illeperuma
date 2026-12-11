import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AUDIO_FRAME_TYPE_PCM,
  TARGET_SAMPLE_RATE,
  computeRmsLevel,
  float32ToInt16,
  int16ToFloat32,
  resampleFloat32,
  unpackAudioFrame,
} from '../utils/audioCodec';
import { DEFAULT_FREQUENCY } from '../utils/frequency';
import {
  appendChatMessage,
  isIdentityComplete,
  removeParticipant,
  sanitizeAvatarDataUrl,
  sanitizeDepartment,
  sanitizeIdentityName,
  sortParticipants,
  upsertDialogueEntry,
  upsertParticipant,
  type ActiveChannelSummary,
  type ChatMessage,
  type DialogueEntry,
  type Participant,
} from '../utils/roomState';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting';
export type VoiceMode = 'ptt' | 'open-mic';
export type SoundProfile = 'fm-warm' | 'studio-clear';
export type MicPermissionState = 'prompt' | 'granted' | 'denied';

interface SpeakerPlaybackState {
  nextPlayTime: number;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function makeTurnId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `turn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useFmRadio(
  _initialFrequency: string,
  initialName: string,
  initialDepartment: string,
  initialAvatar = '',
  speechLocale: 'si' | 'en' = 'si',
) {
  const [frequency, setFrequencyState] = useState<string>(DEFAULT_FREQUENCY);
  const [callsign, setCallsignState] = useState<string>(() =>
    sanitizeIdentityName(initialName),
  );
  const [department, setDepartmentState] = useState<string>(() =>
    sanitizeDepartment(initialDepartment),
  );
  const [avatarDataUrl, setAvatarDataUrlState] = useState<string>(
    () => sanitizeAvatarDataUrl(initialAvatar) ?? '',
  );
  const [isProfileComplete, setIsProfileComplete] = useState<boolean>(() =>
    isIdentityComplete(initialName, initialDepartment),
  );
  const [profileRequiredNotice, setProfileRequiredNotice] = useState<boolean>(false);
  const [clientId, setClientId] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('connecting');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [dialogue, setDialogue] = useState<DialogueEntry[]>([]);
  const [activeChannels, setActiveChannels] = useState<ActiveChannelSummary[]>([]);
  const [voiceMode, setVoiceMode] = useState<VoiceMode>('open-mic');
  const [isTransmitting, setIsTransmitting] = useState<boolean>(false);
  const [soundProfile, setSoundProfile] = useState<SoundProfile>('fm-warm');
  const [volume, setVolume] = useState<number>(0.85);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState<boolean>(false);
  const [micPermission, setMicPermission] = useState<MicPermissionState>('prompt');
  const [inputLevel, setInputLevel] = useState<number>(0);
  const [outputLevel, setOutputLevel] = useState<number>(0);
  const [speakingPeers, setSpeakingPeers] = useState<Record<string, number>>({});
  const [isAudioUnlocked, setIsAudioUnlocked] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const frequencyRef = useRef<string>(frequency);
  const callsignRef = useRef<string>(callsign);
  const departmentRef = useRef<string>(department);
  const avatarDataUrlRef = useRef<string>(avatarDataUrl);
  const isProfileCompleteRef = useRef<boolean>(isProfileComplete);
  const isTransmittingRef = useRef<boolean>(false);
  const txIntentRef = useRef<boolean>(false);
  const soundProfileRef = useRef<SoundProfile>(soundProfile);
  const volumeRef = useRef<number>(volume);
  const isSpeakerMutedRef = useRef<boolean>(isSpeakerMuted);
  const speechLocaleRef = useRef<'si' | 'en'>(speechLocale);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const highpassRef = useRef<BiquadFilterNode | null>(null);
  const lowpassRef = useRef<BiquadFilterNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const speakerQueuesRef = useRef<Map<string, SpeakerPlaybackState>>(new Map());
  const outputMeterTimerRef = useRef<number | null>(null);

  // Speech recognition & voice turn tracking
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeTurnIdRef = useRef<string>(makeTurnId());
  const txStartedAtRef = useRef<number | null>(null);
  const turnHasTranscriptRef = useRef<boolean>(false);
  const openMicSpeechActivityRef = useRef<{
    active: boolean;
    startedAt: number;
    lastLoudAt: number;
    turnId: string;
  }>({
    active: false,
    startedAt: 0,
    lastLoudAt: 0,
    turnId: makeTurnId(),
  });

  useEffect(() => {
    frequencyRef.current = frequency;
  }, [frequency]);

  useEffect(() => {
    callsignRef.current = callsign;
  }, [callsign]);

  useEffect(() => {
    departmentRef.current = department;
  }, [department]);

  useEffect(() => {
    avatarDataUrlRef.current = avatarDataUrl;
  }, [avatarDataUrl]);

  useEffect(() => {
    isProfileCompleteRef.current = isProfileComplete;
  }, [isProfileComplete]);

  useEffect(() => {
    speechLocaleRef.current = speechLocale;
  }, [speechLocale]);

  useEffect(() => {
    soundProfileRef.current = soundProfile;
    if (highpassRef.current && lowpassRef.current && audioCtxRef.current) {
      const now = audioCtxRef.current.currentTime;
      if (soundProfile === 'fm-warm') {
        highpassRef.current.frequency.setTargetAtTime(280, now, 0.02);
        lowpassRef.current.frequency.setTargetAtTime(4200, now, 0.02);
      } else {
        highpassRef.current.frequency.setTargetAtTime(60, now, 0.02);
        lowpassRef.current.frequency.setTargetAtTime(7800, now, 0.02);
      }
    }
  }, [soundProfile]);

  useEffect(() => {
    volumeRef.current = volume;
    isSpeakerMutedRef.current = isSpeakerMuted;
    if (masterGainRef.current && audioCtxRef.current) {
      const targetGain = isSpeakerMuted ? 0 : volume;
      masterGainRef.current.gain.setTargetAtTime(
        targetGain,
        audioCtxRef.current.currentTime,
        0.02,
      );
    }
  }, [volume, isSpeakerMuted]);

  const sendJson = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const stopSpeechRecognition = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // Ignore stop errors if recognition already ended
      }
    }
  }, []);

  const startSpeechRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    stopSpeechRecognition();

    const startInstance = () => {
      if (!isTransmittingRef.current || !isProfileCompleteRef.current) return;
      try {
        const rec = new Ctor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = speechLocaleRef.current === 'si' ? 'si-LK' : 'en-US';

        let currentTurnId = makeTurnId();
        activeTurnIdRef.current = currentTurnId;

        rec.onresult = (event: SpeechRecognitionEventLike) => {
          let interim = '';
          let finalSegment = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const text = res[0]?.transcript ?? '';
            if (res.isFinal) {
              finalSegment += text;
            } else {
              interim += text;
            }
          }

          if (finalSegment.trim().length > 0) {
            turnHasTranscriptRef.current = true;
            sendJson({
              type: 'dialogue:speech',
              turnId: currentTurnId,
              text: finalSegment.trim(),
              isFinal: true,
            });
            currentTurnId = makeTurnId();
            activeTurnIdRef.current = currentTurnId;
          } else if (interim.trim().length > 0) {
            turnHasTranscriptRef.current = true;
            sendJson({
              type: 'dialogue:speech',
              turnId: currentTurnId,
              text: interim.trim(),
              isFinal: false,
            });
          }
        };

        rec.onerror = () => {
          // SpeechRecognition may fail silently in noisy/unsupported environments; voice-turn fallback still records spoken turns
        };

        rec.onend = () => {
          if (recognitionRef.current === rec && isTransmittingRef.current) {
            // Restart automatically while mic remains live
            window.setTimeout(() => {
              if (recognitionRef.current === rec && isTransmittingRef.current) {
                startInstance();
              }
            }, 250);
          }
        };

        recognitionRef.current = rec;
        rec.start();
      } catch {
        recognitionRef.current = null;
      }
    };

    startInstance();
  }, [sendJson, stopSpeechRecognition]);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = soundProfileRef.current === 'fm-warm' ? 280 : 60;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = soundProfileRef.current === 'fm-warm' ? 4200 : 7800;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-18, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.005, ctx.currentTime);
      compressor.release.setValueAtTime(0.15, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.value = isSpeakerMutedRef.current ? 0 : volumeRef.current;

      highpass.connect(lowpass);
      lowpass.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      ctx.onstatechange = () => {
        setIsAudioUnlocked(ctx.state === 'running');
      };

      audioCtxRef.current = ctx;
      highpassRef.current = highpass;
      lowpassRef.current = lowpass;
      masterGainRef.current = masterGain;
    }

    const activeCtx = audioCtxRef.current;
    if (activeCtx.state === 'suspended') {
      void activeCtx
        .resume()
        .then(() => {
          setIsAudioUnlocked(activeCtx.state === 'running');
        })
        .catch(() => {
          setIsAudioUnlocked(false);
        });
    } else {
      setIsAudioUnlocked(activeCtx.state === 'running');
    }
    return activeCtx;
  }, []);

  useEffect(() => {
    if (!isProfileComplete || isAudioUnlocked || typeof document === 'undefined') {
      return;
    }
    const unlock = () => {
      ensureAudioContext();
    };
    document.addEventListener('pointerdown', unlock, { passive: true });
    document.addEventListener('keydown', unlock, { passive: true });
    return () => {
      document.removeEventListener('pointerdown', unlock);
      document.removeEventListener('keydown', unlock);
    };
  }, [isProfileComplete, isAudioUnlocked, ensureAudioContext]);

  const playSquelchTone = useCallback(
    (type: 'start' | 'end') => {
      if (!isProfileCompleteRef.current) return;
      const ctx = ensureAudioContext();
      if (!ctx || !masterGainRef.current || isSpeakerMutedRef.current) return;
      if (ctx.state !== 'running') return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(type === 'start' ? 1150 : 780, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(masterGainRef.current);
      osc.start(now);
      osc.stop(now + 0.06);
    },
    [ensureAudioContext],
  );

  const playIncomingPcmFrame = useCallback(
    (senderId: string, pcm: Int16Array) => {
      if (!isProfileCompleteRef.current) return;
      const ctx = ensureAudioContext();
      if (!ctx || !highpassRef.current) return;

      const floatSamples = int16ToFloat32(pcm);
      const rms = computeRmsLevel(floatSamples);
      setOutputLevel(rms);
      setSpeakingPeers((prev) => ({ ...prev, [senderId]: Date.now() }));
      if (outputMeterTimerRef.current) {
        window.clearTimeout(outputMeterTimerRef.current);
      }
      outputMeterTimerRef.current = window.setTimeout(() => {
        setOutputLevel(0);
      }, 180);

      if (ctx.state !== 'running') {
        void ctx.resume().catch(() => {});
        return;
      }

      let buffer: AudioBuffer;
      try {
        buffer = ctx.createBuffer(1, floatSamples.length, TARGET_SAMPLE_RATE);
        buffer.getChannelData(0).set(floatSamples);
      } catch {
        const resampled = resampleFloat32(
          floatSamples,
          TARGET_SAMPLE_RATE,
          ctx.sampleRate,
        );
        buffer = ctx.createBuffer(1, resampled.length, ctx.sampleRate);
        buffer.getChannelData(0).set(resampled);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(highpassRef.current);

      const now = ctx.currentTime;
      let queue = speakerQueuesRef.current.get(senderId);
      if (!queue) {
        queue = { nextPlayTime: now + 0.04 };
        speakerQueuesRef.current.set(senderId, queue);
      }
      if (queue.nextPlayTime < now) {
        queue.nextPlayTime = now + 0.025;
      } else if (queue.nextPlayTime - now > 0.35) {
        queue.nextPlayTime = now + 0.04;
      }

      source.start(queue.nextPlayTime);
      queue.nextPlayTime += buffer.duration;
    },
    [ensureAudioContext],
  );

  const ensureMicCapture = useCallback(async (): Promise<boolean> => {
    const ctxPre = ensureAudioContext();
    const hasLiveTrack =
      micStreamRef.current
        ?.getAudioTracks()
        .some((track) => track.readyState === 'live') ?? false;
    if (hasLiveTrack && micProcessorRef.current) {
      return true;
    }

    // Clean up any ended mic capture resources before re-acquiring
    if (micProcessorRef.current) {
      micProcessorRef.current.disconnect();
      micProcessorRef.current = null;
    }
    if (micSourceRef.current) {
      micSourceRef.current.disconnect();
      micSourceRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicPermission('denied');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      const ctx = ensureAudioContext() ?? ctxPre;
      if (!ctx) return false;

      const source = ctx.createMediaStreamSource(stream);
      const processor = ctx.createScriptProcessor(2048, 1, 1);
      const silentSink = ctx.createGain();
      silentSink.gain.value = 0;

      processor.onaudioprocess = (event: AudioProcessingEvent) => {
        const channel = event.inputBuffer.getChannelData(0);
        const level = computeRmsLevel(channel);
        if (isTransmittingRef.current && isProfileCompleteRef.current) {
          setInputLevel(level);
          const nowMs = Date.now();

          // Detect voice bursts in open-mic mode for reliable dialogue turn logging when SpeechRecognition is unavailable
          const burst = openMicSpeechActivityRef.current;
          if (level > 0.03) {
            if (!burst.active) {
              burst.active = true;
              burst.startedAt = nowMs;
              burst.turnId = activeTurnIdRef.current;
            }
            burst.lastLoudAt = nowMs;
          } else if (burst.active && nowMs - burst.lastLoudAt > 1400) {
            const elapsedSec = Math.max(
              1,
              Math.round((burst.lastLoudAt - burst.startedAt) / 1000),
            );
            burst.active = false;
            if (!turnHasTranscriptRef.current && elapsedSec >= 1) {
              sendJson({
                type: 'dialogue:voice_turn',
                turnId: burst.turnId,
                durationSec: elapsedSec,
              });
            }
            turnHasTranscriptRef.current = false;
            activeTurnIdRef.current = makeTurnId();
          }

          const ws = wsRef.current;
          if (ws && ws.readyState === WebSocket.OPEN) {
            const downsampled = resampleFloat32(
              channel,
              ctx.sampleRate,
              TARGET_SAMPLE_RATE,
            );
            const pcmInt16 = float32ToInt16(downsampled);
            const packet = new Uint8Array(1 + pcmInt16.byteLength);
            packet[0] = AUDIO_FRAME_TYPE_PCM;
            packet.set(
              new Uint8Array(pcmInt16.buffer, pcmInt16.byteOffset, pcmInt16.byteLength),
              1,
            );
            ws.send(packet);
          }
        } else {
          setInputLevel(0);
        }
      };

      source.connect(processor);
      processor.connect(silentSink);
      silentSink.connect(ctx.destination);

      micStreamRef.current = stream;
      micSourceRef.current = source;
      micProcessorRef.current = processor;
      setMicPermission('granted');
      return true;
    } catch {
      setMicPermission('denied');
      return false;
    }
  }, [ensureAudioContext, sendJson]);

  const setTransmitting = useCallback(
    async (active: boolean) => {
      txIntentRef.current = active;
      if (active) {
        if (!isProfileCompleteRef.current) {
          txIntentRef.current = false;
          setProfileRequiredNotice(true);
          isTransmittingRef.current = false;
          setIsTransmitting(false);
          return;
        }
        const ok = await ensureMicCapture();
        if (!ok || !txIntentRef.current) {
          isTransmittingRef.current = false;
          setIsTransmitting(false);
          return;
        }
        if (!isTransmittingRef.current) {
          playSquelchTone('start');
          txStartedAtRef.current = Date.now();
          turnHasTranscriptRef.current = false;
          activeTurnIdRef.current = makeTurnId();
          openMicSpeechActivityRef.current = {
            active: false,
            startedAt: 0,
            lastLoudAt: 0,
            turnId: activeTurnIdRef.current,
          };
          isTransmittingRef.current = true;
          startSpeechRecognition();
        }
      } else if (isTransmittingRef.current) {
        playSquelchTone('end');
        setInputLevel(0);
        stopSpeechRecognition();
        const startedAt = txStartedAtRef.current;
        txStartedAtRef.current = null;
        if (startedAt && !turnHasTranscriptRef.current) {
          const durationMs = Date.now() - startedAt;
          if (durationMs >= 500) {
            sendJson({
              type: 'dialogue:voice_turn',
              turnId: activeTurnIdRef.current,
              durationSec: Math.max(1, Math.round(durationMs / 1000)),
            });
          }
        }
        openMicSpeechActivityRef.current.active = false;
      }

      isTransmittingRef.current = active;
      setIsTransmitting(active);
      sendJson({ type: 'tx:state', isTransmitting: active });
    },
    [
      ensureMicCapture,
      playSquelchTone,
      sendJson,
      startSpeechRecognition,
      stopSpeechRecognition,
    ],
  );

  const tuneFrequency = useCallback(
    (_rawFreq: string) => {
      const normalized = DEFAULT_FREQUENCY;
      setFrequencyState(normalized);
      frequencyRef.current = normalized;

      sendJson({
        type: 'room:join',
        frequency: normalized,
        name: callsignRef.current,
        department: departmentRef.current,
        avatarDataUrl: avatarDataUrlRef.current,
      });
    },
    [sendJson],
  );

  const updateIdentity = useCallback(
    (rawName: string, rawDepartment: string, rawAvatar?: string): boolean => {
      const cleanName = sanitizeIdentityName(rawName);
      const cleanDepartment = sanitizeDepartment(rawDepartment);
      const nextAvatar =
        rawAvatar !== undefined
          ? sanitizeAvatarDataUrl(rawAvatar) ?? ''
          : avatarDataUrlRef.current;
      const complete = isIdentityComplete(cleanName, cleanDepartment);

      setCallsignState(cleanName);
      setDepartmentState(cleanDepartment);
      setAvatarDataUrlState(nextAvatar);
      setIsProfileComplete(complete);
      callsignRef.current = cleanName;
      departmentRef.current = cleanDepartment;
      avatarDataUrlRef.current = nextAvatar;
      isProfileCompleteRef.current = complete;

      if (complete) {
        setProfileRequiredNotice(false);
      } else {
        if (isTransmittingRef.current) {
          void setTransmitting(false);
        }
        setParticipants([]);
        setMessages([]);
        setDialogue([]);
        setSpeakingPeers({});
        setOutputLevel(0);
        setInputLevel(0);
      }

      if (typeof window !== 'undefined') {
        if (cleanName) {
          window.localStorage.setItem('airband_callsign', cleanName);
        } else {
          window.localStorage.removeItem('airband_callsign');
        }
        if (cleanDepartment) {
          window.localStorage.setItem('airband_department', cleanDepartment);
        } else {
          window.localStorage.removeItem('airband_department');
        }
        if (nextAvatar) {
          window.localStorage.setItem('airband_avatar', nextAvatar);
        } else {
          window.localStorage.removeItem('airband_avatar');
        }
      }

      sendJson({
        type: 'user:update',
        name: cleanName,
        department: cleanDepartment,
        avatarDataUrl: nextAvatar,
      });
      return complete;
    },
    [sendJson, setTransmitting],
  );

  const updateAvatar = useCallback(
    (rawAvatar: string) => {
      const cleanAvatar = sanitizeAvatarDataUrl(rawAvatar) ?? '';
      setAvatarDataUrlState(cleanAvatar);
      avatarDataUrlRef.current = cleanAvatar;
      if (typeof window !== 'undefined') {
        if (cleanAvatar) {
          window.localStorage.setItem('airband_avatar', cleanAvatar);
        } else {
          window.localStorage.removeItem('airband_avatar');
        }
      }
      sendJson({
        type: 'user:update',
        avatarDataUrl: cleanAvatar,
      });
    },
    [sendJson],
  );

  const sendChatMessage = useCallback(
    (text: string) => {
      if (!isProfileCompleteRef.current) {
        setProfileRequiredNotice(true);
        return;
      }
      const trimmed = text.trim();
      if (!trimmed) return;
      sendJson({ type: 'chat:send', text: trimmed });
    },
    [sendJson],
  );

  const sendPhoto = useCallback(
    (imageDataUrl: string, caption?: string) => {
      if (!isProfileCompleteRef.current) {
        setProfileRequiredNotice(true);
        return;
      }
      sendJson({
        type: 'dialogue:photo',
        imageDataUrl,
        caption: caption?.trim() || undefined,
      });
    },
    [sendJson],
  );

  // Connect WebSocket with automatic reconnection
  useEffect(() => {
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) return;
        setConnectionStatus('connected');
        ws.send(
          JSON.stringify({
            type: 'room:join',
            frequency: frequencyRef.current,
            name: callsignRef.current,
            department: departmentRef.current,
            avatarDataUrl: avatarDataUrlRef.current,
          }),
        );
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        if (event.data instanceof ArrayBuffer) {
          if (!isProfileCompleteRef.current) return;
          const decoded = unpackAudioFrame(new Uint8Array(event.data));
          if (decoded) {
            playIncomingPcmFrame(decoded.senderId, decoded.pcm);
          }
          return;
        }

        if (typeof event.data !== 'string') return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(event.data) as Record<string, unknown>;
        } catch {
          return;
        }

        switch (msg.type) {
          case 'session:welcome': {
            if (typeof msg.clientId === 'string') {
              setClientId(msg.clientId);
            }
            if (Array.isArray(msg.activeChannels)) {
              setActiveChannels(msg.activeChannels as ActiveChannelSummary[]);
            }
            break;
          }
          case 'user:profile_ack': {
            if (typeof msg.isProfileComplete === 'boolean') {
              setIsProfileComplete(msg.isProfileComplete);
              isProfileCompleteRef.current = msg.isProfileComplete;
            }
            break;
          }
          case 'error:profile_required': {
            setProfileRequiredNotice(true);
            setIsTransmitting(false);
            isTransmittingRef.current = false;
            stopSpeechRecognition();
            break;
          }
          case 'room:state': {
            if (
              typeof msg.frequency === 'string' &&
              msg.frequency === frequencyRef.current
            ) {
              if (msg.locked === true || !isProfileCompleteRef.current) {
                setParticipants([]);
                setMessages([]);
                setDialogue([]);
                setSpeakingPeers({});
                setOutputLevel(0);
                break;
              }
              if (Array.isArray(msg.participants)) {
                setParticipants(msg.participants as Participant[]);
              }
              if (Array.isArray(msg.messages)) {
                setMessages(msg.messages as ChatMessage[]);
              }
              if (Array.isArray(msg.dialogue)) {
                setDialogue(msg.dialogue as DialogueEntry[]);
              }
            }
            break;
          }
          case 'room:participant_joined': {
            if (!isProfileCompleteRef.current) break;
            if (
              typeof msg.frequency === 'string' &&
              msg.frequency === frequencyRef.current &&
              msg.participant
            ) {
              setParticipants((prev) =>
                upsertParticipant(prev, msg.participant as Participant),
              );
            }
            break;
          }
          case 'room:participant_updated': {
            if (!isProfileCompleteRef.current) break;
            if (
              typeof msg.frequency === 'string' &&
              msg.frequency === frequencyRef.current &&
              msg.participant
            ) {
              setParticipants((prev) =>
                upsertParticipant(prev, msg.participant as Participant),
              );
            }
            break;
          }
          case 'room:participant_left': {
            if (!isProfileCompleteRef.current) break;
            if (
              typeof msg.frequency === 'string' &&
              msg.frequency === frequencyRef.current &&
              typeof msg.participantId === 'string'
            ) {
              setParticipants((prev) =>
                removeParticipant(prev, msg.participantId as string),
              );
            }
            break;
          }
          case 'chat:message': {
            if (!isProfileCompleteRef.current) break;
            if (
              typeof msg.frequency === 'string' &&
              msg.frequency === frequencyRef.current &&
              msg.message
            ) {
              setMessages((prev) =>
                appendChatMessage(prev, msg.message as ChatMessage, 80),
              );
            }
            break;
          }
          case 'dialogue:upsert': {
            if (!isProfileCompleteRef.current) break;
            if (
              typeof msg.frequency === 'string' &&
              msg.frequency === frequencyRef.current &&
              msg.entry
            ) {
              setDialogue((prev) =>
                upsertDialogueEntry(prev, msg.entry as DialogueEntry, 120),
              );
            }
            break;
          }
          case 'channels:update': {
            if (Array.isArray(msg.activeChannels)) {
              setActiveChannels(msg.activeChannels as ActiveChannelSummary[]);
            }
            break;
          }
          default:
            break;
        }
      };

      ws.onclose = () => {
        if (unmounted) return;
        setConnectionStatus('reconnecting');
        if (isTransmittingRef.current) {
          isTransmittingRef.current = false;
          setIsTransmitting(false);
          stopSpeechRecognition();
        }
        reconnectTimerRef.current = window.setTimeout(connect, 1800);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    const keepalive = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 20000);

    return () => {
      unmounted = true;
      window.clearInterval(keepalive);
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      stopSpeechRecognition();
      wsRef.current?.close();
      if (micProcessorRef.current) {
        micProcessorRef.current.disconnect();
      }
      if (micSourceRef.current) {
        micSourceRef.current.disconnect();
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, [playIncomingPcmFrame, stopSpeechRecognition]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setSpeakingPeers((prev) => {
        let changed = false;
        const next: Record<string, number> = {};
        for (const [id, ts] of Object.entries(prev)) {
          if (now - ts < 350) {
            next[id] = ts;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 350);
    return () => window.clearInterval(timer);
  }, []);

  const sortedParticipants = sortParticipants(participants, clientId);

  return {
    frequency,
    callsign,
    department,
    avatarDataUrl,
    isProfileComplete,
    profileRequiredNotice,
    setProfileRequiredNotice,
    clientId,
    connectionStatus,
    participants: sortedParticipants,
    messages,
    dialogue,
    activeChannels,
    voiceMode,
    setVoiceMode,
    isTransmitting,
    setTransmitting,
    soundProfile,
    setSoundProfile,
    volume,
    setVolume,
    isSpeakerMuted,
    setIsSpeakerMuted,
    micPermission,
    ensureMicCapture,
    ensureAudioContext,
    isAudioUnlocked,
    inputLevel,
    outputLevel,
    speakingPeers,
    tuneFrequency,
    updateIdentity,
    updateAvatar,
    sendChatMessage,
    sendPhoto,
  };
}
