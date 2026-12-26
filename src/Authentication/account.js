import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { covers, normalizeHandle } from '../Profile/profileData.js';
import { claimProfile } from '../Profile/claims.js';

export function login(auth, email, password) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

// Auth and Firestore cannot share a transaction. Check the deployed registration
// rules before creating a login. This read never sends the proposed username.
export async function createLogin(auth, db, email, password) {
  let timer;
  try {
    await Promise.race([
      getDocFromServer(doc(db, 'registrationStatus', 'v1')),
      new Promise((_,reject) => { timer = setTimeout(reject, 10000); }),
    ]);
  } catch {
    throw Object.assign(new Error('Registration is unavailable. No new account was created. Please try again later.'),
      {code:'registration/unavailable'});
  } finally {
    clearTimeout(timer);
  }
  return (await createUserWithEmailAndPassword(auth, email.trim(), password)).user;
}

export async function finishRegistration(auth, db, uid, input) {
  if (auth.currentUser?.uid !== uid) {
    throw Object.assign(new Error('Please sign in again to finish registration.'), {code:'registration/session'});
  }
  const handle = normalizeHandle(input);
  return claimProfile(db, uid, {
    name:handle, handle, bio:'', location:'', links:[], avatar:'', cover:covers[0],
  }, {createOnly:true});
}

export function accountError(error, step) {
  switch (error.code) {
    case 'registration/unavailable':
    case 'registration/session':
    case 'profile/taken':
      return error.message;
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-login-credentials':
      return 'Invalid email or password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please try again later.';
    case 'auth/email-already-in-use':
      return 'This email is already registered. Log in to continue or finish setting up your username.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Use a stronger password with at least 6 characters.';
    case 'auth/network-request-failed':
      return 'Check your internet connection and try again.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact support.';
    case 'auth/operation-not-allowed':
      return 'Email and password sign-in is currently unavailable.';
    case 'permission-denied':
      return 'Your email sign-in is ready, but the profile service denied the save. Please try again later.';
  }
  if (step === 'username') return 'Your email sign-in is ready. We couldn’t confirm your username. Check your connection and retry.';
  return step === 'login' ? 'Could not log in. Please try again.' : 'Could not register. Please try again.';
}
