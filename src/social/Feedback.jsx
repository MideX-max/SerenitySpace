import { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firestore';

export default function Feedback({ page, uid, sent }) {
  const [category,setCategory] = useState('Bug');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (!message.trim() || busy) return;
    if (!navigator.onLine) {
      setError('Reconnect before sending your feedback.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await addDoc(collection(db,'feedback'), {
        category, message:message.trim(), page, uid, createdAt:serverTimestamp(),
      });
      sent();
    } catch {
      setError('Feedback could not be sent. Please try again.');
      setBusy(false);
    }
  }
  return <form className="feedback-form" onSubmit={submit}>
    <div className="chips">
      {['Bug','Suggestion','Other'].map(item => <button type="button" key={item}
        disabled={busy} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
    </div>
    <label htmlFor="feedback-message">{category === 'Bug' ? 'What went wrong?' : 'What would you like us to know?'}</label>
    <textarea id="feedback-message" rows={5} maxLength={1500} required disabled={busy}
      value={message} onChange={event => setMessage(event.target.value)}
      placeholder={category === 'Bug' ? 'What did you try and what happened?' : 'Tell us more…'} />
    <small>Only the site team can read this. Your account ID and the current page are included. Leave out passwords and private details.</small>
    {error && <p role="alert">{error}</p>}
    <button className="primary" disabled={busy || !message.trim()}>{busy ? 'Sending…' : 'Send feedback'}</button>
  </form>;
}
