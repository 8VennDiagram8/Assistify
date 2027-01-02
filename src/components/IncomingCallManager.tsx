import React, { useEffect, useRef, useState } from 'react';
import { PhoneIncoming, PhoneOff, Mic, MicOff, Volume2, VolumeX, X } from 'lucide-react';
import type { Call as TwilioCall, Device as TwilioDevice } from '@twilio/voice-sdk';
import type { TranscriptLine } from '../types/crm';
import { useCrm } from '../context/CrmContext';
import { fetchTwilioAccessToken, fetchTwilioTranscript } from '../lib/twilio';

function formatDuration(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = (totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export const IncomingCallManager: React.FC = () => {
  const { user, addCallLog } = useCrm();
  const [status, setStatus] = useState<'idle' | 'ringing' | 'connected' | 'saving'>('idle');
  const [callerNumber, setCallerNumber] = useState('');
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');

  const deviceRef = useRef<TwilioDevice | null>(null);
  const incomingRef = useRef<TwilioCall | null>(null);
  const activeRef = useRef<TwilioCall | null>(null);
  const timerRef = useRef<number | null>(null);
  const sidRef = useRef<string | null>(null);
  const secondsRef = useRef(0);
  const savedRef = useRef(false);
  const callerRef = useRef('');

  useEffect(() => { secondsRef.current = seconds; }, [seconds]);

  useEffect(() => {
    if (!user || user.isGuest) return;
    let cancelled = false;

    const setup = async () => {
      const tokenResult = await fetchTwilioAccessToken();
      if (cancelled || !tokenResult.token || tokenResult.simulated) return;
      try {
        const { Device } = await import('@twilio/voice-sdk');
        if (cancelled) return;
        const device = new Device(tokenResult.token, { logLevel: 1 });
        deviceRef.current = device;

        device.on('incoming', (call) => {
          // If already on a call, reject the new one.
          if (activeRef.current || incomingRef.current) {
            try { call.reject(); } catch { /* ignore */ }
            return;
          }
          incomingRef.current = call;
          savedRef.current = false;
          setError('');
          setSeconds(0);
          secondsRef.current = 0;
          setMuted(false);
          setSpeaker(true);
          const from = (call.parameters?.From as string) || (call as any).parameters?.from || 'Unknown caller';
          callerRef.current = from;
          setCallerNumber(from);
          const sid = (call.parameters?.CallSid as string) || null;
          sidRef.current = sid;
          setStatus('ringing');

          call.on('cancel', () => {
            incomingRef.current = null;
            activeRef.current = null;
            setStatus('idle');
          });
          call.on('disconnect', () => {
            if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
            incomingRef.current = null;
            activeRef.current = null;
            void saveLog();
          });
          call.on('reject', () => {
            incomingRef.current = null;
            setStatus('idle');
          });
        });

        device.on('tokenWillExpire', async () => {
          const next = await fetchTwilioAccessToken();
          if (next.token) {
            try { device.updateToken(next.token); } catch { /* ignore */ }
          }
        });

        await device.register();
      } catch (err) {
        console.error('Incoming call device setup failed', err);
      }
    };

    void setup();

    return () => {
      cancelled = true;
      if (timerRef.current) window.clearInterval(timerRef.current);
      try { incomingRef.current?.reject(); } catch { /* ignore */ }
      try { activeRef.current?.disconnect(); } catch { /* ignore */ }
      try { deviceRef.current?.destroy(); } catch { /* ignore */ }
      deviceRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.isGuest]);

  const saveLog = async () => {
    if (savedRef.current) return;
    savedRef.current = true;
    setStatus('saving');
    try {
      let transcriptLines: TranscriptLine[] = [];
      const sid = sidRef.current;
      if (sid) {
        for (let attempt = 0; attempt < 6; attempt += 1) {
          const transcript = await fetchTwilioTranscript(sid);
          if (transcript.lines.length) { transcriptLines = transcript.lines; break; }
          if (attempt < 5) await new Promise((resolve) => window.setTimeout(resolve, 3000));
        }
      }
      const now = new Date();
      addCallLog({
        contactName: callerRef.current || 'Unknown caller',
        organization: 'Inbound call',
        phone: callerRef.current || '',
        kind: 'Contact',
        date: now.toISOString().slice(0, 10),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        durationSeconds: Math.max(secondsRef.current, transcriptLines.length * 7),
        summary: transcriptLines.length
          ? `Inbound call from ${callerRef.current || 'unknown caller'} answered in Assistify.`
          : `Inbound call from ${callerRef.current || 'unknown caller'} completed. No transcript was available.`,
        actionItems: ['Review inbound caller details', 'Follow up if needed'],
        sentiment: transcriptLines.length ? 'Positive' : 'Neutral',
        transcript: transcriptLines,
      });
    } finally {
      setStatus('idle');
      sidRef.current = null;
      setCallerNumber('');
      callerRef.current = '';
      setSeconds(0);
      secondsRef.current = 0;
    }
  };

  const answer = async () => {
    const call = incomingRef.current;
    if (!call) return;
    try {
      await call.accept();
      activeRef.current = call;
      incomingRef.current = null;
      const sid = (call.parameters?.CallSid as string) || sidRef.current;
      sidRef.current = sid;

      setStatus('connected');
      timerRef.current = window.setInterval(() => setSeconds((v) => v + 1), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not answer call.');
      setStatus('idle');
      incomingRef.current = null;
    }
  };

  const decline = () => {
    const call = incomingRef.current;
    incomingRef.current = null;
    try { call?.reject(); } catch { /* ignore */ }
    setStatus('idle');
  };

  const hangup = () => {
    if (timerRef.current) { window.clearInterval(timerRef.current); timerRef.current = null; }
    const call = activeRef.current;
    activeRef.current = null;
    try { call?.disconnect(); } catch { /* ignore */ }
    // disconnect handler will save log
  };

  const toggleMute = () => {
    const next = !muted;
    try { activeRef.current?.mute(next); } catch { /* ignore */ }
    setMuted(next);
  };

  if (status === 'idle') return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              {status === 'ringing' ? 'Incoming call' : status === 'saving' ? 'Saving call' : 'Call in progress'}
            </p>
            <h3 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">{callerNumber || 'Unknown caller'}</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {status === 'ringing' ? 'Twilio inbound call' : status === 'saving' ? 'Saving transcript...' : formatDuration(seconds)}
            </p>
          </div>
          {status === 'ringing' && (
            <button onClick={decline} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Dismiss">
              <X size={18} />
            </button>
          )}
        </div>

        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <div className="mt-6 flex items-center justify-center gap-4">
          {status === 'ringing' && (
            <>
              <button onClick={decline} className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600" aria-label="Decline">
                <PhoneOff size={22} />
              </button>
              <button onClick={() => void answer()} className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow hover:bg-emerald-600" aria-label="Answer">
                <PhoneIncoming size={22} />
              </button>
            </>
          )}

          {status === 'connected' && (
            <>
              <button onClick={toggleMute} className={`flex h-12 w-12 items-center justify-center rounded-full ${muted ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`} aria-label="Mute">
                {muted ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              <button onClick={hangup} className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600" aria-label="End call">
                <PhoneOff size={22} />
              </button>
              <button onClick={() => setSpeaker((v) => !v)} className={`flex h-12 w-12 items-center justify-center rounded-full ${speaker ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200' : 'bg-amber-100 text-amber-700'}`} aria-label="Speaker">
                {speaker ? <Volume2 size={20} /> : <VolumeX size={20} />}
              </button>
            </>
          )}

          {status === 'saving' && <div className="text-sm text-slate-500">Saving call log and transcript...</div>}
        </div>

        {status === 'ringing' && (
          <p className="mt-5 text-center text-xs text-slate-500">Answer to start two-way audio in the browser.</p>
        )}
      </div>
    </div>
  );
};
