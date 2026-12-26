import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { normalizeHandle } from './profileData.js';

// A single document per canonical name serializes registration and renaming.
export function claimProfile(db, uid, profile, {createOnly = false} = {}) {
  const username = normalizeHandle(profile.handle);
  const owner = doc(db, 'profiles', uid);
  const claim = doc(db, 'usernames', username);
  return runTransaction(db, async transaction => {
    const current = await transaction.get(owner);
    // A retry or another tab must never reset an already completed profile.
    if (createOnly && current.exists()) return;
    if (createOnly && (await transaction.get(doc(db,'users',uid))).exists()) return;
    const requested = await transaction.get(claim);
    if (requested.exists() && requested.data().uid !== uid) {
      throw Object.assign(new Error('That username is taken. Choose a different one.'), { code:'profile/taken' });
    }
    const old = current.data()?.username;
    if (old && old !== username) transaction.delete(doc(db,'usernames',old));
    if (!requested.exists()) transaction.set(claim,{uid});
    const { name, bio, location, links, avatar, cover } = profile;
    transaction.set(owner, {
      displayName:name, username, bio, location, links, avatar, cover, updatedAt:serverTimestamp(),
    });
  });
}
