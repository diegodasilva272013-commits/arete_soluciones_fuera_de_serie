'use client';
import { useEffect, useState } from 'react';
export async function confirmOtherVoiceDemoAllowed() {
  try {
    const r = await fetch('/api/demo/voice-availability', { cache: 'no-store' });
    if (!r.ok) return false;
    return (await r.json()).enabled === true;
  } catch { return false; }
}
export function useOtherVoiceDemosAllowed() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let active = true;
    void confirmOtherVoiceDemoAllowed().then(v => { if(active) setEnabled(v); });
    return () => { active = false; };
  }, []);
  return enabled;
}
