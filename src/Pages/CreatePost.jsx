import { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiCamera, FiImage, FiX, FiGlobe, FiHash, FiEdit3, FiCircle, FiChevronDown, FiCheck, FiTag } from 'react-icons/fi';
import { Avatar, Modal } from '../social/Shared';
import { photo } from '../social/sample';
import { extractTags, openPhoto, renderPhoto, topicChoices } from '../social/postData';
import Camera from './Camera';
import './Composer.css';

const filters = {
  Original:'none', Warm:'sepia(.28) saturate(1.35)', Cool:'hue-rotate(15deg) saturate(1.2)',
  Mono:'grayscale(1) contrast(1.1)', Fade:'contrast(.8) brightness(1.1) saturate(.75)',
};

function TopicPicker({ value, onChange, feed }) {
  const [open,setOpen] = useState(false);
  const choices = [...new Set([...topicChoices,...feed.map(post => post.topic)])];
  const matches = choices.filter(item => item.toLowerCase().includes(value.trim().toLowerCase()));
  return <div className="topic-picker" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
    <label htmlFor="post-topic"><FiTag /> Topic</label>
    <div className="topic-field">
      <input id="post-topic" autoComplete="off" placeholder="Choose or type your own topic" maxLength={32}
        value={value} onFocus={() => setOpen(true)} onChange={e => { onChange(e.target.value); setOpen(true); }}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); setOpen(false); e.currentTarget.blur(); } }} />
      <button type="button" aria-label="Show topics" aria-expanded={open} onClick={() => setOpen(!open)}><FiChevronDown /></button>
    </div>
    {open && <div className="topic-options">
      {value.trim() && !choices.some(item => item.toLowerCase() === value.trim().toLowerCase()) &&
        <button type="button" onClick={() => setOpen(false)}><FiCheck /> Use “{value.trim()}”</button>}
      {matches.map(item => <button type="button" key={item}
        onClick={() => { onChange(item); setOpen(false); }}>{item}</button>)}
    </div>}
  </div>;
}

export default function CreatePost() {
  const { me, publish, claimed, url, feed } = useOutletContext();
  const [params,setParams] = useSearchParams();
  const story = params.has('story');
  const writing = !story && params.has('text');
  const [source,setSource] = useState(null);
  const [camera,setCamera] = useState(false);
  const [review,setReview] = useState(false);
  const [text,setText] = useState('');
  const [topic,setTopic] = useState('');
  const [busy,setBusy] = useState('');
  const [error,setError] = useState('');
  const [discard,setDiscard] = useState(false);
  const [dragging,setDragging] = useState(false);
  const [edit,setEdit] = useState(null);
  const tags = extractTags(text);
  const details = writing || (review && source);
  const image = writing ? '' : edit?.image || '';
  const type = story ? 'Story' : writing ? 'Text' : 'Post';
  const canShare = claimed && !busy && tags.length <= 30 && (writing ? text.trim() : image);
  useEffect(() => () => source?.close?.(),[source]);

  function accept(next) {
    try {
      const image = renderPhoto(next);
      const thumb = renderPhoto(next,1,'none',120);
      setSource(next);
      setEdit({image,aspect:0,filter:'Original',thumb});
      setReview(false);
      setError('');
    } catch (err) { next.close?.(); setError(err.message); }
    setCamera(false);
  }
  async function choose(file) {
    if (!file || busy) return;
    setCamera(false);
    setBusy('Preparing photo…');
    setError('');
    try { accept(await openPhoto(file)); }
    catch (err) { setError(err.message); }
    finally { setBusy(''); }
  }
  function adjust(aspect,filter) {
    try {
      setEdit({...edit,aspect,filter,image:renderPhoto(source,aspect,filters[filter])});
      setError('');
    } catch (err) { setError(err.message); }
  }
  function changeType(next) {
    setParams(next === 'Story' ? {story:1} : next === 'Text' ? {text:1} : {},{replace:true});
    setReview(false);
    setError('');
    if (source && edit.aspect) adjust(0,edit.filter);
  }
  async function share() {
    if (!canShare) return;
    setBusy('Sharing…');
    setError('');
    try { await publish({text,image,story,topic}); }
    catch (err) {
      setError(err.code || err instanceof DOMException
        ? 'Could not publish. Check your connection and permissions, then retry.'
        : err.message);
    } finally { setBusy(''); }
  }

  const galleryButton = <label className="primary upload gallery-trigger"><FiImage />Gallery
    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={!!busy}
      onChange={e => { choose(e.target.files[0]); e.target.value = ''; }} />
  </label>;
  const cameraButton = <button className="open-camera" disabled={!!busy}
    onClick={() => { setError(''); setCamera(true); }}><FiCamera />Camera</button>;
  return <section className="surface composer" aria-label="Create">
    {camera ? <Camera onClose={() => setCamera(false)} onCapture={accept} onFile={choose} gallery={galleryButton} /> : <>
      <header className="compose-header">
        {details && !writing ? <button className="icon" disabled={!!busy} aria-label="Back to photo" onClick={() => setReview(false)}><FiArrowLeft /></button> :
          <Link className="icon" aria-label="Close composer" to={url('homepage')} onClick={e => {
            if (busy || source || text || topic) { e.preventDefault(); if (!busy) setDiscard(true); }
          }}><FiX /></Link>}
        <h1>{story ? 'New story' : 'New post'}</h1>
        {details ? <button className="accent" disabled={!canShare} onClick={share}>{busy || 'Share'}</button> :
          <button className="accent" disabled={!image || !!busy} onClick={() => setReview(true)}>Next</button>}
      </header>

      {(!details || writing) && <div className="compose-types" aria-label="Create type">
        {[[ 'Post',<FiImage /> ],[ 'Story',<FiCircle /> ],[ 'Text',<FiEdit3 /> ]].map(([name,icon]) =>
          <button key={name} aria-pressed={name === type} disabled={!!busy} onClick={() => changeType(name)}>{icon}{name}</button>)}
      </div>}

      {details ? <div className="share-details">
        <div className="ss-row"><Avatar person={me} size={38} />
          <span className="identity"><strong>{me.name}</strong><small>@{me.handle}</small></span>
        </div>
        {image && <button className="review-photo" aria-label="Edit photo" onClick={() => setReview(false)} disabled={!!busy}>
          <img src={image} alt="Your post preview" /><span><FiEdit3 /> Edit</span>
        </button>}
        <fieldset disabled={!!busy}>
          <textarea aria-label="Caption" rows={writing ? 7 : 3} value={text} onChange={e => setText(e.target.value)}
            maxLength={3000} placeholder={writing ? 'How was your day?' : 'Write a caption…'} />
          <div className="ss-between"><small><FiHash /> {tags.length ? tags.length + ' / 30 hashtags' : 'Type # to add a hashtag'}</small>
            <small>{text.length} / 3000</small></div>
          {tags.length > 0 && <div className="tag-strip">{tags.slice(0,30).map(tag => <span key={tag}>#{tag}</span>)}</div>}
          {!story && <TopicPicker value={topic} onChange={setTopic} feed={feed} />}
        </fieldset>
        {story && <small>Stories leave the story strip after 24 hours.</small>}
        {!claimed && <Link className="accent" to={url('profile')}>Save your profile before publishing</Link>}
        <button className="primary" disabled={!canShare} onClick={share}>{busy || (story ? 'Share story' : 'Share post')}</button>
      </div> : image ? <div className="photo-edit">
        <div className="photo-stage">
          <img src={image} alt="Your photo" />
          <button aria-label="Remove photo" disabled={!!busy} onClick={() => { setSource(null); setEdit(null); setError(''); }}><FiX /></button>
        </div>
        <div className="ratio-row" aria-label="Photo shape">
          {[[0,'Original size'],[1,'Square'],story ? [9/16,'9:16'] : [4/5,'4:5']].map(([aspect,label]) =>
            <button key={aspect} aria-pressed={edit.aspect === aspect} onClick={() => adjust(aspect,edit.filter)}>{label}</button>)}
        </div>
        <div className="filter-row" aria-label="Filters">
          {Object.entries(filters).map(([name,filter]) =>
            <button key={name} aria-pressed={edit.filter === name} onClick={() => adjust(edit.aspect,name)}>
              <img alt="" src={edit.thumb} style={{filter}} />{name}
            </button>)}
        </div>
        <div className="pick-actions">{galleryButton}{cameraButton}</div>
      </div> : <div className={'photo-drop' + (dragging ? ' dragging' : '')}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}>
        <div className="photo-stack" aria-hidden="true">
          {[189349,2253275,417074].map(id => <img key={id} src={photo(id)} alt="" />)}
        </div>
        <h2>{busy || (dragging ? 'Drop your photo here' : story ? 'Add to your story' : 'Add a photo')}</h2>
        <p>{story ? 'Share a moment for 24 hours.' : 'Drop a photo here or choose how to add one.'}</p>
        <div className="pick-actions">{galleryButton}{cameraButton}</div>
      </div>}
      {(error || tags.length > 30) && <p className="compose-error" role="alert">{tags.length > 30 ? 'Use up to 30 different hashtags.' : error}</p>}
      <small className="compose-audience"><FiGlobe />Visible to all signed-in members</small>
      {discard && <Modal title="Discard draft?" close={() => setDiscard(false)}>
        <p>Your edits will be lost.</p>
        <div className="ss-between"><button onClick={() => setDiscard(false)}>Keep editing</button>
          <Link className="accent" to={url('homepage')}>Discard</Link></div>
      </Modal>}
    </>}
  </section>;
}
