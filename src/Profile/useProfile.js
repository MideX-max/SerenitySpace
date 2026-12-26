import { useEffect, useState } from 'react';
import { accountProfile, validateProfile } from './profileData';

export default function useProfile(user) {
  const [me,setMe] = useState(() => accountProfile(user));
  const [status,setStatus] = useState('loading');
  const [attempt,setAttempt] = useState(0);
  const [claimed,setClaimed] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    let unsubscribe;
    const fail = () => { if (active) setStatus('error'); };
    import('./profileStore').then(({watchProfile}) => {
      if (!active) return;
      unsubscribe = watchProfile(user.uid, (data, reserved) => {
        if (!active) return;
        setMe(accountProfile(user,data));
        setClaimed(reserved);
        setStatus(data ? 'ready' : 'incomplete');
      }, fail);
    }).catch(fail);
    return () => { active = false; unsubscribe?.(); };
  }, [user,attempt]);

  async function saveProfile(values) {
    const profile = validateProfile(values);
    if (!navigator.onLine) throw new Error('Reconnect before saving your profile.');
    try {
      const {writeProfile} = await import('./profileStore');
      await writeProfile(user.uid,profile);
    } catch (error) {
      if (error.code === 'profile/taken') throw error;
      throw new Error('Could not save your profile. Check your connection and account permissions.');
    }
  }

  return { me, claimed, saveProfile, profileStatus:status,
    retryProfile:() => { setStatus('loading'); setAttempt(n => n + 1); } };
}
