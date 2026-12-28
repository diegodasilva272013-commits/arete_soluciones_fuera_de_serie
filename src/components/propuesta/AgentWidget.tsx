'use client';

import { useOtherVoiceDemosAllowed, confirmOtherVoiceDemoAllowed } from '@/hooks/use-other-voice-demos-allowed';


import { useCallback, useRef, useState } from 'react';
import { Conversation } from '@11labs/client';
import { Mic } from 'lucide-react';
import { VoiceOrb } from '@/components/ui/voice-orb';

// Botón de llamada real por WebRTC (@11labs/client), igual al que ya
// funciona en /empresa/agentes-ia y en la propuesta de Providus. Widget
// autocontenido: conecta la llamada él mismo, sin depender de que exista
// un widget flotante global en el DOM.
type CallStatus = 'idle' | 'connecting' | 'active' | 'error';

export function AgentWidget({ agentId, label }: { agentId: string; label: string }) {
  const otherVoiceAllowed = useOtherVoiceDemosAllowed();
  const convRef = useRef<Conversation | null>(null);
  const [status, setStatus] = useState<CallStatus>('idle');

  const start = useCallback(async () => {
    if (status !== 'idle' && status !== 'error') return;
    setStatus('connecting');
    try {
      if (!(await confirmOtherVoiceDemoAllowed())) { setStatus('error'); return; }
      const conv = await Conversation.startSession({
        agentId,
        onConnect: () => setStatus('active'),
        onDisconnect: () => { convRef.current = null; setStatus('idle'); },
        onError: () => setStatus('error'),
      });
      convRef.current = conv;
    } catch {
      setStatus('error');
    }
  }, [agentId, status]);

  const stop = useCallback(async () => {
    await convRef.current?.endSession();
    convRef.current = null;
    setStatus('idle');
  }, []);

  const isActive = status === 'active';
  const isBusy = status === 'connecting';
  const isError = status === 'error';

  const getLevel = useCallback(() => {
    const conv = convRef.current;
    if (!conv) return 0;
    try {
      // getOutputVolume = el agente hablando; getInputVolume*0.5 mantiene
      // el orbe con algo de vida cuando habla el usuario, sin que domine.
      return Math.max(conv.getOutputVolume(), conv.getInputVolume() * 0.5);
    } catch {
      return 0;
    }
  }, []);

  if (!otherVoiceAllowed && status !== 'active') return <p role="status" style={{ color: '#aeb8c6', fontSize: 13, textAlign: 'center' }}>Demo de voz temporalmente no disponible</p>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20 }}>
      {isActive && (
        <div style={{
          width: 140, height: 140, borderRadius: '50%', overflow: 'hidden',
          background: 'rgba(47,123,246,0.05)', border: '1px solid rgba(47,123,246,0.25)',
          boxShadow: '0 0 40px rgba(47,123,246,0.15)',
        }}>
          <VoiceOrb hue={205} getLevel={getLevel} />
        </div>
      )}

      <button
        onClick={isActive ? stop : start}
        disabled={isBusy}
        style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '0 28px', height: 58, borderRadius: 999,
          background: isActive ? 'rgba(239,68,68,0.12)' : isError ? 'rgba(239,68,68,0.10)' : 'rgba(47,123,246,0.10)',
          border: `1.5px solid ${isActive ? 'rgba(239,68,68,0.6)' : isError ? 'rgba(239,68,68,0.45)' : 'rgba(47,123,246,0.4)'}`,
          color: 'var(--hueso)',
          cursor: isBusy ? 'wait' : 'pointer',
          transition: 'all 0.25s ease',
          fontFamily: 'var(--f-display), Montserrat, sans-serif',
          fontSize: 14, fontWeight: 700, letterSpacing: '0.05em',
          whiteSpace: 'nowrap', outline: 'none', position: 'relative',
        }}
      >
        {isActive && (
          <>
            <span style={{ position: 'absolute', inset: -5, borderRadius: 999, border: '1px solid rgba(239,68,68,0.35)', animation: 'agPulse 1.8s ease-out infinite' }} />
            <span style={{ position: 'absolute', inset: -10, borderRadius: 999, border: '1px solid rgba(239,68,68,0.15)', animation: 'agPulse 1.8s ease-out infinite', animationDelay: '0.5s' }} />
          </>
        )}
        <span style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
          background: isActive ? 'rgba(239,68,68,0.18)' : isError ? 'rgba(239,68,68,0.12)' : 'rgba(47,123,246,0.15)',
          border: `1px solid ${isActive ? 'rgba(239,68,68,0.5)' : isError ? 'rgba(239,68,68,0.35)' : 'rgba(47,123,246,0.4)'}`,
        }}>
          {isBusy ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(47,123,246,0.8)" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 2a10 10 0 0 1 10 10" style={{ animation: 'agSpin 0.8s linear infinite' }} />
            </svg>
          ) : isActive ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="rgba(239,68,68,0.9)" stroke="none"><rect x="6" y="6" width="12" height="12" rx="2" /></svg>
          ) : (
            <Mic size={14} color="rgba(47,123,246,1)" strokeWidth={2.5} />
          )}
        </span>
        <span style={{ color: isActive ? 'rgba(239,68,68,0.9)' : isError ? 'rgba(239,68,68,0.8)' : 'var(--hueso)' }}>
          {isBusy ? 'Conectando...' : isActive ? `Colgar a ${label}` : isError ? 'Reintentar' : `Llamar a ${label}`}
        </span>
      </button>

      {isActive && (
        <p style={{ fontSize: 12, color: 'rgba(242,239,233,0.35)', fontFamily: 'var(--f-mono), monospace', letterSpacing: '0.1em', textTransform: 'uppercase', margin: 0 }}>
          En llamada · hablá con el agente
        </p>
      )}

      <style>{`
        @keyframes agPulse { 0% { transform: scale(1); opacity: 0.7; } 100% { transform: scale(1.6); opacity: 0; } }
        @keyframes agSpin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
