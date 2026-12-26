import { useState } from 'react';
import { Link, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import { FiBookmark, FiCheck, FiCopy, FiEdit2, FiEdit3, FiGrid, FiLink, FiMapPin, FiMessageCircle, FiUserPlus } from 'react-icons/fi';
import { HiBadgeCheck } from 'react-icons/hi';
import { Avatar, Modal, Person } from '../social/Shared';
import PostCard from '../social/PostCard';
import { connections, imageSrc } from './profileData';
import EditProfile from './EditProfile';
import './Profile.css';

function ProfileHeader({ person, space, count }) {
  const [panel,setPanel] = useState('');
  const own = person.id === 'me';
  const { followers, following } = connections(person,space);
  const active = space.following.includes(person.id);
  const list = panel === 'Followers' ? followers : following;
  const close = () => setPanel('');
  return <section className="surface profile-card">
    <img className="profile-cover" src={imageSrc(person.cover)} alt="" />
    <div className="profile-info">
      <div className="profile-actions ss-between">
        <button className="profile-portrait" aria-label={person.avatar ? 'View profile photo' : 'Edit profile photo'}
          onClick={() => setPanel(person.avatar ? 'Profile photo' : 'Edit profile')}>
          <Avatar person={person} size={108} />
        </button>
        {own ? <button className="profile-action" onClick={() => setPanel('Edit profile')}><FiEdit2 /> Edit profile</button> :
          <div className="ss-row">
            <button className={active ? 'profile-action' : 'primary'} aria-pressed={active} onClick={() => space.toggleFollow(person.id)}>
              {active ? <><FiCheck /> Following</> : <><FiUserPlus /> Follow</>}
            </button>
          </div>}
      </div>
      <h1>{person.name}{person.id === 0 && <HiBadgeCheck className="verified" aria-label="Verified" />}</h1>
      <div className="profile-handle">@{person.handle}</div>
      {person.bio && <p className="profile-bio">{person.bio}</p>}
      <div className="profile-meta">
        {person.location && <span><FiMapPin />{person.location}</span>}
        {person.links.map(link => <a className="accent" key={link} target="_blank" rel="noopener noreferrer" href={link}>
          <FiLink />{link.replace(/^https?:\/\//,'').replace(/\/$/,'')}
        </a>)}
      </div>
      <div className="profile-counts">
        <span><strong>{count}</strong> {count === 1 ? 'Post' : 'Posts'}</span>
        <button onClick={() => setPanel('Followers')}><strong>{followers.length}</strong> Followers</button>
        <button onClick={() => setPanel('Following')}><strong>{following.length}</strong> Following</button>
      </div>
    </div>
    {panel === 'Edit profile' && own && <EditProfile space={space} close={close} />}
    {panel === 'Profile photo' && <Modal title={panel} close={close}>
      <img className="profile-full" src={person.avatar} alt={person.name} />
      {own && <button className="primary" onClick={() => setPanel('Edit profile')}>Edit profile</button>}
    </Modal>}
    {['Following','Followers'].includes(panel) && <Modal title={panel} close={close}>
      <div className="connection-list" onClick={e => { if (e.target.closest('a')) close(); }}>
        {list.map(account => <Person key={account.id} person={account} space={space} />)}
        {!list.length && <p className="muted">{panel === 'Followers' ? 'No followers yet.' : 'No accounts followed yet.'}</p>}
      </div>
    </Modal>}
  </section>;
}

function Gallery({ posts, space }) {
  const [selected,setSelected] = useState(null);
  const post = posts.find(item => item.id === selected);
  return <div className="profile-grid">
    {posts.map(item => <button key={item.id} onClick={() => setSelected(item.id)} aria-label={'Open post: ' + item.alt}>
      <img src={imageSrc(item.images[0])} alt={item.alt} loading="lazy" />
      {item.images.length > 1 && <FiCopy />}
    </button>)}
    {post && <Modal title="Post" close={() => setSelected(null)}>
      <PostCard post={post} space={space} />
    </Modal>}
  </div>;
}

export default function Profile() {
  const space = useOutletContext();
  const { handle } = useParams();
  const [params,setParams] = useSearchParams();
  const own = !handle;
  const creator = space.people.find(c => c.handle === handle);
  if (!own && !creator && space.feedStatus === 'loading') return <p role="status">Loading profile…</p>;
  if (!own && !creator) return <div className="surface empty"><h2>Profile unavailable</h2>
    <Link className="accent" to={space.url('explore?view=people')}>Explore creators</Link></div>;
  if (own && space.profileStatus !== 'ready') return <div className="surface empty" role="status">
    {space.profileStatus === 'loading' ? 'Loading profile…' :
      <><h2>Couldn’t load your profile</h2><button className="accent" onClick={space.retryProfile}>Try again</button></>}
  </div>;

  const person = own ? space.me : creator;
  const posts = space.feed.filter(post => post.author === person.id);
  const photos = posts.filter(p => p.images?.length);
  const blogs = posts.filter(p => !p.images?.length);
  const replies = space.feed.filter(p => space.comments[p.id]?.length);
  const saved = space.feed.filter(p => space.saved.includes(p.id));
  const tabs = [
    ['Posts', <FiGrid />, photos, 'No photos yet'],
    ['Blogs', <FiEdit3 />, blogs, 'No blog entries yet'],
    ...(own ? [
      ['Replies', <FiMessageCircle />, replies, 'Your replies will appear here'],
      ['Saved', <FiBookmark />, saved, 'No saved posts yet'],
    ] : []),
  ];
  const initial = !photos.length && blogs.length ? tabs[1] : tabs[0];
  const [tab,,items,empty] = tabs.find(([label]) => label.toLowerCase() === params.get('tab')) || initial;
  const compose = tab === 'Posts' || tab === 'Blogs';
  return <>
    <ProfileHeader key={'header-' + person.id} person={person} space={space} count={posts.length} />
    <div className="feed-tabs profile-tabs" aria-label="Profile content">
      {tabs.map(([label,icon]) => <button key={label} aria-pressed={tab === label}
        onClick={() => setParams({tab:label.toLowerCase()},{preventScrollReset:true})}>{icon}{label}</button>)}
    </div>
    {!items.length && <section className="surface empty">
      <h2>{empty}</h2>
      <Link className="accent" to={space.url(own && compose ? 'create-post' : 'explore')}>
        {own && compose ? 'Create a post' : 'Explore posts'}
      </Link>
    </section>}
    {tab === 'Posts' ? <Gallery key={'gallery-' + person.id} posts={items} space={space} /> :
      items.map(post => tab === 'Replies' ?
        <Link key={post.id} className="surface rail-card profile-reply" to={space.url('post/' + post.id)}>
          <small>Replying to @{space.author(post.author).handle}</small>
          {space.comments[post.id].map((reply,i) => <p key={i}>{reply}</p>)}
        </Link> : <PostCard key={post.id} post={post} space={space} />)}
  </>;
}
