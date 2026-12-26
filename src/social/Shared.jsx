import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { FiX, FiTrendingUp, FiCheck } from 'react-icons/fi';

export function Avatar({ person, size = 42 }) {
  return person.avatar
    ? <img className="ss-avatar" src={person.avatar} alt="" width={size} height={size} />
    : <span className="ss-avatar initials" style={{width:size,height:size}}>{person.name[0].toUpperCase()}</span>;
}

export function Modal({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="ss-dialog" aria-label={title} onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="dialog-content">
      <div className="ss-between"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><FiX /></button></div>
      {children}
    </div>
  </dialog>;
}

export function Person({ person, space, follow = true }) {
  const active = space.following.includes(person.id);
  return <div className="ss-row person">
    <Link className="ss-row grow" to={space.url(person.id === 'me' ? 'profile' : 'creator/' + person.handle)}>
      <Avatar person={person} />
      <span className="identity"><strong>{person.name}</strong><small>@{person.handle}</small></span>
    </Link>
    {follow && person.id !== 'me' && <button className="follow" aria-pressed={active} onClick={() => space.toggleFollow(person.id)}>
      {active ? <><FiCheck /> Following</> : 'Follow'}
    </button>}
  </div>;
}

export function Trends({ space, all = false }) {
  const counts = new Map();
  for (const post of space.feed) {
    for (const tag of post.tags || []) counts.set(tag,(counts.get(tag) || 0) + 1);
  }
  const entries = [...counts.entries()].sort((a,b) => b[1]-a[1]);
  return <section className="surface rail-card">
    <div className="ss-between"><h2><FiTrendingUp /> Trending now</h2>
      {!all && <Link className="accent" to={space.url('explore?view=trends')}>See all</Link>}
    </div>
    {!entries.length && <p className="muted">Hashtags from recent posts will appear here.</p>}
    {entries.slice(0, all ? entries.length : 4).map(([tag,count]) =>
      <Link key={tag} className="ss-row trend" to={space.url('explore?q=' + encodeURIComponent('#' + tag))}>
        <span className="identity"><strong>#{tag}</strong><small>{count} {count === 1 ? 'post' : 'posts'}</small></span>
      </Link>
    )}
  </section>;
}

export function Suggestions({ space }) {
  const people = space.people.slice(0,3);
  if (!people.length) return null;
  return <section className="surface rail-card">
    <div className="ss-between"><h2>Who to follow</h2><Link className="accent" to={space.url('explore?view=people')}>See all</Link></div>
    {people.map(person => <Person key={person.id} person={person} space={space} />)}
  </section>;
}
