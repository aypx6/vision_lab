import { useCallback, useEffect, useState } from 'react';
import { TOPICS, getTopicsForUnit } from '../data/topics';
import type { UnitId } from '../types/vision';
import type { RouteState } from './useRouter';

export interface ChallengeRecord {
  passed: boolean;
  bestLabel: string;
  updatedAt: number;
}

export interface LastCheckpoint {
  route: Exclude<RouteState, { page: 'home' }>;
  label: string;
  updatedAt: number;
}

interface ProgressState {
  challenges: Record<string, ChallengeRecord>;
  topicsRead: Record<string, boolean>; // key: `${unitId}:${slug}`
  lastCheckpoint: LastCheckpoint | null;
}

const STORAGE_KEY = 'visionlab.progress.v2';
const LEGACY_KEY = 'visionlab.progress.v1';

/** All tracked challenge IDs across Units 1–5. */
export const ALL_CHALLENGE_IDS = [
  'u1_washed',
  'u1_night',
  'u1_glare',
  'u2_shadow_doc',
  'u2_roi_mask',
  'u3_salt_pepper',
  'u3_canny_match',
  'u3_mystery_kernel',
  'u4_count_bench',
  'u4_count_crowded',
  'u5_iou_1',
  'u5_iou_2',
  'u5_iou_3',
] as const;

export type ChallengeKey = (typeof ALL_CHALLENGE_IDS)[number];

export const UNIT_CHALLENGE_KEYS: Record<UnitId, ChallengeKey[]> = {
  unit1: ['u1_washed', 'u1_night', 'u1_glare'],
  unit2: ['u2_shadow_doc', 'u2_roi_mask'],
  unit3: ['u3_salt_pepper', 'u3_canny_match', 'u3_mystery_kernel'],
  unit4: ['u4_count_bench', 'u4_count_crowded'],
  unit5: ['u5_iou_1', 'u5_iou_2', 'u5_iou_3'],
};

export function topicKey(unitId: UnitId, slug: string): string {
  return `${unitId}:${slug}`;
}

function readStore(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProgressState>;
      return {
        challenges: parsed.challenges && typeof parsed.challenges === 'object' ? parsed.challenges : {},
        topicsRead: parsed.topicsRead && typeof parsed.topicsRead === 'object' ? parsed.topicsRead : {},
        lastCheckpoint: parsed.lastCheckpoint ?? null,
      };
    }
    // Seamlessly migrate v1 challenge-only progress if present
    const legacyRaw = localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Record<string, ChallengeRecord>;
      return { challenges: legacy ?? {}, topicsRead: {}, lastCheckpoint: null };
    }
  } catch {
    // Ignore corrupt localStorage
  }
  return { challenges: {}, topicsRead: {}, lastCheckpoint: null };
}

type Listener = (state: ProgressState) => void;
let memoryState: ProgressState = readStore();
const listeners = new Set<Listener>();

function persistAndEmit(next: ProgressState) {
  memoryState = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
  } catch {
    // Ignore quota errors
  }
  for (const l of listeners) l(memoryState);
}

export function recordChallengePass(key: ChallengeKey, bestLabel: string): void {
  const prev = memoryState.challenges[key];
  if (prev?.passed && prev.bestLabel === bestLabel) return;
  persistAndEmit({
    ...memoryState,
    challenges: {
      ...memoryState.challenges,
      [key]: { passed: true, bestLabel, updatedAt: Date.now() },
    },
  });
}

export function toggleTopicRead(unitId: UnitId, slug: string, read?: boolean): boolean {
  const k = topicKey(unitId, slug);
  const nextVal = read !== undefined ? read : !memoryState.topicsRead[k];
  const nextTopics = { ...memoryState.topicsRead };
  if (nextVal) nextTopics[k] = true;
  else delete nextTopics[k];
  persistAndEmit({ ...memoryState, topicsRead: nextTopics });
  return nextVal;
}

export function saveLastCheckpoint(
  route: Exclude<RouteState, { page: 'home' }>,
  label: string,
): void {
  const prev = memoryState.lastCheckpoint;
  if (prev && prev.label === label && JSON.stringify(prev.route) === JSON.stringify(route)) {
    return;
  }
  persistAndEmit({
    ...memoryState,
    lastCheckpoint: { route, label, updatedAt: Date.now() },
  });
}

export function resetAllProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Ignore
  }
  persistAndEmit({ challenges: {}, topicsRead: {}, lastCheckpoint: null });
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(memoryState);

  useEffect(() => {
    listeners.add(setState);
    return () => {
      listeners.delete(setState);
    };
  }, []);

  const totalChallenges = ALL_CHALLENGE_IDS.length;
  const completedChallenges = ALL_CHALLENGE_IDS.filter((k) => state.challenges[k]?.passed).length;

  const totalTopics = TOPICS.length;
  const completedTopics = TOPICS.filter((t) => state.topicsRead[topicKey(t.unitId, t.slug)]).length;

  const totalCheckpoints = totalChallenges + totalTopics;
  const completedCheckpoints = completedChallenges + completedTopics;

  const getUnitStats = useCallback(
    (unit: UnitId) => {
      const keys = UNIT_CHALLENGE_KEYS[unit];
      const done = keys.filter((k) => state.challenges[k]?.passed).length;
      const unitTopics = getTopicsForUnit(unit);
      const topicsDone = unitTopics.filter((t) => state.topicsRead[topicKey(t.unitId, t.slug)]).length;
      return {
        done,
        total: keys.length,
        topicsDone,
        topicsTotal: unitTopics.length,
        allDone: done + topicsDone === keys.length + unitTopics.length,
      };
    },
    [state],
  );

  const isTopicRead = useCallback(
    (unitId: UnitId, slug: string) => Boolean(state.topicsRead[topicKey(unitId, slug)]),
    [state.topicsRead],
  );

  return {
    map: state.challenges,
    topicsRead: state.topicsRead,
    lastCheckpoint: state.lastCheckpoint,
    completed: completedChallenges,
    total: totalChallenges,
    completedTopics,
    totalTopics,
    completedCheckpoints,
    totalCheckpoints,
    percent: Math.round((completedCheckpoints / totalCheckpoints) * 100),
    getUnitStats,
    isTopicRead,
    recordPass: recordChallengePass,
    toggleTopicRead,
    resetAll: resetAllProgress,
  };
}
