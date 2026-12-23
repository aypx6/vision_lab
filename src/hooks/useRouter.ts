import { useCallback, useEffect, useState } from 'react';
import { getModuleById, getModuleBySlug } from '../data/curriculum';
import { getTopicBySlug } from '../data/topics';
import { saveLastCheckpoint } from './useProgress';
import type { TabId, UnitId } from '../types/vision';

export type RouteState =
  | { page: 'home' }
  | { page: 'unit'; unitId: UnitId; tab: TabId }
  | { page: 'topic'; unitId: UnitId; topicSlug: string };

const VALID_TABS: TabId[] = ['learn', 'lab', 'challenge'];

export function parsePath(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/home') return { page: 'home' };

  const parts = clean.split('/').filter(Boolean);
  const mod = parts[0] ? getModuleBySlug(parts[0]) : undefined;
  if (!mod) return { page: 'home' };

  if (parts[1] === 'topic' && parts[2]) {
    const topic = getTopicBySlug(mod.id, parts[2]);
    if (topic) {
      return { page: 'topic', unitId: mod.id, topicSlug: topic.slug };
    }
    return { page: 'unit', unitId: mod.id, tab: 'learn' };
  }

  const rawTab = parts[1];
  const tab: TabId = VALID_TABS.includes(rawTab as TabId) ? (rawTab as TabId) : 'learn';
  return { page: 'unit', unitId: mod.id, tab };
}

export function buildPath(route: RouteState): string {
  if (route.page === 'home') return '/';
  const mod = getModuleById(route.unitId);
  if (route.page === 'topic') return `/${mod.slug}/topic/${route.topicSlug}`;
  return `/${mod.slug}/${route.tab}`;
}

function describeCheckpoint(route: Exclude<RouteState, { page: 'home' }>): string {
  const mod = getModuleById(route.unitId);
  if (route.page === 'topic') {
    const topic = getTopicBySlug(route.unitId, route.topicSlug);
    return `Unit ${mod.unitNumber} · ${topic?.title ?? route.topicSlug}`;
  }
  const tabLabel = route.tab === 'learn' ? 'Learn' : route.tab === 'lab' ? 'Lab' : 'Challenge';
  return `Unit ${mod.unitNumber}: ${mod.shortTitle} · ${tabLabel}`;
}

export function useRouter() {
  const [route, setRoute] = useState<RouteState>(() => parsePath(window.location.pathname));

  useEffect(() => {
    if (route.page !== 'home') {
      saveLastCheckpoint(route, describeCheckpoint(route));
    }
  }, [route]);

  useEffect(() => {
    const onPop = () => setRoute(parsePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((next: RouteState) => {
    const path = buildPath(next);
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return { route, navigate };
}
