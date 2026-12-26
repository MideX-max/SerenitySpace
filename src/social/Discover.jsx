import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { FiSearch } from 'react-icons/fi';
import { groups, photo, topics } from './sample';
import { Person, Trends } from './Shared';
import PostCard from './PostCard';

export default function Discover({ section }) {
  const space = useOutletContext();
  const [params,setParams] = useSearchParams();
  const q = params.get('q')?.trim() || '';
  const view = params.get('view') || 'popular';
  const topic = params.get('topic');
  const explore = section === 'explore';
  const match = str => str.toLowerCase().includes(q.toLowerCase());
  const people = space.people.filter(p => match(p.name + ' @' + p.handle));
  const results = space.feed.filter(p => (!topic || p.topic === topic) && match(
    [p.text,p.topic,p.tag && '#' + p.tag,space.author(p.author).name,'@' + space.author(p.author).handle].join(' ')
  ));
  const showPeople = explore && (q || view === 'people') && people.length > 0;
  const showPosts = !explore || q || view === 'popular';
  return <>
    <h1>{{explore:'Explore',categories:'Categories',communities:'Communities'}[section]}</h1>
    {explore && <form className="mobile-search ss-search" onSubmit={e => {
      e.preventDefault();
      setParams({q:e.currentTarget.elements.query.value.trim()});
    }}>
      <FiSearch /><input key={q} type="search" name="query" aria-label="Search posts and creators" defaultValue={q} placeholder="Search posts, creators and hashtags" />
    </form>}
    {explore && <div className="chips">
      {[['popular','Popular'],['trends','Trending'],['people','Creators']].map(([key,label]) =>
        <button key={key} aria-pressed={!q && view === key} onClick={() => setParams({view:key})}>{label}</button>)}
    </div>}
    {q && <div className="ss-between"><strong>Results for “{q}”</strong><button className="accent" onClick={() => setParams({})}>Clear</button></div>}
    {explore && view === 'trends' && !q && <Trends space={space} all />}
    {showPeople && <section className="surface rail-card"><h2>Creators</h2>
      {people.map(p => <Person key={p.id} person={p} space={space} />)}
    </section>}
    {section === 'categories' && <div className="chips">
      {[...new Set(['',...topics,...space.feed.map(post => post.topic)])].map(t =>
        <button key={t} aria-pressed={t === (topic || '')} onClick={() => setParams(t ? {topic:t} : {})}>{t || 'All topics'}</button>)}
    </div>}
    {section === 'communities' && !topic && <section className="surface rail-card">
      {groups.map(([name,category,img]) => <div key={name} className="ss-row person">
        <Link className="ss-row trend grow" to={space.url('communities?topic=' + category)}>
          <img width="50" height="50" src={photo(img)} alt="" />
          <span className="identity"><strong>{name}</strong><small>{category}</small></span>
        </Link>
        <button className="follow" aria-pressed={space.joined.includes(name)} onClick={() => space.toggleJoin(name)}>{space.joined.includes(name) ? 'Joined' : 'Join'}</button>
      </div>)}
    </section>}
    {section === 'communities' && topic && <div className="ss-between"><h2>{groups.find(g => g[1] === topic)?.[0]}</h2><button className="accent" onClick={() => setParams({})}>All groups</button></div>}
    {showPosts && (section !== 'communities' || topic) && <>
      {results.length === 0 && !showPeople && <p className="surface empty">No matching posts yet.</p>}
      {results.sort((a,b) => b.likes - a.likes).map(post => <PostCard key={post.id} post={post} space={space} />)}
    </>}
  </>;
}
