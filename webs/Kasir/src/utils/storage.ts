import { createSeedDatabase } from '../data/seedData';
import { PRODUCT_PHOTO_BY_ID } from '../components/ProductThumbnail';
import type { PosDatabase } from '../types';

const STORAGE_KEY = 'warungkita_pos_db_v1';
const CHANNEL_NAME = 'warungkita_pos_realtime_sync';
const LEGACY_PRODUCT_PHOTOS = new Set([
  '/src/assets/images/prod_mie_goreng_1798411542496.jpg',
  './images/prod_mie_goreng_1798411542496.jpg',
]);

function normalizeProductImageUrl(productId: string, imageUrl?: string): string | undefined {
  if (!imageUrl || LEGACY_PRODUCT_PHOTOS.has(imageUrl)) {
    return PRODUCT_PHOTO_BY_ID[productId];
  }
  if (imageUrl.startsWith('/src/assets/images/')) {
    return PRODUCT_PHOTO_BY_ID[productId] || imageUrl.replace('/src/assets/images/', './images/');
  }
  return imageUrl;
}

export function loadDatabase(): PosDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      saveDatabase(seed, false);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<PosDatabase>;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.employees)) {
      const seed = createSeedDatabase();
      saveDatabase(seed, false);
      return seed;
    }
    const fallback = createSeedDatabase();
    const rawTxs = Array.isArray(parsed.transactions) ? parsed.transactions : [];
    const seededTxs = rawTxs.filter((tx) => tx.id.startsWith('tx-seed-'));
    const allSeedSameHour =
      seededTxs.length >= 2 &&
      new Set(seededTxs.map((tx) => new Date(tx.createdAt).getHours())).size === 1;
    const fallbackTxById = new Map(fallback.transactions.map((tx) => [tx.id, tx]));
    const normalizedSeedTxs = allSeedSameHour
      ? rawTxs.map((tx) => {
          const seedRef = fallbackTxById.get(tx.id);
          if (!seedRef) return tx;
          const orig = new Date(tx.createdAt);
          const ref = new Date(seedRef.createdAt);
          orig.setHours(ref.getHours(), ref.getMinutes(), 0, 0);
          return { ...tx, createdAt: orig.toISOString() };
        })
      : rawTxs;
    const existingIds = new Set(normalizedSeedTxs.map((tx) => tx.id));
    const missingEveningSeeds = fallback.transactions.filter(
      (tx) =>
        ['tx-seed-7', 'tx-seed-8', 'tx-seed-9', 'tx-seed-10'].includes(tx.id) &&
        !existingIds.has(tx.id)
    );
    const referenceSeedDate = normalizedSeedTxs.find((tx) => tx.id.startsWith('tx-seed-'))?.createdAt;
    const appendedEveningSeeds = missingEveningSeeds.map((seedTx) => {
      if (!referenceSeedDate) return seedTx;
      const baseDate = new Date(referenceSeedDate);
      const refTime = new Date(seedTx.createdAt);
      baseDate.setHours(refTime.getHours(), refTime.getMinutes(), 0, 0);
      return { ...seedTx, createdAt: baseDate.toISOString() };
    });
    const transactions =
      appendedEveningSeeds.length > 0
        ? [...normalizedSeedTxs, ...appendedEveningSeeds]
        : normalizedSeedTxs;
    return {
      products: parsed.products.map((p) => {
        const nextImageUrl = normalizeProductImageUrl(p.id, p.imageUrl);
        return nextImageUrl === p.imageUrl ? p : { ...p, imageUrl: nextImageUrl };
      }),
      transactions,
      stockMovements: Array.isArray(parsed.stockMovements) ? parsed.stockMovements : [],
      employees: parsed.employees.length > 0 ? parsed.employees : fallback.employees,
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      activeEmployeeId: parsed.activeEmployeeId || (parsed.employees[0]?.id ?? fallback.activeEmployeeId),
      lastUpdatedAt: parsed.lastUpdatedAt || new Date().toISOString(),
    };
  } catch {
    return createSeedDatabase();
  }
}

export function saveDatabase(db: PosDatabase, broadcast = true): void {
  const stamped: PosDatabase = {
    ...db,
    lastUpdatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
  } catch {
    // Storage quota fallback silently ignored to prevent app crash
  }
  if (broadcast && typeof BroadcastChannel !== 'undefined') {
    try {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'DB_UPDATED', lastUpdatedAt: stamped.lastUpdatedAt });
      ch.close();
    } catch {
      // BroadcastChannel unavailable in restricted contexts
    }
  }
}

export function subscribeRealtimeSync(onUpdate: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      onUpdate();
    }
  };
  window.addEventListener('storage', onStorage);

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data?.type === 'DB_UPDATED') {
          onUpdate();
        }
      };
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener('storage', onStorage);
    if (channel) {
      channel.close();
    }
  };
}
