import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firestore';
import { accountProfile } from '../Profile/profileData';
import { watchPosts, publishPost, deletePost } from './postStore';

export function subscribe({page,key,uid,count,related}, update, setPerson, fail) {
  const watchers = new Map();
  const extra = new Map();
  const stops = [];
  let current = [];
  let more = false;
  let stopPosts;
  let stopLookup;

  function emit() {
    const all = new Map(extra);
    for (const post of current) all.set(post.id,post);
    update([...all.values()].sort((a,b) => b.createdAt - a.createdAt),more);
  }

  function author(id) {
    if (id === uid || watchers.has(id)) return;
    watchers.set(id,onSnapshot(doc(db,'profiles',id), snap => {
      if (snap.exists() && !snap.data().pending) setPerson({...accountProfile(null,snap.data()),id});
    }, fail));
  }
  function listen(options) {
    stopPosts?.();
    stopPosts = watchPosts(db,options,(posts,hasMore) => {
      posts.forEach(post => author(post.uid));
      current = posts;
      more = hasMore;
      emit();
    },fail);
  }

  // Session bookmarks and replies can point outside the latest feed or the owner's posts.
  for (const id of related) {
    stops.push(watchPosts(db,{id},([post]) => {
      if (post) {
        author(post.uid);
        extra.set(id,post);
      } else extra.delete(id);
      emit();
    },fail));
  }
  if (page === 'saved') {
    if (!related.length) emit();
  } else if (page === 'creator') {
    stopLookup = onSnapshot(doc(db,'usernames',key),snapshot => {
      if (!snapshot.exists()) { stopPosts?.(); update([],false); return; }
      const id = snapshot.data().uid;
      author(id);
      listen({author:id});
    },fail);
  } else if (page === 'profile') listen({author:uid});
  else if (page === 'post') listen({id:key});
  else listen({count});

  return () => {
    stopLookup?.();
    stopPosts?.();
    stops.forEach(stop => stop());
    watchers.forEach(stop => stop());
  };
}

export const publish = (uid,fields) => publishPost(db,uid,fields);
export const remove = id => deletePost(db,id);
