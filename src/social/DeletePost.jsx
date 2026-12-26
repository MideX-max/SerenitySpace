import { useState } from 'react';
import { FiTrash2 } from 'react-icons/fi';
import { Modal } from './Shared';

export default function DeletePost({ space, id, kind = 'post', onDeleted }) {
  const [confirm,setConfirm] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const close = () => { if (!busy) setConfirm(false); };
  async function remove() {
    setBusy(true);
    setError('');
    try {
      await space.remove(id);
      onDeleted?.();
      space.setNotice(kind === 'story' ? 'Story deleted' : 'Post deleted');
    } catch {
      setError('Could not delete this ' + kind + '. Please try again.');
      setBusy(false);
    }
  }
  return <>
    <button className="nav-item" onClick={() => setConfirm(true)}><FiTrash2 /> Delete {kind}</button>
    {confirm && <Modal title={'Delete ' + kind + '?'} close={close}>
      <p>This permanently removes your {kind}. You can’t undo this.</p>
      {error && <p role="alert">{error}</p>}
      <div className="ss-between">
        <button disabled={busy} onClick={close}>Cancel</button>
        <button disabled={busy} className="primary" onClick={remove}>{busy ? 'Deleting…' : 'Delete'}</button>
      </div>
    </Modal>}
  </>;
}
