// Server-only feature gate: absent, misspelled or false means unavailable.
export function otherVoiceDemosEnabled(env: Record<string, string | undefined> = process.env) {
  return env.ARETE_OTHER_VOICE_DEMOS_ENABLED === 'true';
}
