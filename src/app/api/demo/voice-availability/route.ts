import { NextResponse } from 'next/server';
import { otherVoiceDemosEnabled } from '@/lib/other-voice-demos';
export const dynamic = 'force-dynamic';
export async function GET() {
  return NextResponse.json({ enabled: otherVoiceDemosEnabled() }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
}
