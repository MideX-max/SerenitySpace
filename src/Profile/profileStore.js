import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore';
import { db } from '../firestore';
import { claimProfile } from './claims';

export function watchProfile(uid, update, fail) {
  let generation = 0;
  const stop = onSnapshot(doc(db, 'profiles', uid), {includeMetadataChanges:true}, async snapshot => {
    const version = ++generation;
    if (snapshot.metadata.hasPendingWrites) return;
    if (snapshot.exists() && !snapshot.data().pending) return update(snapshot.data(), true);
    // Legacy users must confirm their public fields before publishing.
    try {
      if (snapshot.metadata.fromCache) return;
      const legacy = await getDocFromServer(doc(db, 'users', uid));
      if (version === generation) update(legacy.data() ?? snapshot.data(), false);
    } catch {
      if (version === generation) fail();
    }
  }, fail);
  return () => { generation++; stop(); };
}

export function writeProfile(uid, profile) {
  return claimProfile(db, uid, profile);
}
