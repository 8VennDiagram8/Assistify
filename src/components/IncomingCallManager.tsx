import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Call as TwilioCall, Device as TwilioDevice } from '@twilio/voice-sdk';
import {
  AlertCircle,
  Mic,
  MicOff,
  Phone,
  PhoneIncoming,
  PhoneOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { fetchTwilioAccessToken } from '../lib/twilio';

type CallPhase = 'idle' | 'incoming' | 'connecting' | 'active';

interface IncomingCallInfo {
  from: string;
  matchedName?: string;
  matchedOrg?: string;
  matchedKind?: 'Contact' | 'Provider' | 'Care seeker';
  callSid: string;
}

function formatDuration(totalSeconds: number): string {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function lastDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function extractCallerFrom(call: TwilioCall): string {
  const params = (call.parameters || {}) as Record<string, string>;
  const customFrom =
    call.customParameters instanceof Map ? call.customParameters.get('callerPhone') || '' : '';
  const candidate = String(params.From || customFrom || '').trim();
  if (!candidate || candidate.startsWith('client:')) return 'Unknown number';
  return candidate;
}

export const IncomingCallManager: React.FC = () => {
  const { leads, sources, addCallLog } = useCrm();

  const [phase, setPhase] = useState<CallPhase>('idle');
  const [callInfo, setCallInfo] = useState<IncomingCallInfo | null>(null);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');

  const phaseRef = useRef<CallPhase>('idle');
  const deviceRef = useRef<TwilioDevice | null>(null);
  const callRef = useRef<TwilioCall | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const reRegisterTimerRef = useRef<number | null>(null);
  const registerLockRef = useRef<Promise<void> | null>(null);
  const seenSidsRef = useRef<Set<string>>(new Set());
  const generationRef = useRef(0);
  const mountedRef = useRef(true);

  const callInfoRef = useRef<IncomingCallInfo | null>(null);
  const mutedRef = useRef(false);
  const speakerRef = useRef(true);
  const secondsRef = useRef(0);
  const wasConnectedRef = useRef(false);
  const loggedRef = useRef(false);

  // Keep latest CRM lists accessible without re-registering the Twilio Device
  const leadsRef = useRef(leads);
  const sourcesRef = useRef(sources);
  const addCallLogRef = useRef(addCallLog);
  leadsRef.current = leads;
  sourcesRef.current = sources;
  addCallLogRef.current = addCallLog;

  const setPhaseBoth = useCallback((next: CallPhase) => {
    phaseRef.current = next;
    if (mountedRef.current) setPhase(next);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const resetCallState = useCallback(() => {
    stopTimer();
    callRef.current = null;
    remoteAudioRef.current = null;
    callInfoRef.current = null;
    wasConnectedRef.current = false;
    loggedRef.current = false;
    mutedRef.current = false;
    speakerRef.current = true;
    secondsRef.current = 0;
    if (mountedRef.current) {
      setMuted(false);
      setSpeaker(true);
      setSeconds(0);
      setCallInfo(null);
    }
    setPhaseBoth('idle');
  }, [setPhaseBoth, stopTimer]);

  const recordInboundCall = useCallback(() => {
    const info = callInfoRef.current;
    if (!info || !wasConnectedRef.current || loggedRef.current) return;
    loggedRef.current = true;
    try {
      const now = new Date();
      addCallLogRef.current({
        contactName: info.matchedName || info.from,
        organization: info.matchedOrg || 'Inbound Mobile Call',
        phone: info.from,
        kind: info.matchedKind || 'Contact',
        date: now.toISOString().slice(0, 10),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        durationSeconds: Math.max(1, secondsRef.current),
        summary: `Inbound call from ${info.from} answered in Assistify web console (${formatDuration(secondsRef.current)}).`,
        actionItems: [],
        sentiment: 'Neutral',
        transcript: [],
      });
    } catch {
      // Never block UI cleanup if logging fails
    }
  }, []);

  const startActivePhase = useCallback(() => {
    if (phaseRef.current === 'active') return;
    wasConnectedRef.current = true;
    if (mountedRef.current) setError('');
    setPhaseBoth('active');
    stopTimer();
    secondsRef.current = 0;
    if (mountedRef.current) setSeconds(0);
    timerRef.current = window.setInterval(() => {
      secondsRef.current += 1;
      if (mountedRef.current) setSeconds(secondsRef.current);
    }, 1000);
  }, [setPhaseBoth, stopTimer]);

  const resolveCallerMatch = useCallback((fromNumber: string): Omit<IncomingCallInfo, 'from' | 'callSid'> => {
    const targetDigits = lastDigits(fromNumber);
    if (!targetDigits) return {};

    const matchedSource = sourcesRef.current.find(
      (s) => s.phone && lastDigits(s.phone) === targetDigits
    );
    if (matchedSource) {
      return {
        matchedName: matchedSource.contactName,
        matchedOrg: matchedSource.organization,
        matchedKind: 'Provider',
      };
    }

    const matchedLead = leadsRef.current.find(
      (l) => l.phone && lastDigits(l.phone) === targetDigits
    );
    if (matchedLead) {
      return {
        matchedName: matchedLead.familyContact || matchedLead.seniorName,
        matchedOrg: matchedLead.seniorName,
        matchedKind: 'Care seeker',
      };
    }

    return {};
  }, []);

  const handleIncomingCall = useCallback(
    (call: TwilioCall) => {
      if (!mountedRef.current) return;

      const params = (call.parameters || {}) as Record<string, string>;
      const callSid = String(params.CallSid || params.callSid || params.call_sid || '');

      // Handle duplicate invites or busy state cleanly
      if (phaseRef.current !== 'idle') {
        const isDuplicate = Boolean(callSid && seenSidsRef.current.has(callSid));
        try {
          if (isDuplicate) call.ignore();
          else call.reject();
        } catch {
          // ignore
        }
        return;
      }

      if (callSid) {
        seenSidsRef.current.add(callSid);
        if (seenSidsRef.current.size > 30) {
          seenSidsRef.current = new Set(Array.from(seenSidsRef.current).slice(-15));
        }
      }

      const from = extractCallerFrom(call);
      const match = resolveCallerMatch(from);
      const info: IncomingCallInfo = {
        from,
        callSid,
        ...match,
      };

      callRef.current = call;
      callInfoRef.current = info;
      wasConnectedRef.current = false;
      loggedRef.current = false;
      mutedRef.current = false;
      speakerRef.current = true;
      secondsRef.current = 0;

      setMuted(false);
      setSpeaker(true);
      setSeconds(0);
      setError('');
      setCallInfo(info);
      setPhaseBoth('incoming');

      call.on('audio', (remoteAudio: HTMLAudioElement) => {
        remoteAudioRef.current = remoteAudio;
        remoteAudio.muted = !speakerRef.current;
        remoteAudio.volume = 1;
        void remoteAudio.play().catch(() => {});
      });

      call.on('accept', () => {
        try {
          call.mute(false);
        } catch {
          // ignore
        }
        const remoteStream = call.getRemoteStream();
        if (remoteStream) {
          remoteStream.getAudioTracks().forEach((track) => {
            track.enabled = speakerRef.current;
          });
        }
        const localStream = call.getLocalStream();
        if (localStream) {
          localStream.getAudioTracks().forEach((track) => {
            track.enabled = !mutedRef.current;
          });
        }
        startActivePhase();
      });

      call.on('mute', (isMuted: boolean) => {
        mutedRef.current = Boolean(isMuted);
        if (mountedRef.current) setMuted(Boolean(isMuted));
      });

      call.on('cancel', () => {
        if (callRef.current === call) resetCallState();
      });

      call.on('reject', () => {
        if (callRef.current === call) resetCallState();
      });

      call.on('disconnect', () => {
        if (callRef.current !== call) return;
        recordInboundCall();
        resetCallState();
      });

      call.on('error', (err) => {
        if (callRef.current !== call) return;
        if (mountedRef.current) {
          setError(err?.message || 'Inbound call encountered a connection error.');
        }
        recordInboundCall();
        resetCallState();
      });
    },
    [recordInboundCall, resetCallState, resolveCallerMatch, setPhaseBoth, startActivePhase]
  );

  const ensureRegistered = useCallback(async (device: TwilioDevice): Promise<void> => {
    if (
      device.state === 'registered' ||
      device.state === 'registering' ||
      device.state === 'destroyed'
    ) {
      return;
    }
    if (registerLockRef.current) return registerLockRef.current;

    const task = (async () => {
      const refreshed = await fetchTwilioAccessToken();
      if (!refreshed.token || deviceRef.current !== device) return;
      device.updateToken(refreshed.token);
      if (device.state === 'unregistered') {
        await device.register();
      }
    })();

    registerLockRef.current = task;
    try {
      await task;
    } finally {
      registerLockRef.current = null;
    }
  }, []);

  const initDevice = useCallback(async () => {
    const generation = generationRef.current;
    const tokenResult = await fetchTwilioAccessToken();
    if (!mountedRef.current || generation !== generationRef.current) return;
    if (tokenResult.simulated || !tokenResult.token) return;
    if (tokenResult.error) {
      setError(tokenResult.error);
      return;
    }

    const { Call, Device } = await import('@twilio/voice-sdk');
    if (!mountedRef.current || generation !== generationRef.current) return;
    if (!Device.isSupported) {
      setError('WebRTC voice calling is not supported in this browser.');
      return;
    }

    const device = new Device(tokenResult.token, {
      codecPreferences: [Call.Codec.Opus, Call.Codec.PCMU],
      enableImprovedSignalingErrorPrecision: true,
      closeProtection: true,
      logLevel: 'warn',
    });

    if (!mountedRef.current || generation !== generationRef.current) {
      try {
        device.destroy();
      } catch {
        // ignore
      }
      return;
    }

    deviceRef.current = device;

    device.on('incoming', handleIncomingCall);

    device.on('tokenWillExpire', () => {
      void (async () => {
        const refreshed = await fetchTwilioAccessToken();
        if (refreshed.token && deviceRef.current === device && device.state !== 'destroyed') {
          device.updateToken(refreshed.token);
        }
      })().catch(() => {});
    });

    device.on('unregistered', () => {
      if (!mountedRef.current || deviceRef.current !== device) return;
      if (reRegisterTimerRef.current !== null) window.clearTimeout(reRegisterTimerRef.current);
      reRegisterTimerRef.current = window.setTimeout(() => {
        reRegisterTimerRef.current = null;
        if (!mountedRef.current || deviceRef.current !== device) return;
        void ensureRegistered(device).catch(() => {});
      }, 2500);
    });

    device.on('error', (err) => {
      if (!mountedRef.current || deviceRef.current !== device) return;
      setError(err?.message || 'Twilio voice connection error.');
    });

    await ensureRegistered(device);
  }, [ensureRegistered, handleIncomingCall]);

  useEffect(() => {
    mountedRef.current = true;
    const generation = ++generationRef.current;

    void initDevice().catch((err) => {
      if (mountedRef.current && generation === generationRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to initialize incoming calls.');
      }
    });

    const onVisibleOrOnline = () => {
      if (document.visibilityState === 'hidden') return;
      const device = deviceRef.current;
      if (!device || device.state === 'destroyed') {
        void initDevice().catch(() => {});
        return;
      }
      void ensureRegistered(device).catch(() => {});
    };

    document.addEventListener('visibilitychange', onVisibleOrOnline);
    window.addEventListener('online', onVisibleOrOnline);

    return () => {
      mountedRef.current = false;
      generationRef.current += 1;
      document.removeEventListener('visibilitychange', onVisibleOrOnline);
      window.removeEventListener('online', onVisibleOrOnline);
      if (reRegisterTimerRef.current !== null) {
        window.clearTimeout(reRegisterTimerRef.current);
        reRegisterTimerRef.current = null;
      }
      stopTimer();
      try {
        callRef.current?.disconnect();
      } catch {
        // ignore
      }
      callRef.current = null;
      const device = deviceRef.current;
      deviceRef.current = null;
      try {
        device?.destroy();
      } catch {
        // ignore
      }
    };
  }, [ensureRegistered, initDevice, stopTimer]);

  const acceptCall = useCallback(() => {
    const call = callRef.current;
    if (!call) return;
    setError('');
    setPhaseBoth('connecting');

    try {
      call.accept({
        rtcConstraints: {
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        },
      });
      if (call.status() === 'open') {
        startActivePhase();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not accept the call. Please ensure microphone access is allowed.'
      );
      resetCallState();
    }
  }, [resetCallState, setPhaseBoth, startActivePhase]);

  const endOrRejectCall = useCallback(() => {
    const call = callRef.current;
    if (!call) {
      resetCallState();
      return;
    }
    try {
      const status = call.status();
      if (status === 'pending') {
        call.reject();
      } else {
        call.disconnect();
      }
    } catch {
      // ignore
    }
    recordInboundCall();
    resetCallState();
  }, [recordInboundCall, resetCallState]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    if (callRef.current) {
      try {
        callRef.current.mute(next);
      } catch {
        // ignore
      }
    }
  }, []);

  const toggleSpeaker = useCallback(() => {
    const next = !speakerRef.current;
    speakerRef.current = next;
    setSpeaker(next);
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !next;
      if (next) void remoteAudioRef.current.play().catch(() => {});
    }
    const stream = callRef.current?.getRemoteStream();
    if (stream) {
      stream.getAudioTracks().forEach((track) => {
        track.enabled = next;
      });
    }
  }, []);

  if (phase === 'idle') {
    if (!error) return null;
    return (
      <div className="fixed bottom-4 left-4 z-50 flex max-w-sm items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 shadow-lg dark:border-rose-500/30 dark:bg-[#2A181B] dark:text-rose-200">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Incoming call warning</p>
          <p className="mt-0.5 break-words">{error}</p>
        </div>
        <button
          type="button"
          onClick={() => setError('')}
          aria-label="Dismiss call warning"
          className="rounded-md p-1 hover:bg-rose-100 dark:hover:bg-rose-500/20"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inbound-call-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-[#345242] bg-[#233B2E] text-white shadow-2xl dark:border-[#283D32] dark:bg-[#0F1914]">
        {phase === 'incoming' && (
          <div className="px-6 py-8 text-center">
            <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#E7D3A3]">
              <PhoneIncoming className="h-3.5 w-3.5 animate-pulse" />
              Incoming Call
            </div>

            <div className="relative mx-auto mt-6 flex h-20 w-20 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#C8A96A]/30" />
              <span className="relative grid h-20 w-20 place-items-center rounded-full bg-[#C8A96A] text-[#1D2D24] shadow-lg">
                <Phone className="h-8 w-8" />
              </span>
            </div>

            <p className="mt-5 text-[11px] font-semibold uppercase tracking-wider text-[#A6BFB0]">
              From
            </p>
            <h2
              id="inbound-call-title"
              className="font-display mt-1 font-mono text-xl font-bold tracking-tight text-white"
            >
              {callInfo?.from || 'Unknown number'}
            </h2>
            {callInfo?.matchedName && (
              <p className="mt-1 text-xs text-[#D1E0D6]">
                {callInfo.matchedName}
                {callInfo.matchedOrg ? ` · ${callInfo.matchedOrg}` : ''}
              </p>
            )}

            <div className="mt-8 flex items-center justify-center gap-10">
              <button
                type="button"
                onClick={endOrRejectCall}
                aria-label="End incoming call"
                className="flex flex-col items-center gap-2"
              >
                <span className="grid h-14 w-14 place-items-center rounded-full bg-rose-600 text-white shadow-lg transition hover:bg-rose-700">
                  <PhoneOff className="h-6 w-6" />
                </span>
                <span className="text-xs font-semibold text-[#D1E0D6]">End</span>
              </button>

              <button
                type="button"
                onClick={acceptCall}
                aria-label="Accept incoming call"
                className="flex flex-col items-center gap-2"
              >
                <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:bg-emerald-500">
                  <Phone className="h-6 w-6" />
                </span>
                <span className="text-xs font-semibold text-[#D1E0D6]">Accept</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'connecting' && (
          <div className="px-6 py-10 text-center">
            <span className="mx-auto block h-12 w-12 animate-spin rounded-full border-2 border-white/20 border-t-[#C8A96A]" />
            <h2
              id="inbound-call-title"
              className="font-display mt-5 text-lg font-bold text-white"
            >
              Connecting audio...
            </h2>
            <p className="mt-1 font-mono text-xs text-[#D1E0D6]">
              {callInfo?.from || 'Unknown number'}
            </p>
            <button
              type="button"
              onClick={endOrRejectCall}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              <PhoneOff className="h-4 w-4" />
              End Call
            </button>
          </div>
        )}

        {phase === 'active' && (
          <div className="px-6 py-8 text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              Call in Progress
            </div>

            <div className="mx-auto mt-5 grid h-20 w-20 place-items-center rounded-full bg-[#C8A96A] font-display text-2xl font-bold text-[#1D2D24] shadow-lg">
              {callInfo?.matchedName
                ? callInfo.matchedName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? '')
                    .join('')
                : <Phone className="h-8 w-8" />}
            </div>

            <h2
              id="inbound-call-title"
              className="font-display mt-4 font-mono text-xl font-bold text-white"
            >
              {callInfo?.from || 'Unknown number'}
            </h2>
            {callInfo?.matchedName && (
              <p className="mt-1 text-xs text-[#D1E0D6]">
                {callInfo.matchedName}
                {callInfo.matchedOrg ? ` · ${callInfo.matchedOrg}` : ''}
              </p>
            )}

            <p className="mt-5 font-mono text-3xl font-bold tracking-wider text-white">
              {formatDuration(seconds)}
            </p>

            <div className="mt-8 flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`grid h-12 w-12 place-items-center rounded-full border transition ${
                    muted
                      ? 'border-white bg-white text-[#1D2D24]'
                      : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </span>
                <span className="text-[11px] font-semibold text-[#D1E0D6]">
                  {muted ? 'Unmute' : 'Mute'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleSpeaker}
                aria-label={speaker ? 'Mute speaker' : 'Unmute speaker'}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`grid h-12 w-12 place-items-center rounded-full border transition ${
                    speaker
                      ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                      : 'border-white bg-white text-[#1D2D24]'
                  }`}
                >
                  {speaker ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                </span>
                <span className="text-[11px] font-semibold text-[#D1E0D6]">
                  {speaker ? 'Speaker' : 'Speaker Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={endOrRejectCall}
                aria-label="End call"
                className="flex flex-col items-center gap-1.5"
              >
                <span className="grid h-14 w-14 place-items-center rounded-full bg-rose-600 text-white shadow-lg transition hover:bg-rose-700">
                  <PhoneOff className="h-6 w-6" />
                </span>
                <span className="text-[11px] font-semibold text-[#D1E0D6]">End Call</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
