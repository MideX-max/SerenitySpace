import { createElement, lazy, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { FiHome, FiCompass, FiGrid, FiUsers, FiBookmark, FiPlus, FiSearch, FiBell, FiMail,
  FiSun, FiMoon, FiUser, FiMoreHorizontal, FiChevronDown, FiMessageSquare, FiLogOut, FiInfo, FiLayers } from 'react-icons/fi';
import { auth } from '../firebaseConfig';
import { IoGameControllerOutline } from 'react-icons/io5';
import Feedback from './Feedback';
import useProfile from '../Profile/useProfile';
import useFeed from './useFeed';
import { Avatar, Modal, Trends, Suggestions } from './Shared';
import GameLink from './GameLink';
import '@fontsource-variable/dm-sans';
import '../Components/Homepage.css';

const Register = lazy(() => import('../Authentication/Register'));
const navigation = [
  ['homepage', 'Home', FiHome], ['explore', 'Explore', FiCompass], ['posts', 'Posts', FiLayers],
  ['categories', 'Categories', FiGrid], ['communities', 'Communities', FiUsers],
  ['saved', 'Saved', FiBookmark], ['profile', 'Profile', FiUser],
];
const toggle = (items, key) => items.includes(key) ? items.filter(i => i !== key) : [...items,key];

export default function SocialLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const url = path => '/' + path;
  const page = location.pathname.split('/')[1] || 'homepage';
  const user = auth.currentUser;
  const profile = useProfile(user);
  const { me } = profile;
  const [theme,setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [menu,setMenu] = useState('');
  const [following,setFollowing] = useState([]);
  const [saved,setSaved] = useState([]);
  const [likes,setLikes] = useState([]);
  const [comments,setComments] = useState({});
  const stream = useFeed({user,page,key:location.pathname.split('/').filter(Boolean).at(-1),
    saved,comments,...profile});
  const [joined,setJoined] = useState([]);
  const [hidden,setHidden] = useState([]);
  const [notice,setNotice] = useState(location.state?.message || '');
  const [query,setQuery] = useState('');
  const search = useRef(null);
  useEffect(() => {
    setMenu('');
    setQuery(new URLSearchParams(location.search).get('q') || '');
    window.scrollTo(0,0);
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (location.state?.message) {
      setNotice(location.state.message);
      navigate(location.pathname, {replace:true, state:null});
    }
  }, [location, navigate]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''),3500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const shortcut = e => {
      if (e.key === '/' && !menu && !['INPUT','TEXTAREA'].includes(e.target.tagName)) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener('keydown',shortcut);
    return () => window.removeEventListener('keydown',shortcut);
  }, [menu]);

  async function publish(input) {
    await stream.publish(input);
    navigate(url('homepage'));
    setNotice(input.story ? 'Story shared' : 'Post published');
  }

  const space = { url, page, ...profile, ...stream, feed:stream.feed.filter(p => !hidden.includes(p.id)), following, saved, likes,
    comments, joined, publish, setNotice,
    toggleFollow: id => setFollowing(list => toggle(list,id)),
    toggleSave: id => setSaved(list => toggle(list,id)),
    toggleLike: id => setLikes(list => toggle(list,id)),
    toggleJoin: id => setJoined(list => toggle(list,id)),
    reply: (id,text) => setComments(all => ({...all,[id]:[...(all[id] || []),text]})),
    hide: id => setHidden(list => [...list,id]),
  };

  const navItem = ([path,label,Icon]) => (
    <NavLink key={path} to={url(path)} aria-current={page === path ? 'page' : undefined}
      className={'nav-item' + (page === path ? ' current' : '')}>
      {createElement(Icon)}<span>{label}</span>
    </NavLink>
  );
  const themeButton = <button className="nav-item" onClick={() => setMenu('Appearance')}>
    {theme === 'light' ? <FiSun /> : <FiMoon />}<span>Appearance</span>
  </button>;
  const create = <Link className="primary create" to={url('create-post')} aria-label="Create post"><FiPlus /><span>Create post</span></Link>;

  // An email login can survive a failed username write or a closed signup tab.
  if (!user) return null;
  if (profile.profileStatus === 'incomplete') {
    return <Register key={user.uid} resumeUser={user} />;
  }
  return <div className="space" data-theme={theme}>
    <header className="ss-header">
      <div className="ss-grid">
        <Link to={url('homepage')} className="brand"><img width="37" height="37" src="/serenity.svg" alt="" />Serenity Space</Link>
        <form role="search" className="ss-search" onSubmit={e => {
          e.preventDefault();
          navigate(url('explore') + (query.trim() ? '?q=' + encodeURIComponent(query.trim()) : ''));
        }}>
          <FiSearch /><input ref={search} type="search" aria-label="Search Serenity Space" placeholder="Search Serenity Space" value={query} onChange={e => setQuery(e.target.value)} />
          {!query && <kbd>/</kbd>}
        </form>
        <div className="ss-row utilities">
          <Link className="icon" aria-label="Messages" to={url('messages')}><FiMail /></Link>
          <Link className="icon" aria-label="Notifications" to={url('notifications')}><FiBell /></Link>
          <div className="ss-row account">
            <Link to={url('profile')} aria-label="View my profile"><Avatar person={me} size={36} /></Link>
            <button aria-label="Account menu" onClick={() => setMenu('Account')}><FiChevronDown /></button>
          </div>
        </div>
      </div>
    </header>
    <div className="ss-grid ss-body">
      <aside className="ss-left">
        <nav aria-label="Main navigation">
          {navigation.map(navItem)}
          {create}
        </nav>
        <div className="secondary-nav">
          {themeButton}
          <button className="nav-item" onClick={() => setMenu('More')}><FiMoreHorizontal /><span>More</span></button>
        </div>
        <button className="nav-item" onClick={() => setMenu('Send feedback')}><FiMessageSquare /> Send feedback</button>
      </aside>
      <main className="ss-main">
        {profile.profileStatus === 'error' && <div role="alert" className="surface rail-card">
          You’re signed in, but the profile service is unavailable. Your username couldn’t be checked.
          <button className="accent" onClick={profile.retryProfile}>Retry profile</button>
        </div>}
        {!profile.claimed && profile.profileStatus === 'ready' && <div className="surface rail-card">
          <strong>Choose a unique username to start posting.</strong>
          <Link className="accent" to={url('profile')}>Complete your profile</Link>
        </div>}
        {stream.feedStatus === 'error' && <div role="alert" className="surface rail-card">Could not load posts. Check your connection and permissions.
          <button className="accent" onClick={stream.retryFeed}>Try again</button></div>}
        <Outlet context={space} />
        {stream.more && ['homepage','posts','explore','communities','categories','saved'].includes(page) &&
          <button className="primary" onClick={stream.loadMore}>Load older posts</button>}
      </main>
      <aside className="ss-right" aria-label="Discover more">
        {page !== 'explore' && <Trends space={space} />}
        <Suggestions space={space} />
        <div className="ss-foot"><Link to={url('about')}>About</Link> · Serenity Space © {new Date().getFullYear()}</div>
      </aside>
    </div>
    <nav className="ss-bottom" aria-label="Mobile navigation">
      {navItem(navigation[0])}{navItem(navigation[1])}{create}{navItem(navigation[4])}
      <button className="nav-item" onClick={() => setMenu('More')}><FiMoreHorizontal /><span>More</span></button>
    </nav>
    {page === 'homepage' && <GameLink />}
    {notice && <button role="status" className="ss-notice" onClick={() => setNotice('')}>{notice}</button>}
    {menu && <Modal title={menu} close={() => setMenu('')}>
      {menu === 'Send feedback' ? <Feedback page={page} uid={user.uid} sent={() => {
        setMenu(''); setNotice('Thanks for your feedback');
      }} /> : menu === 'Appearance' ? ['light','dark','hacker','sunset'].map(t =>
        <button key={t} className={'nav-item theme-option ' + (theme === t ? 'current' : '')}
          onClick={() => { localStorage.setItem('theme',t); setTheme(t); setMenu(''); }}>{t}</button>
      ) : <div onClick={e => { if (e.target.closest('a')) setMenu(''); }}>
        <Link to={url('profile')} className="ss-row account-detail"><Avatar person={me} />
          <span className="identity"><strong>{me.name}</strong><small>View profile</small></span>
        </Link>
        {menu === 'More' && [navigation[2],navigation[3],navigation[5]].map(navItem)}
        {menu === 'More' && <a className="nav-item" href="https://idunnogames.netlify.app/" target="_blank" rel="noopener noreferrer"><IoGameControllerOutline /> Games</a>}
        {themeButton}
        <button className="nav-item" onClick={() => setMenu('Send feedback')}><FiMessageSquare /> Send feedback</button>
        <Link to={url('about')} className="nav-item"><FiInfo /> About Serenity Space</Link>
        <button className="nav-item" onClick={() => signOut(auth).catch(() => setNotice('Could not sign out. Please try again.'))}><FiLogOut /> Sign out</button>
        <p className="muted">Profiles and posts are visible to members. Reactions, replies, saves and follows last only for this session.</p>
      </div>}
    </Modal>}
  </div>;
}
