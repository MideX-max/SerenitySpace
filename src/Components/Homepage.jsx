import { useRef, useState } from 'react';
import { Link, useLocation, useOutletContext, useParams } from 'react-router-dom';
import { FiPlus, FiChevronRight, FiChevronLeft, FiSliders } from 'react-icons/fi';
import { Avatar, Modal } from '../social/Shared';
import PostCard from '../social/PostCard';
import DeletePost from '../social/DeletePost';

function Stories({ space }) {
  const [active,setActive] = useState(null);
  const [scrolled,setScrolled] = useState(false);
  const [atEnd,setAtEnd] = useState(false);
  const strip = useRef(null);
  const list = space.stories;
  const current = list[active];
  const scroll = direction => strip.current.scrollBy({left:direction * strip.current.clientWidth * .8,behavior:'smooth'});

  return <section className="stories" aria-label="Stories">
    <div className="story-strip" ref={strip} onScroll={e => {
      const el = e.currentTarget;
      setScrolled(el.scrollLeft > 2);
      setAtEnd(el.scrollWidth - el.clientWidth - el.scrollLeft < 2);
    }}>
      <Link className="story" to={space.url('create-post?story=1')}>
        <span className="story-ring yours"><Avatar person={space.me} size={60} /><b><FiPlus /></b></span>
        Your story
      </Link>
      {list.map((person,i) => <button className="story" key={person.id + '-' + i} onClick={() => setActive(i)}>
        <span className="story-ring"><Avatar person={person} size={60} /></span>
        {person.id === 'me' ? 'You' : person.name.split(' ')[0]}
      </button>)}
    </div>
    {scrolled && <button className="slide prev" aria-label="Earlier stories" onClick={() => scroll(-1)}><FiChevronLeft /></button>}
    {!atEnd && list.length > 4 && <button className="slide next" aria-label="More stories" onClick={() => scroll(1)}><FiChevronRight /></button>}
    {current && <Modal title={current.name} close={() => setActive(null)}>
      <div className="story-view">
        <img src={current.story} alt={'Story by ' + current.name} />
        {active > 0 && <button className="slide prev" aria-label="Previous story" onClick={() => setActive(active-1)}><FiChevronLeft /></button>}
        {active < list.length-1 && <button className="slide next" aria-label="Next story" onClick={() => setActive(active+1)}><FiChevronRight /></button>}
      </div>
      {current.caption && <p>{current.caption}</p>}
      {current.id === 'me' && <DeletePost key={current.postId} space={space} id={current.postId}
        kind="story" onDeleted={() => setActive(null)} />}
    </Modal>}
  </section>;
}

function Timeline({ space }) {
  const { id } = useParams();
  const [tab,setTab] = useState('For you');
  const [filters,setFilters] = useState(false);
  const [topic,setTopic] = useState('');
  const { page, feed, following, saved, url } = space;
  const home = page === 'homepage';
  let items = feed;
  if (page === 'post') items = feed.filter(p => p.id === id);
  if (page === 'saved') items = feed.filter(p => saved.includes(p.id));
  if (home && tab === 'Following') items = feed.filter(p => following.includes(p.author));
  if (home && tab === 'Latest') items = [...feed].sort((a,b) => a.minutes-b.minutes);
  if (topic) items = items.filter(p => p.topic === topic);
  if (page === 'posts' && tab === 'Photos') items = items.filter(p => p.images?.length);
  if (page === 'posts' && tab === 'Threads') items = items.filter(p => !p.images?.length);

  return <>
    {home && <Stories space={space} />}
    {page === 'posts' && <div className="ss-between"><h1>Posts</h1><Link className="primary" to={url('create-post')}><FiPlus /> Create post</Link></div>}
    {page === 'saved' && <h1>Saved posts</h1>}
    {(home || page === 'posts') && <div className="feed-tabs">
      {(home ? ['For you','Following','Latest'] : ['All','Photos','Threads']).map(label =>
        <button key={label} aria-pressed={tab === label || (label === 'All' && tab === 'For you')} onClick={() => setTab(label)}>{label}</button>)}
      <button className="filter-button" aria-label="Filter feed" aria-expanded={filters} onClick={() => setFilters(!filters)}>
        <FiSliders />{topic || 'Filters'}
      </button>
    </div>}
    {filters && <div className="chips">
      {['',...new Set(feed.map(p => p.topic))].map(t => <button key={t} aria-pressed={t === topic} onClick={() => {setTopic(t);setFilters(false);}}>{t || 'All topics'}</button>)}
    </div>}
    {items.map(post => <PostCard key={post.id} post={post} space={space} />)}
    {!items.length && space.feedStatus === 'loading' && <p role="status">Loading posts…</p>}
    {!items.length && space.feedStatus === 'ready' && <div className="surface empty">
      <h2>{page === 'saved' ? 'No saved posts yet' : page === 'post' ? 'Post unavailable' : 'No posts here yet'}</h2>
      {topic ? <button className="accent" onClick={() => setTopic('')}>Clear topic filter</button> :
        <Link className="accent" to={url(home ? 'create-post' : 'explore')}>{home ? 'Create a post' : 'Explore posts'}</Link>}
    </div>}
  </>;
}

export default function Homepage() {
  const space = useOutletContext();
  const { pathname } = useLocation();
  return <Timeline key={pathname} space={space} />;
}
