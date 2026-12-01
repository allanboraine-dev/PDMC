'use client';

import { useCallback, useEffect, useState } from 'react';
import { get, set, del, keys } from 'idb-keyval';
import { OfflineIncidentDraft } from '@/lib/types';
import { createIncident } from '@/lib/demo-store';

const IDB_PREFIX = 'nc_pdmc_offline_';

export function useOfflineQueue() {
  const [queue, setQueue] = useState<OfflineIncidentDraft[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // Load queue from IndexedDB
  const loadQueue = useCallback(async () => {
    try {
      const allKeys = await keys();
      const offlineKeys = allKeys.filter(
        (k) => typeof k === 'string' && k.startsWith(IDB_PREFIX)
      );
      const items: OfflineIncidentDraft[] = [];
      for (const k of offlineKeys) {
        const val = await get<OfflineIncidentDraft>(k);
        if (val) items.push(val);
      }
      items.sort(
        (a, b) => new Date(a.queued_at).getTime() - new Date(b.queued_at).getTime()
      );
      setQueue(items);
    } catch {
      // IndexedDB unavailable — keep empty queue
    }
  }, []);

  useEffect(() => {
    loadQueue();
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [loadQueue]);

  const enqueue = useCallback(
    async (draft: OfflineIncidentDraft) => {
      const key = `${IDB_PREFIX}${draft.localId}`;
      await set(key, draft);
      await loadQueue();
    },
    [loadQueue]
  );

  const removeFromQueue = useCallback(
    async (localId: string) => {
      const key = `${IDB_PREFIX}${localId}`;
      await del(key);
      await loadQueue();
    },
    [loadQueue]
  );

  const syncAll = useCallback(async () => {
    if (isSyncing || queue.length === 0) return;
    setIsSyncing(true);
    let syncedCount = 0;

    for (const draft of queue) {
      try {
        await createIncident({
          reference_code: draft.reference_code,
          title: draft.title,
          hazard_type: draft.hazard_type,
          severity: draft.severity,
          status: 'REPORTED',
          district_id: draft.district_id,
          district_name: undefined,
          municipality: draft.municipality,
          ward: draft.ward,
          latitude: draft.latitude,
          longitude: draft.longitude,
          affected_households: draft.affected_households,
          displaced_persons: draft.displaced_persons,
          fatalities: draft.fatalities,
          injuries: draft.injuries,
          estimated_damage_zar: draft.estimated_damage_zar,
          description: draft.description,
          evidence_urls: draft.evidence_urls,
          reporter_name: draft.reporter_name,
          is_offline_synced: true,
        });
        await del(`${IDB_PREFIX}${draft.localId}`);
        syncedCount++;
      } catch {
        // Keep in queue for next attempt
      }
    }

    await loadQueue();
    setIsSyncing(false);
    return syncedCount;
  }, [isSyncing, queue, loadQueue]);

  return {
    queue,
    queueCount: queue.length,
    isOnline,
    isSyncing,
    enqueue,
    removeFromQueue,
    syncAll,
  };
}
