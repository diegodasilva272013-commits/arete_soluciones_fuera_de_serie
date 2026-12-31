'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Conversation } from '@11labs/client';
import { ArrowLeft, Mic, PhoneOff, Clock3, ShieldCheck, AudioLines } from 'lucide-react';
import Link from 'next/link';
import styles from './demo.module.css';

const AUTOCREDITO_AGENT_ID = 'agent_7301mayr1k4nfe48y4hq4kv45yf9';

type State = 'idle' | 'connecting' | 'active' | 'ended' | 'error';
export default function AutocreditoDemo() {
  const conv = useRef<Conversation | null>(null);
  const running = useRef(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const mounted = useRef(true);
  const [state, setState] = useState<State>('idle');
  const [message, setMessage] = useState('');
  const [seconds, setSeconds] = useState(300);
  const stop = useCallback(async () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    running.current = false;
    const current = conv.current;
    conv.current = null;
    if (mounted.current) setState('ended');
    try { await current?.endSession(); } catch { /* already disconnected */ }
  }, []);
  useEffect(() => {
    mounted.current = true;
    // Older invitations point to the same page; access now uses the public demo agent.
    if (window.location.hash.startsWith('#invite=')) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
    return () => { mounted.current = false; void stop(); };
  }, [stop]);
  const start = useCallback(async () => {
    if (running.current || state === 'ended') return;
    running.current = true;
    setState('connecting');
    setMessage('');
    let connectionAttempted = false;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Usá un navegador compatible y una conexión HTTPS.');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(t => t.stop());
      if (!mounted.current || !running.current) return;
      connectionAttempted = true;
      const c = await Conversation.startSession({
        agentId: AUTOCREDITO_AGENT_ID,
        onConnect: () => {
          if (!mounted.current || !running.current) return;
          setState('active');
          const deadline = Date.now() + 300000;
          timer.current = setInterval(() => {
            const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
            setSeconds(left);
            if (left === 0) void stop();
          }, 250);
        },
        onDisconnect: () => { void stop(); },
        onError: () => { setMessage('La conexión se interrumpió. Consultá a Areté antes de otra prueba.'); void stop(); },
      });
      if (!mounted.current || !running.current) { await c.endSession(); return; }
      conv.current = c;
    } catch (err) {
      running.current = false;
      if (!mounted.current) return;
      setMessage(err instanceof Error && err.name !== 'NotAllowedError' ? err.message : 'Permití el micrófono para conversar.');
      setState(connectionAttempted ? 'ended' : 'error');
    }
  }, [state, stop]);
  const active = state === 'active';
  const busy = state === 'connecting';
  const ended = state === 'ended';
  return (
    <section className={styles.shell}>
      <div className={styles.inner}>
        <Link className={styles.back} href="/empresa/agentes-ia"><ArrowLeft size={16}/> Volver a Agentes IA</Link>
        <div className={styles.grid}>
          <div className={styles.copy}>
            <span className={styles.eyebrow}><ShieldCheck size={15}/> DEMO INTERACTIVA</span>
            <h1 className={styles.title}>Una conversación.<br/><em>Un proyecto.</em></h1>
            <p className={styles.lead}>Conocé la experiencia conversacional de Autocrédito. Probá una conversación guiada en español rioplatense, como si fueras un interesado.</p>
            <div className={styles.meta}><span><Clock3 size={18}/> Hasta 5 minutos</span><span><ShieldCheck size={18}/> Una llamada por día</span></div>
          </div>
          <div className={styles.card}>
            <div className={styles.brand}><span>ARETÉ SOLUCIONES</span><span className={styles.badge}>Acceso directo</span></div>
            <div className={styles.orb} data-active={active}><AudioLines size={56} strokeWidth={1.4}/></div>
            <h2>Autocrédito</h2>
            <p className={styles.sub}>Agente conversacional · Voz argentina</p>
            {active ? <div className={styles.time} aria-live="off">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</div> : !ended && <p className={styles.label}>Iniciá la conversación directamente, sin código.</p>}
            <button className={styles.button} type="button" onClick={active ? ()=>void stop() : ()=>void start()} disabled={busy || ended}>
              {active ? <PhoneOff size={18}/> : <Mic size={18}/>} {busy ? 'Conectando…' : active ? 'Finalizar conversación' : ended ? 'Demo finalizada' : 'Iniciar conversación'}
            </button>
            {message && <p className={styles.notice} role="status">{message}</p>}
            {ended && <p className={styles.notice}>Gracias por tu tiempo. La demo permite una llamada por día.</p>}
            <p className={styles.foot}>Esta es una simulación. No ingreses datos personales reales, bancarios ni de contacto. El micrófono sólo se solicita al iniciar.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
