import { useEffect, useRef, useState } from 'react';
import { FiCamera, FiCheck, FiPlus, FiX } from 'react-icons/fi';
import { Avatar, Modal } from '../social/Shared';
import { covers, imageSrc, maxLinks } from './profileData';

function PhotoCrop({ image, cover, apply, cancel }) {
  const canvas = useRef(null);
  const [zoom,setZoom] = useState(1);
  const [x,setX] = useState(50);
  const [y,setY] = useState(50);
  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    const {width,height} = canvas.current;
    const scale = Math.min(image.width / width, image.height / height) / zoom;
    const w = width * scale, h = height * scale;
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,width,height);
    ctx.drawImage(image, (image.width-w)*x/100, (image.height-h)*y/100, w,h,0,0,width,height);
  }, [image,x,y,zoom]);
  return <div className="photo-crop">
    <canvas aria-label={cover ? 'Cover preview' : 'Profile photo preview'} ref={canvas}
      className={cover ? 'wide-crop' : ''} width={cover ? 1080 : 320} height={cover ? 360 : 320} />
    {[[1,3,.05,'Zoom',zoom,setZoom],[0,100,1,'Horizontal',x,setX],[0,100,1,'Vertical',y,setY]].map(
      ([min,max,step,label,value,set]) => <label key={label}>{label}
        <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} />
      </label>)}
    <div className="ss-between">
      <button type="button" onClick={cancel}>Cancel crop</button>
      <button type="button" className="primary" onClick={() => {
        let result;
        for (const quality of [.85,.7,.5,.35]) {
          result = canvas.current.toDataURL('image/jpeg',quality);
          if (result.length <= (cover ? 350000 : 150000)) break;
        }
        apply(result);
      }}>Use photo</button>
    </div>
  </div>;
}

export default function EditProfile({ space, close }) {
  const [draft,setDraft] = useState(space.me);
  const [image,setImage] = useState(null);
  const [target,setTarget] = useState('avatar');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const change = (key,value) => {
    setDraft(previous => ({...previous,[key]:value}));
    setError('');
  };
  useEffect(() => () => image?.close(), [image]);

  async function choosePhoto(e, field) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError('Choose a JPG, PNG or WebP photo under 10 MB.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      setTarget(field);
      setImage(await createImageBitmap(file));
    } catch {
      setError('Could not open this photo. Please choose a different image.');
    } finally {
      setBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (busy || image) return;
    setBusy(true);
    setError('');
    try {
      await space.saveProfile(draft);
      space.setNotice('Profile saved');
      close();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const links = draft.links.length ? draft.links : [''];
  return <Modal title="Edit profile" close={() => { if (!busy) close(); }}>
    {image ? <PhotoCrop image={image} cover={target === 'cover'} cancel={() => setImage(null)}
      apply={src => { change(target,src); setImage(null); }} /> :
      <form className="profile-editor" onSubmit={submit}>
        <fieldset disabled={busy}>
          <div className="ss-row">
            <Avatar person={{...draft,name:draft.name.trim() || '?'}} size={66} />
            <label className="upload"><FiCamera />Change photo
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => choosePhoto(e,'avatar')} />
            </label>
            {draft.avatar && <button type="button" className="remove-photo" onClick={() => change('avatar','')}>Remove</button>}
          </div>
          <div className="cover-picker">
            <span className="ss-between"><strong>Cover photo</strong>
              <label className="upload"><FiCamera />Upload cover
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => choosePhoto(e,'cover')} />
              </label>
            </span>
            {typeof draft.cover === 'string' && <img className="custom-cover" src={draft.cover} alt="Your custom cover" />}
            <div>{covers.map((cover,i) => <button type="button" key={cover} aria-label={'Cover ' + (i+1)}
              aria-pressed={cover === draft.cover} onClick={() => change('cover',cover)}>
              <img src={imageSrc(cover)} alt="" />
              {cover === draft.cover && <FiCheck />}
            </button>)}</div>
          </div>
          <label>Display name<input required maxLength={50} value={draft.name} onChange={e => change('name',e.target.value)} /></label>
          <label>Username<input required maxLength={25} autoCapitalize="none" spellCheck={false} value={draft.handle} onChange={e => change('handle',e.target.value)} /></label>
          <label><span className="ss-between">Bio<small aria-hidden="true">{draft.bio.length}/160</small></span>
            <textarea rows={3} maxLength={160} placeholder="What do you love to share?" value={draft.bio} onChange={e => change('bio',e.target.value)} /></label>
          <label>Location<input maxLength={60} value={draft.location} placeholder="City, country" onChange={e => change('location',e.target.value)} /></label>
          <div className="editor-links">
            <div className="ss-between"><strong>Links (up to {maxLinks})</strong>
              {links.length < maxLinks && <button type="button" className="accent" onClick={() => change('links',[...links,''])}><FiPlus /> Add link</button>}
            </div>
            {links.map((link,i) => <div className="ss-row" key={i}>
              <input aria-label={'Link ' + (i+1)} type="text" inputMode="url" maxLength={300} placeholder="https://example.com"
                value={link} onChange={e => change('links',links.map((old,index) => index === i ? e.target.value : old))} />
              {(link || links.length > 1) && <button type="button" aria-label={'Remove link ' + (i+1)}
                onClick={() => change('links',links.filter((_,index) => index !== i))}><FiX /></button>}
            </div>)}
          </div>
          <small>Saving shares this profile with signed-in members. Your email stays private.</small>
        </fieldset>
        <div className="editor-footer">
          {error && <p role="alert">{error}</p>}
          <div className="ss-between">
            <button type="button" disabled={busy} onClick={close}>Cancel</button>
            <button className="primary" disabled={busy}>{busy ? 'Please wait…' : 'Save changes'}</button>
          </div>
        </div>
      </form>}
  </Modal>;
}
