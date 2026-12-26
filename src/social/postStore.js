import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { extractTags } from './postData.js';

export function publishPost(db, uid, fields) {
  const ref = doc(collection(db,'posts'));
  return setDoc(ref,{...fields,uid,createdAt:serverTimestamp()}).then(() => ref.id);
}

export function deletePost(db,id) {
  return deleteDoc(doc(db,'posts',id));
}

function readPost(snapshot) {
  const data = snapshot.data({serverTimestamps:'estimate'});
  if (typeof data.createdAt?.toMillis !== 'function' || typeof data.text !== 'string' ||
      typeof data.uid !== 'string' || !data.uid || data.uid.includes('/')) return null;
  return {...data, tags:extractTags(data.text), id:snapshot.id, createdAt:data.createdAt.toMillis()};
}

export function watchPosts(db, options, update, fail) {
  const {id,author,count} = options;
  if (id) return onSnapshot(doc(db,'posts',id), snap => update(snap.exists() ? [readPost(snap)].filter(Boolean) : [],false), fail);
  const ref = collection(db,'posts');
  const source = author ? query(ref,where('uid','==',author)) : query(ref,orderBy('createdAt','desc'),limit(count));
  return onSnapshot(source, snapshot => {
    const posts = snapshot.docs.map(readPost).filter(Boolean).sort((a,b) => b.createdAt - a.createdAt);
    update(posts,!author && snapshot.size === count);
  },fail);
}
