import { openDB } from 'idb';
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { noticeTexts, REMINDER_SYNC, showReminder } from './app/notice';
import { DB_NAME, type FeelTunerDB } from './data/db';
import { claimDue } from './data/reminder';

/** The parts of the service worker scope this file uses (the page's DOM typings stay in force). */
interface WorkerScope {
  __WB_MANIFEST: { url: string; revision: string | null }[];
  registration: { scope: string; showNotification(title: string, options: object): Promise<void> };
  clients: {
    matchAll(options: object): Promise<{ url: string; focus(): Promise<unknown>; navigate(url: string): Promise<unknown> }[]>;
    openWindow(url: string): Promise<unknown>;
  };
  skipWaiting(): Promise<void>;
  addEventListener(type: string, listener: (event: never) => void): void;
}
interface Waitable {
  waitUntil(promise: Promise<unknown>): void;
}
interface PushLike extends Waitable {
  data: { json(): unknown } | null;
}
interface ClickLike extends Waitable {
  notification: { close(): void; data?: { route?: string } };
}
interface PeriodicSyncLike extends Waitable {
  tag: string;
}

/** Shadows the page's `self` type; the build looks for the literal `self.__WB_MANIFEST`. */
declare const self: WorkerScope;

void self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')));
// The AI worker and its runtime are fetched only after the opt-in and then kept, so the model also works offline.
registerRoute(({ url }) => /\/assets\/(worker-|ort-wasm)/.test(url.pathname), new CacheFirst({ cacheName: 'feeltuner-ai' }));

// A language catalog is fetched when its language is first used and then kept; its hashed name versions it with the build.
registerRoute(({ url }) => /\/assets\/[^/]+\.json$/.test(url.pathname), new CacheFirst({ cacheName: 'feeltuner-locales' }));

const EVENTS = ['state', 'talk', 'answer', 'boundary', 'help'] as const;
type PushKind = (typeof EVENTS)[number];

/** The pushed payload is only an event kind and the sender's device id; the name comes from this device. */
function readPayload(raw: unknown): { event: PushKind; from: string } | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { event, from } = raw as Record<string, unknown>;
  return EVENTS.includes(event as PushKind) && typeof from === 'string' ? { event: event as PushKind, from } : null;
}

async function showPush(raw: unknown): Promise<void> {
  const payload = readPayload(raw);
  if (!payload) return;
  const db = await openDB<FeelTunerDB>(DB_NAME);
  const peer = (await db.getAll('peers')).find((p) => p.relay?.device === payload.from);
  const language = peer ? (await db.get('profiles', peer.profileId))?.language : undefined;
  db.close();
  const texts = noticeTexts(language);
  const body = peer ? (texts[`push.${payload.event}`] ?? '').replace('{name}', peer.name) : (texts['push.unknown'] ?? '');
  await self.registration.showNotification(texts['push.title'] ?? 'FeelTuner', {
    body,
    icon: new URL('icons/icon-192.png', self.registration.scope).href,
    tag: `feeltuner-${payload.event}-${peer?.id ?? payload.from}`,
    requireInteraction: payload.event === 'help',
  });
}

self.addEventListener('push', (event: PushLike) => {
  event.waitUntil(showPush(event.data?.json()).catch(() => undefined));
});

/** The gentle reminder when the browser wakes the worker (Periodic Background Sync, installed app only). */
async function remind(): Promise<void> {
  const db = await openDB<FeelTunerDB>(DB_NAME);
  const languages = await claimDue(db, Date.now()).finally(() => db.close());
  for (const language of languages) await showReminder(self.registration, language);
}

self.addEventListener('periodicsync', (event: PeriodicSyncLike) => {
  if (event.tag === REMINDER_SYNC) event.waitUntil(remind().catch(() => undefined));
});

self.addEventListener('notificationclick', (event: ClickLike) => {
  event.notification.close();
  const target = new URL(`#/${event.notification.data?.route ?? 'people'}`, self.registration.scope).href;
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (open) {
        await open.navigate(target);
        await open.focus();
      } else {
        await self.clients.openWindow(target);
      }
    })(),
  );
});
