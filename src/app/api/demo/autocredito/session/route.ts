import 'server-only';
import { createHash, createCipheriv, createDecipheriv, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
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

class ProviderIssue extends Error {
  readonly status: number;
  readonly detailStatus: string;
  readonly shape: Record<string, boolean> | undefined;
  constructor(status: number, detailStatus: string, shape?: Record<string, boolean>) {
    super('Provider authorization failed'); this.status = status; this.detailStatus = detailStatus; this.shape = shape;
  }
}
function signaturePresent(url: URL) {
  // Both query spellings are documented by the official WebSocket/auth guides.
  return !!(url.searchParams.get('conversation_signature') || url.searchParams.get('token'));
}
async function createOneTimeSignedUrl(key: string, agent: string) {
  const url = new URL('https://api.elevenlabs.io/v1/convai/conversation/get-signed-url');
  url.searchParams.set('agent_id', agent);
  url.searchParams.set('include_conversation_id', 'true');
  const res = await fetch(url, { headers: { 'xi-api-key': key }, cache: 'no-store', signal: AbortSignal.timeout(10000) });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const candidate = data?.detail?.status ?? data?.detail?.code;
    const detailStatus = typeof candidate === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(candidate) ? candidate : 'unknown';
    throw new ProviderIssue(res.status, detailStatus);
  }
  let signed: URL;
  try { signed = new URL(data?.signed_url ?? ''); } catch { throw new ProviderIssue(res.status, 'invalid_signed_url'); }
  const shape = {
    protocolOk: signed.protocol === 'wss:',
    hostOk: signed.hostname === 'api.elevenlabs.io',
    pathOk: signed.pathname === '/v1/convai/conversation',
    agentOk: signed.searchParams.get('agent_id') === agent,
    signatureOk: signaturePresent(signed),
  };
  if (Object.values(shape).some(x => !x)) throw new ProviderIssue(res.status, 'unexpected_signed_url_shape', shape);
  return signed.toString();
}

const capsuleAad = Buffer.from('autocredito-invitation-v1');
const capsulePrefix = 'AC1.';
function capsuleKey() {
  const encoded = process.env.AUTOCREDITO_FALLBACK_SECRET ?? '';
  if (!/^[A-Za-z0-9_-]{43}$/.test(encoded)) return null;
  const secret = Buffer.from(encoded, 'base64url');
  return secret.length === 32 ? secret : null;
}
function sealCapsule(secret: Buffer, signedUrl: string, agent: string, expiresAt: number) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secret, iv);
  cipher.setAAD(capsuleAad);
  const body = Buffer.concat([cipher.update(JSON.stringify({ signedUrl, agent, expiresAt }), 'utf8'), cipher.final()]);
  return capsulePrefix + Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
}
function unsealCapsule(secret: Buffer, code: string, agent: string) {
  if (!/^AC1\.[A-Za-z0-9_-]{40,4000}$/.test(code)) return null;
  try {
    const buf = Buffer.from(code.slice(capsulePrefix.length), 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', secret, buf.subarray(0, 12));
    decipher.setAAD(capsuleAad);
    decipher.setAuthTag(buf.subarray(12, 28));
    const p = JSON.parse(Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8'));
    if (p.agent !== agent || !Number.isFinite(p.expiresAt) || Date.now() >= p.expiresAt ||
        typeof p.signedUrl !== 'string') return null;
    const url = new URL(p.signedUrl);
    if (url.protocol !== 'wss:' || url.hostname !== 'api.elevenlabs.io' ||
        url.pathname !== '/v1/convai/conversation' || url.searchParams.get('agent_id') !== agent ||
        !signaturePresent(url)) return null;
    return url.toString();
  } catch { return null; }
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
  const fallback = process.env.AUTOCREDITO_FALLBACK_ENABLED === 'true' && !enabled;
  const setup = process.env.AUTOCREDITO_DEMO_SETUP === 'true' && !enabled && !fallback;
  if (!validHash || !/^[a-f0-9]{64}$/.test(validHash) || !Number.isFinite(expires) ||
      (!enabled && !setup && !fallback) || (!fallback && (!dbUrl || !dbKey))) {
    return reply(503, 'La demo privada todavía no está habilitada.');
  }
  if (Date.now() >= expires) return reply(403, 'Invitación inválida o vencida.');
  if (!req.headers.get('content-type')?.startsWith('application/json')) return reply(415, 'Solicitud inválida.');
  if (Number(req.headers.get('content-length') ?? 0) > 5000) return reply(400, 'Solicitud inválida.');
  let raw: { code?: unknown; probe?: unknown; action?: unknown; expectedSuffix?: unknown; expectedLength?: unknown; signedUrl?: unknown; issuedAt?: unknown };
  try {
    const body = await req.text();
    if (body.length > 5000) return reply(400, 'Solicitud inválida.');
    raw = JSON.parse(body);
  } catch { return reply(400, 'Solicitud inválida.'); }
  const code = raw && typeof raw.code === 'string' ? raw.code.trim() : '';
  if (fallback) {
    const secret = capsuleKey();
    const agent = process.env.AUTOCREDITO_AGENT_ID;
    const key = process.env.AUTOCREDITO_ELEVENLABS_API_KEY;
    if (!secret || !agent) return reply(503, 'La demo privada todavía no está habilitada.');
    // Only the private operator code stored as a hash may mint a signature.
    // A recipient capsule never takes this branch and never generates another URL.
    if (raw?.action === 'mint' || raw?.action === 'seal') {
      if (!/^[A-Za-z0-9_-]{32,64}$/.test(code) ||
          !timingSafeEqual(createHash('sha256').update(code).digest(), Buffer.from(validHash, 'hex'))) {
        return reply(403, 'Acceso no autorizado.');
      }
      // The operator can seal an already-issued provider URL from a
      // separately authorized local issuance. Only the signed capability,
      // not the issuing API key, ever crosses this authenticated endpoint.
      if (raw.action === 'seal') {
        try {
          const now = Date.now();
          const issued = typeof raw.issuedAt === 'number' ? raw.issuedAt : NaN;
          if (!Number.isFinite(issued) || issued > now + 10000 || now - issued > 120000 ||
              typeof raw.signedUrl !== 'string' || raw.signedUrl.length > 3000) {
            return reply(403, 'Firma de operador inválida o vencida.');
          }
          const url = new URL(raw.signedUrl);
          if (url.protocol !== 'wss:' || url.hostname !== 'api.elevenlabs.io' ||
              url.pathname !== '/v1/convai/conversation' || url.searchParams.get('agent_id') !== agent ||
              !signaturePresent(url) || !url.searchParams.get('conversation_id')) {
            return reply(403, 'Firma de operador inválida o vencida.');
          }
          const expiry = Math.min(issued + 14 * 60000, now + 14 * 60000, expires);
          if (expiry < now + 30000) return reply(403, 'Invitación inválida o vencida.');
          return NextResponse.json({ code: sealCapsule(secret, url.toString(), agent, expiry), expiresAt: new Date(expiry).toISOString() }, { headers });
        } catch { return reply(403, 'Firma de operador inválida o vencida.'); }
      }
      if (!key) return reply(503, 'La demo privada todavía no está habilitada.');
      try {
        const expiry = Math.min(Date.now() + 14 * 60000, expires);
        if (expiry < Date.now() + 30000) return reply(403, 'Invitación inválida o vencida.');
        const signedUrl = await createOneTimeSignedUrl(key, agent);
        if (!signedUrl) return reply(502, 'El proveedor no autorizó la prueba.');
        return NextResponse.json({ code: sealCapsule(secret, signedUrl, agent, expiry), expiresAt: new Date(expiry).toISOString() }, { headers });
      } catch (e) {
        // Only the authenticated operator receives limited error category
        // and boolean fingerprint matches. Never return API key/URL/details text.
        const fingerprintMatches = typeof raw.expectedSuffix === 'string' && /^[a-zA-Z0-9]{4}$/.test(raw.expectedSuffix)
          ? key.endsWith(raw.expectedSuffix) : undefined;
        const lengthMatches = typeof raw.expectedLength === 'number' ? key.length === raw.expectedLength : undefined;
        if (e instanceof ProviderIssue) return NextResponse.json({
          error: 'El proveedor no autorizó la prueba.',
          diagnostic: { httpStatus: e.status, detailStatus: e.detailStatus, shape: e.shape, fingerprintMatches, lengthMatches },
        }, { status: 502, headers });
        return NextResponse.json({
          error: 'No se pudo preparar la invitación.',
          diagnostic: { detailStatus: 'network_or_internal', fingerprintMatches, lengthMatches },
        }, { status: 503, headers });
      }
    }
    if (raw?.action !== undefined || raw?.probe === true) return reply(403, 'Acceso no autorizado.');
    const signedUrl = unsealCapsule(secret, code, agent);
    if (!signedUrl) return reply(403, 'Invitación inválida o vencida.');
    // Authenticated encryption means the same capsule always yields exactly
    // the same provider-issued signed URL. The provider guarantees one use
    // via include_conversation_id=true. This branch never calls ElevenLabs.
    return NextResponse.json({ signedUrl }, { headers });
  }
  if (!/^[A-Za-z0-9_-]{32,64}$/.test(code)) return reply(403, 'Invitación inválida o vencida.');
  const hash = createHash('sha256').update(code, 'utf8').digest('hex');
  if (!timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(validHash, 'hex'))) {
    return reply(403, 'Invitación inválida o vencida.');
  }

  try {
    const db = createClient(dbUrl!, dbKey!, { auth: { persistSession: false, autoRefreshToken: false } });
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
