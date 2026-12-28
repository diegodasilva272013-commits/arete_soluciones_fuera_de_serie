import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store, max-age=0', 'Referrer-Policy': 'no-referrer' };
const reply = (status: number, error: string) => NextResponse.json({ error }, { status, headers });

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin || ![new URL(req.url).origin, 'https://aretesoluciones.space', 'https://www.aretesoluciones.space'].includes(origin)) return reply(403, 'Acceso no autorizado.');
  // Keep this feature disabled until the operator explicitly configures all secrets
  // and confirms the provider's maximum call duration is at most five minutes.
  const key = process.env.AUTOCREDITO_ELEVENLABS_API_KEY;
  const agent = process.env.AUTOCREDITO_AGENT_ID;
  const validHash = process.env.AUTOCREDITO_INVITE_SHA256;
  const expires = Date.parse(process.env.AUTOCREDITO_INVITE_EXPIRES_AT ?? '');
  const dbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const dbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !agent || !dbUrl || !dbKey || !validHash || !/^[a-f0-9]{64}$/.test(validHash) ||
      !Number.isFinite(expires) || process.env.AUTOCREDITO_DEMO_ENABLED !== 'true') {
    return reply(503, 'La demo privada todavía no está habilitada.');
  }
  if (Date.now() >= expires) return reply(403, 'Invitación inválida o vencida.');
  if (!req.headers.get('content-type')?.startsWith('application/json')) return reply(415, 'Solicitud inválida.');
  const declaredLength = Number(req.headers.get('content-length') ?? 0);
  if (declaredLength > 256) return reply(400, 'Solicitud inválida.');
  let raw: { code?: unknown };
  try {
    const body = await req.text();
    if (body.length > 256) return reply(400, 'Solicitud inválida.');
    raw = JSON.parse(body);
  } catch { return reply(400, 'Solicitud inválida.'); }
  const code = raw && typeof raw.code === 'string' ? raw.code.trim() : '';
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(code)) return reply(403, 'Invitación inválida o vencida.');
  const hash = createHash('sha256').update(code, 'utf8').digest('hex');
  if (!timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(validHash, 'hex'))) {
    return reply(403, 'Invitación inválida o vencida.');
  }

  try {
    const db = createClient(dbUrl, dbKey, { auth: { persistSession: false, autoRefreshToken: false } });
    // One INSERT protected by the primary key: racing requests across instances
    // can never both pass. Burn the invitation even on downstream failure.
    const { error } = await db.from('autocredito_demo_redemptions').insert({ invitation_sha256: hash });
    if (error?.code === '23505') return reply(409, 'La invitación ya fue utilizada.');
    if (error) return reply(503, 'No se pudo habilitar la prueba. Contactá a Areté.');
    const url = new URL('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url');
    url.searchParams.set('agent_id', agent);
    // Provider explicitly documents that this makes conversation_signature non-reusable.
    url.searchParams.set('include_conversation_id', 'true');
    const response = await fetch(url, {
      headers: { 'xi-api-key': key }, cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return reply(502, 'No se pudo habilitar la prueba. Contactá a Areté.');
    const data: { signed_url?: string } = await response.json();
    const signed = new URL(data.signed_url ?? '');
    if (signed.protocol !== 'wss:' || signed.hostname !== 'api.elevenlabs.io' ||
        !signed.searchParams.get('conversation_signature')) {
      return reply(502, 'No se pudo habilitar la prueba. Contactá a Areté.');
    }
    return NextResponse.json({ signedUrl: signed.toString() }, { headers });
  } catch {
    return reply(503, 'No se pudo habilitar la prueba. Contactá a Areté.');
  }
}
