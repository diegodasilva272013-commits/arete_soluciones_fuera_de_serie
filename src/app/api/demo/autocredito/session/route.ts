import 'server-only';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store, max-age=0', 'Referrer-Policy': 'no-referrer' };
const reply = (status: number, error: string) => NextResponse.json({ error }, { status, headers });
const bucketId = 'autocredito-demo-invites';

function duplicate(error: unknown) {
  const e = error as { statusCode?: string | number; status?: string | number; message?: string } | null;
  return !!e && (String(e.statusCode ?? e.status) === '409' || /^(The resource already exists|Duplicate)$/i.test(e.message ?? ''));
}

async function createOneTimeSignedUrl(key: string, agent: string) {
  const url = new URL('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url');
  url.searchParams.set('agent_id', agent);
  url.searchParams.set('include_conversation_id', 'true');
  const res = await fetch(url, { headers: { 'xi-api-key': key }, cache: 'no-store', signal: AbortSignal.timeout(10000) });
  if (!res.ok) return null;
  const data: { signed_url?: string } = await res.json();
  const signed = new URL(data.signed_url ?? '');
  if (signed.protocol !== 'wss:' || signed.hostname !== 'api.elevenlabs.io' ||
      !signed.searchParams.get('conversation_signature') || signed.searchParams.get('agent_id') !== agent) return null;
  return signed.toString();
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin || ![new URL(req.url).origin, 'https://aretesoluciones.space', 'https://www.aretesoluciones.space'].includes(origin)) {
    return reply(403, 'Acceso no autorizado.');
  }
  const validHash = process.env.AUTOCREDITO_INVITE_SHA256;
  const expires = Date.parse(process.env.AUTOCREDITO_INVITE_EXPIRES_AT ?? '');
  const dbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const dbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const enabled = process.env.AUTOCREDITO_DEMO_ENABLED === 'true';
  const setup = process.env.AUTOCREDITO_DEMO_SETUP === 'true' && !enabled;
  if (!dbUrl || !dbKey || !validHash || !/^[a-f0-9]{64}$/.test(validHash) ||
      !Number.isFinite(expires) || (!enabled && !setup)) {
    return reply(503, 'La demo privada todavía no está habilitada.');
  }
  if (Date.now() >= expires) return reply(403, 'Invitación inválida o vencida.');
  if (!req.headers.get('content-type')?.startsWith('application/json')) return reply(415, 'Solicitud inválida.');
  if (Number(req.headers.get('content-length') ?? 0) > 256) return reply(400, 'Solicitud inválida.');
  let raw: { code?: unknown; probe?: unknown };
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
    // Isolated operator-only setup mode, unreachable once the demo is enabled.
    // The valid invitation is required, but never redeemed by this branch.
    const checking = raw.probe === true;
    if (checking && setup) {
      const found = await db.storage.getBucket(bucketId);
      if (!found.data) {
        const created = await db.storage.createBucket(bucketId, {
          public: false, fileSizeLimit: 1024, allowedMimeTypes: ['application/json'],
        });
        if (created.error && !duplicate(created.error)) return reply(503, 'No se pudo preparar el almacenamiento privado.');
      }
      const verified = await db.storage.getBucket(bucketId);
      if (verified.error || verified.data?.public !== false) return reply(503, 'Almacenamiento no verificado.');
      const testPath = 'qa/' + randomUUID() + '.json';
      const storage = db.storage.from(bucketId);
      const upload = () => storage.upload(testPath, new Blob(['{"qa":true}'], { type: 'application/json' }), { upsert: false });
      const results = await Promise.all([upload(), upload()]);
      const success = results.filter(r => !r.error).length;
      const rejected = results.filter(r => duplicate(r.error)).length;
      let publicReadBlocked = false;
      if (success === 1) {
        try {
          const publicUrl = storage.getPublicUrl(testPath).data.publicUrl;
          const publicResult = await fetch(publicUrl, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
          publicReadBlocked = [400, 401, 403, 404].includes(publicResult.status);
        } catch { /* unknown outcome is a failed privacy check */ }
      }
      const cleaned = success > 0 ? await storage.remove([testPath]) : { error: null };
      if (success !== 1 || rejected !== 1 || !publicReadBlocked || cleaned.error) return reply(503, 'No se verificó el canje exclusivo.');
      // QA verifies the dedicated credential by minting a single-use signature
      // and discarding it. No WebSocket, microphone, model invocation or redemption.
      const qaKey = process.env.AUTOCREDITO_ELEVENLABS_API_KEY;
      const qaAgent = process.env.AUTOCREDITO_AGENT_ID;
      const providerReady = !!qaKey && !!qaAgent && !!(await createOneTimeSignedUrl(qaKey, qaAgent));
      if (!providerReady) return reply(503, 'La clave de voz dedicada no pudo autorizar la prueba.');
      return NextResponse.json({ privateBucket: true, publicReadBlocked, success, duplicate: rejected, syntheticTestRemoved: true, providerReady: true }, { headers });
    }
    if (!enabled || checking) return reply(503, 'La demo privada todavía no está habilitada.');
    const key = process.env.AUTOCREDITO_ELEVENLABS_API_KEY;
    const agent = process.env.AUTOCREDITO_AGENT_ID;
    if (!key || !agent) return reply(503, 'La demo privada todavía no está habilitada.');
    const verified = await db.storage.getBucket(bucketId);
    if (verified.error || verified.data?.public !== false) return reply(503, 'Almacenamiento no verificado.');

    // Supabase Storage enforces a unique (bucket_id, name). A single upload
    // with upsert=false is atomic across Vercel instances; never overwrite.
    const { error } = await db.storage.from(bucketId).upload(
      'redeemed/' + hash + '.json',
      new Blob(['{"redeemed":true}'], { type: 'application/json' }),
      { upsert: false },
    );
    if (duplicate(error)) return reply(409, 'La invitación ya fue utilizada.');
    if (error) return reply(503, 'No se pudo habilitar la prueba. Contactá a Areté.');

    const signedUrl = await createOneTimeSignedUrl(key, agent);
    if (!signedUrl) return reply(502, 'No se pudo habilitar la prueba. Contactá a Areté.');
    return NextResponse.json({ signedUrl }, { headers });
  } catch {
    return reply(503, 'No se pudo habilitar la prueba. Contactá a Areté.');
  }
}
