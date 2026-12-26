import { useEffect, useState } from 'react';
import { day, postFields, presentPost } from './postData';

export default function useFeed({user, page, key, me, claimed, saved, comments}) {
  const uid = user?.uid;
  const [records,setRecords] = useState([]);
  const [authors,setAuthors] = useState({});
  const [status,setStatus] = useState('loading');
  const [refresh,setRefresh] = useState(0);
  const [count,setCount] = useState(24);
  const [more,setMore] = useState(false);
  const [now,setNow] = useState(Date.now);
  const scope = ['profile','creator','post','saved'].includes(page) ? page : 'feed';
  const target = ['creator','post'].includes(scope) ? key : '';
  const related = JSON.stringify(scope === 'profile' ? [...new Set([...saved,...Object.keys(comments)])]
    : scope === 'saved' ? saved : []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()),60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    let stop;
    setStatus('loading');
    setRecords([]);
    setMore(false);
    const fail = () => { if (active) setStatus('error'); };
    function update(rows,hasMore = false) {
      if (!active) return;
      setRecords(rows);
      setMore(hasMore);
      setNow(Date.now());
      setStatus('ready');
    }
    if (uid) {
      import('./liveFeed').then(({subscribe}) => {
        if (!active) return;
        stop = subscribe({page:scope,key:target,uid,count,related:JSON.parse(related)},update,person => {
          if (active) setAuthors(all => ({...all,[person.id]:person}));
        },fail);
      }).catch(fail);
    }
    return () => { active = false; stop?.(); };
  },[uid,scope,target,count,refresh,related]);

  async function publish(input) {
    const fields = postFields(input);
    if (!claimed) throw new Error('Save your profile to reserve a username before posting.');
    if (!navigator.onLine) throw new Error('Reconnect to publish your post.');
    const live = await import('./liveFeed');
    await live.publish(uid,fields);
  }

  async function remove(id) {
    const live = await import('./liveFeed');
    await live.remove(id);
  }

  const author = id => id === 'me' ? me : authors[id];
  const visible = records.map(row => presentPost(row,uid,now)).filter(post => author(post.author));
  const stories = visible.filter(post => post.story && now - post.createdAt < day)
    .map(post => ({...author(post.author),story:post.image,caption:post.text,postId:post.id}));
  const feed = visible.filter(post => !post.story);
  return { feed, stories, author, people:Object.values(authors),
    publish,remove,feedStatus:status, retryFeed:() => setRefresh(i => i + 1),
    more, loadMore:() => setCount(n => n+24) };
}
