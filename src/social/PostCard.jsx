import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiHeart, FiMessageCircle, FiSend, FiBookmark, FiMoreHorizontal, FiChevronRight, FiChevronLeft, FiLink, FiEyeOff } from 'react-icons/fi';
import { HiBadgeCheck } from 'react-icons/hi';
import { photo } from './sample';
import { Avatar, Modal } from './Shared';
import { hashtag } from './postData';
import DeletePost from './DeletePost';

function captionLinks(text, url) {
  const parts = [];
  let start = 0;
  for (const {0:tag,index} of text.matchAll(hashtag)) {
    parts.push(text.slice(start,index), <Link className="accent" key={index}
      to={url('explore?q=' + encodeURIComponent(tag))}>{tag}</Link>);
    start = index + tag.length;
  }
  return [...parts,text.slice(start)];
}

export default function PostCard({ post, space }) {
  const [slide,setSlide] = useState(0);
  const [panel,setPanel] = useState('');
  const [reply,setReply] = useState('');
  const [showReplies,setShowReplies] = useState(space.page === 'post');
  const { id, text, images = [], tag } = post;
  const { url, me, saved, likes, comments } = space;
  const author = space.author(post.author);
  const liked = likes.includes(id);
  const marked = saved.includes(id);
  const replies = comments[id] || [];
  const image = typeof images[slide] === 'number' ? photo(images[slide]) : images[slide];
  const shareUrl = location.origin + url('post/' + id);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setPanel('');
      space.setNotice('Post link copied');
    } catch {
      setPanel('Share post');
    }
  }

  return <article className="surface ss-post">
    <header className="ss-between">
      <Link className="ss-row" to={url(author === me ? 'profile' : 'creator/' + author.handle)}>
        <Avatar person={author} size={44} />
        <span className="identity">
          <strong>{author.name} {author.id === 0 && <HiBadgeCheck className="verified" aria-label="Verified" />}</strong>
          <small>@{author.handle} <span>·</span> {post.age}</small>
        </span>
      </Link>
      <button className="icon" aria-label="Post options" onClick={() => setPanel('Post options')}><FiMoreHorizontal /></button>
    </header>
    {text && <p className="caption">{captionLinks(text,url)} {tag && <Link className="accent" to={url('explore?q=%23' + tag)}>#{tag}</Link>}</p>}
    {image && <div className="ss-media">
      <img src={image} alt={post.alt} loading={id === 'lake' ? 'eager' : 'lazy'} />
      {images.length > 1 && <>
        <span className="slide-count">{slide + 1}/{images.length}</span>
        {slide > 0 && <button className="slide prev" aria-label="Previous photo" onClick={() => setSlide(slide - 1)}><FiChevronLeft /></button>}
        {slide < images.length - 1 && <button className="slide next" aria-label="Next photo" onClick={() => setSlide(slide + 1)}><FiChevronRight /></button>}
        <div className="dots">{images.map((src,i) => <button key={src} aria-label={'Photo ' + (i+1)} aria-pressed={i === slide} onClick={() => setSlide(i)} />)}</div>
      </>}
    </div>}
    <div className="ss-row actions">
      <button aria-label="Like" aria-pressed={liked} className={liked ? 'liked' : ''} onClick={() => space.toggleLike(id)}><FiHeart />{post.likes + Number(liked)}</button>
      <button aria-label="Comments" aria-expanded={showReplies} onClick={() => setShowReplies(!showReplies)}><FiMessageCircle />{post.replies + replies.length}</button>
      <button aria-label="Share post" onClick={() => setPanel('Share post')}><FiSend />{post.shares}</button>
      <button aria-label="Save post" aria-pressed={marked} className={marked ? 'marked' : ''} onClick={() => space.toggleSave(id)}><FiBookmark /></button>
    </div>
    {showReplies && <section className="replies">
      {replies.map((message,i) => <p key={i}><strong>{me.name}</strong> {message}</p>)}
      <form className="ss-row" onSubmit={e => {
        e.preventDefault();
        if (reply.trim()) { space.reply(id,reply.trim()); setReply(''); }
      }}>
        <input aria-label="Write a reply" placeholder="Write a reply…" maxLength={500} value={reply} onChange={e => setReply(e.target.value)} />
        <button className="accent" disabled={!reply.trim()}>Reply</button>
      </form>
    </section>}
    {panel && <Modal title={panel} close={() => setPanel('')}>
      <input aria-label="Post link" readOnly value={shareUrl} onFocus={e => e.target.select()} />
          <button className="nav-item" onClick={copy}><FiLink /> Copy post link</button>
      {panel === 'Post options' && <>
        <button className="nav-item" onClick={() => { space.toggleSave(id); setPanel(''); }}><FiBookmark />{marked ? 'Remove from saved' : 'Save post'}</button>
        <button className="nav-item" onClick={() => space.hide(id)}><FiEyeOff /> Hide for this session</button>
        {post.uid && post.author === 'me' && <DeletePost space={space} id={id} />}
      </>}
    </Modal>}
  </article>;
}
