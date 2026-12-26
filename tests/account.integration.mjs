// Disposable accounts in the Auth and Firestore emulators only.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, signOut } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, getDocFromServer, doc, terminate, setLogLevel } from 'firebase/firestore';
import { createLogin, login, finishRegistration, accountError } from '../src/Authentication/account.js';

const app = initializeApp({projectId:'demo-serenity',apiKey:'demo-only'});
const auth = getAuth(app);
connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
const db = getFirestore(app);
connectFirestoreEmulator(db,'127.0.0.1',8188);
setLogLevel('silent');
const suffix = randomUUID().slice(0,8);
const email = suffix + '@example.test';
const password = randomUUID();
const username = 'avalin' + suffix;
const read = (collection,id) => getDocFromServer(doc(db,collection,id));
try {
  await assert.rejects(read('usernames',username),{code:'permission-denied'});
  const first = await createLogin(auth,db,'  ' + email,password);
  await finishRegistration(auth,db,first.uid,username);
  assert.equal((await read('usernames',username)).data().uid,first.uid);
  await finishRegistration(auth,db,first.uid,'other_' + suffix);
  assert.equal((await read('profiles',first.uid)).data().username,username);
  await signOut(auth);
  await assert.rejects(createLogin(auth,db,email,password),{code:'auth/email-already-in-use'});
  await assert.rejects(login(auth,email,randomUUID()),err =>
    accountError(err,'login') === 'Invalid email or password.');
  assert.equal((await login(auth,' ' + email,password)).user.uid,first.uid);
  console.log('Passed registration, safe retry, duplicate email, wrong password and login');
  await signOut(auth);
  const secondEmail = 'retry-' + email;
  const second = await createLogin(auth,db,secondEmail,password);
  await assert.rejects(finishRegistration(auth,db,second.uid,username.toUpperCase()),{code:'profile/taken'});
  await signOut(auth);
  await login(auth,secondEmail,password);
  assert.equal((await read('profiles',second.uid)).exists(),false);
  assert.equal((await read('users',second.uid)).exists(),false);
  await finishRegistration(auth,db,second.uid,'new_' + suffix);
  assert.equal((await read('usernames','new_' + suffix)).data().uid,second.uid);
  assert.equal((await read('usernames',username)).data().uid,first.uid);
  console.log('Passed conflict, interrupted signup, same-account recovery and ownership');
  await signOut(auth);
  const unavailable = getFirestore(app,'unavailable');
  connectFirestoreEmulator(unavailable,'127.0.0.1',1);
  try {
    await assert.rejects(createLogin(auth,unavailable,'blocked-' + email,password),{code:'registration/unavailable'});
    assert.equal(auth.currentUser,null);
    console.log('Passed service unavailable check before creating an account');
  } finally { await terminate(unavailable); }
} finally {
  await terminate(db);
  await deleteApp(app);
}
