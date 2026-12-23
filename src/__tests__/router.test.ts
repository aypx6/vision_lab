import { describe, expect, it } from 'vitest';
import { buildPath, parsePath } from '../hooks/useRouter';

describe('URL router', () => {
  it('parses home and unit module routes cleanly', () => {
    expect(parsePath('/')).toEqual({ page: 'home' });
    expect(parsePath('/home')).toEqual({ page: 'home' });
    expect(parsePath('/unknown')).toEqual({ page: 'home' });
    expect(parsePath('/unit-1')).toEqual({ page: 'unit', unitId: 'unit1', tab: 'learn' });
    expect(parsePath('/unit-3/lab')).toEqual({ page: 'unit', unitId: 'unit3', tab: 'lab' });
    expect(parsePath('/unit-5/challenge/')).toEqual({
      page: 'unit',
      unitId: 'unit5',
      tab: 'challenge',
    });
    expect(parsePath('/unit-2/invalid')).toEqual({ page: 'unit', unitId: 'unit2', tab: 'learn' });
    expect(parsePath('/unit-3/topic/canny')).toEqual({
      page: 'topic',
      unitId: 'unit3',
      topicSlug: 'canny',
    });
    expect(parsePath('/unit-3/topic/nonexistent')).toEqual({
      page: 'unit',
      unitId: 'unit3',
      tab: 'learn',
    });
  });

  it('builds canonical shareable URLs', () => {
    expect(buildPath({ page: 'home' })).toBe('/');
    expect(buildPath({ page: 'unit', unitId: 'unit4', tab: 'challenge' })).toBe('/unit-4/challenge');
    expect(buildPath({ page: 'topic', unitId: 'unit1', topicSlug: 'hsv' })).toBe('/unit-1/topic/hsv');
  });
});
