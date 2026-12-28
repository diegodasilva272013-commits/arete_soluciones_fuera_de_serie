import { describe, expect, it } from 'vitest';
import { otherVoiceDemosEnabled } from './other-voice-demos';
describe('Areté voice demo gate', () => {
  it('fails closed unless the server explicitly enables it', () => {
    expect(otherVoiceDemosEnabled({})).toBe(false);
    expect(otherVoiceDemosEnabled({ARETE_OTHER_VOICE_DEMOS_ENABLED:'false'})).toBe(false);
    expect(otherVoiceDemosEnabled({ARETE_OTHER_VOICE_DEMOS_ENABLED:'TRUE'})).toBe(false);
    expect(otherVoiceDemosEnabled({ARETE_OTHER_VOICE_DEMOS_ENABLED:'true'})).toBe(true);
  });
});
