import { useEffect, useRef, useState } from 'react';
import { FiCameraOff, FiRefreshCw, FiX } from 'react-icons/fi';
import { startCamera } from './cameraStream';

export default function Camera({ onClose, onCapture, onFile, gallery }) {
  const video = useRef(null);
  const [device,setDevice] = useState('');
  const [attempt,setAttempt] = useState(0);
  const [info,setInfo] = useState(null);
  const [error,setError] = useState('');
  const [copy,setCopy] = useState('');

  useEffect(() => {
    let stop;
    // React may immediately clean up its first mount. Only request one stream.
    const timer = setTimeout(() => {
      stop = startCamera(video.current,device,(settings,cameras = []) => {
        setInfo({settings,cameras});
      },setError);
    },0);
    const release = () => { clearTimeout(timer); stop?.(); };
    const hide = () => { if (document.hidden) { release(); setError('Camera paused while you were away.'); } };
    document.addEventListener('visibilitychange',hide);
    return () => { release(); document.removeEventListener('visibilitychange',hide); };
  },[device,attempt]);

  function restart(next = '') {
    setInfo(null);
    setError('');
    setCopy('');
    setDevice(next);
    setAttempt(n => n+1);
  }
  const mirror = info?.settings.facingMode === 'user';
  function capture() {
    const source = video.current;
    if (!source.videoWidth || !source.videoHeight) return;
    const canvas = document.createElement('canvas');
    canvas.width = source.videoWidth;
    canvas.height = source.videoHeight;
    const ctx = canvas.getContext('2d');
    if (mirror) ctx.setTransform(-1,0,0,1,canvas.width,0);
    ctx.drawImage(source,0,0);
    onCapture(canvas);
  }
  const index = info?.cameras.findIndex(item => item.deviceId === info.settings.deviceId);
  return <section className="live-camera" aria-label="Camera viewfinder">
    <video ref={video} autoPlay muted playsInline aria-label="Live camera" style={{transform:mirror ? 'scaleX(-1)' : undefined}} />
    <button className="lens-close" aria-label="Close camera" onClick={onClose}><FiX /></button>
    {error ? <div className="lens-message">
      <FiCameraOff /><p role="alert">{error}</p>
      <div className="ss-row"><button className="primary" onClick={() => restart()}>Try again</button>{gallery}</div>
      {navigator.maxTouchPoints > 0 && <label className="upload">Use device camera
        <input type="file" accept="image/*" capture="environment" onChange={e => onFile(e.target.files[0])} />
      </label>}
      <button className="copy-camera-link" onClick={async () => {
        try { await navigator.clipboard.writeText(window.location.href); setCopy('Link copied'); }
        catch { setCopy('Copy the address from your browser’s address bar.'); }
      }}>{copy || 'Copy link to open in another browser'}</button>
    </div> : <>
      {!info && <p className="lens-message" role="status">Waiting for camera access…</p>}
      <div className="lens-controls">
        {gallery}
        <button className="shutter" aria-label="Take photo" disabled={!info} onClick={capture} />
        {info?.cameras.length > 1 && <button aria-label="Switch camera"
          onClick={() => restart(info.cameras[(index+1)%info.cameras.length].deviceId)}><FiRefreshCw /></button>}
      </div>
    </>}
  </section>;
}
