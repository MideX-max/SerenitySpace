// This suite always targets a loopback emulator, never a configured app.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { reserveNames } from '../scripts/reserve-usernames.mjs';
import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator, getDoc, doc, setDoc, deleteDoc,
  serverTimestamp, terminate, setLogLevel } from 'firebase/firestore';
import { claimProfile } from '../src/Profile/claims.js';
import { covers } from '../src/Profile/profileData.js';
import { publishPost, watchPosts, deletePost } from '../src/social/postStore.js';
import { postFields } from '../src/social/postData.js';

const suffix = randomUUID().slice(0,8);
const project = 'demo-serenity';
const host = 'http://127.0.0.1:8188';
const headers = { Authorization:'Bearer owner','Content-Type':'application/json' };
const content = await readFile(new URL('../firestore.rules',import.meta.url),'utf8');
const rules = await fetch(host + '/emulator/v1/projects/' + project + ':securityRules',{
  method:'PUT',headers,body:JSON.stringify({rules:{files:[{name:'firestore.rules',content}]}}),
});
assert.ok(rules.ok,await rules.text());
const clients = [];
function client(uid) {
  const app = initializeApp({projectId:'demo-serenity'},uid || 'visitor');
  const db = getFirestore(app);
  connectFirestoreEmulator(db,'127.0.0.1',8188,uid ? {mockUserToken:{sub:uid}} : {});
  clients.push({app,db});
  return db;
}
setLogLevel('silent');
const a = 'a' + suffix, b = 'b' + suffix;
const first = client(a), second = client(b), guest = client();
const profile = {name:'River',handle:'river_' + suffix,avatar:'',bio:'',location:'',links:[],cover:covers[0]};
const denied = operation => assert.rejects(operation, error => error.code === 'permission-denied');
try {
  const oldId = 'legacy_' + suffix;
  const legacy = client(oldId);
  const seed = await fetch(host + '/v1/projects/' + project + '/databases/(default)/documents/users/' + oldId,{
    method:'PATCH',headers,body:JSON.stringify({fields:{username:{stringValue:oldId.toUpperCase()},bio:{stringValue:'private'}}}),
  });
  assert.ok(seed.ok,await seed.text());
  const local = {project,emulator:true};
  assert.equal((await reserveNames(local)).planned.get(oldId),oldId);
  const pending = doc(first,'profiles',oldId);
  assert.equal((await getDoc(pending)).exists(),false);
  assert.deepEqual((await reserveNames({...local,apply:true})).issues,[]);
  assert.deepEqual((await getDoc(pending)).data(),{pending:true,username:oldId});
  assert.equal((await reserveNames(local)).planned.size,0);
  await denied(publishPost(legacy,oldId,postFields({text:'pending'})));
  await assert.rejects(claimProfile(first,a,{...profile,handle:oldId}),{code:'profile/taken'});
  await claimProfile(legacy,oldId,{...profile,handle:'updated_' + suffix});
  assert.equal((await getDoc(doc(first,'usernames',oldId))).exists(),false);
  console.log('Passed migration dry run, private fields, idempotence, pending profile and rename checks');
  const results = await Promise.allSettled([claimProfile(first,a,profile),
    claimProfile(second,b,{...profile,handle:profile.handle.toUpperCase()})]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length,1,JSON.stringify(results));
  assert.equal(results.find(r => r.status === 'rejected').reason.code,'profile/taken');
  const [owner,uid,other,otherId] = results[0].status === 'fulfilled' ? [first,a,second,b] : [second,b,first,a];
  const claim = doc(other,'usernames',profile.handle);
  await denied(setDoc(claim,{uid:otherId}));
  await denied(deleteDoc(claim));
  await denied(deleteDoc(doc(owner,'usernames',profile.handle)));
  await denied(setDoc(doc(other,'profiles',otherId),{...((await getDoc(doc(owner,'profiles',uid))).data()),updatedAt:serverTimestamp()}));
  await denied(getDoc(doc(other,'users',uid)));
  const jpeg = 'data:image/jpeg;base64,';
  const custom = {...profile,handle:'new_' + suffix,cover:jpeg + 'A'.repeat(340000),
    links:Array.from({length:5},(_,i) => 'https://example.org/' + i)};
  await claimProfile(owner,uid,custom);
  const saved = (await getDoc(doc(other,'profiles',uid))).data();
  assert.equal(saved.cover,custom.cover);
  assert.deepEqual(saved.links,custom.links);
  await denied(claimProfile(owner,uid,{...custom,links:['javascript:bad()']}));
  assert.equal((await getDoc(claim)).exists(),false);
  await claimProfile(other,otherId,profile);
  console.log('Passed concurrent claims, rename, release, ownership and private-record checks');
  const report = doc(owner,'feedback',suffix);
  const feedback = {uid,category:'Bug',page:'create-post',message:'Camera\npermission issue',createdAt:serverTimestamp()};
  await denied(setDoc(doc(guest,'feedback',suffix),feedback));
  await denied(setDoc(doc(other,'feedback',suffix),feedback));
  await denied(setDoc(report,{...feedback,message:'  '}));
  await denied(setDoc(report,{...feedback,message:'x'.repeat(1501)}));
  await denied(setDoc(report,{...feedback,extra:'private'}));
  await setDoc(report,feedback);
  await denied(getDoc(report));
  await denied(getDoc(doc(other,'feedback',suffix)));
  await denied(setDoc(report,feedback));
  await denied(deleteDoc(report));
  console.log('Passed feedback submission, validation, privacy and ownership checks');
  const fields = postFields({text:'Test #Travel ' + suffix,image:jpeg + 'A'.repeat(590000)});
  const observed = new Promise((resolve,reject) => {
    const timeout = setTimeout(() => {stop();reject(new Error('Live post missing'));},12000);
    const stop = watchPosts(other,{count:20},posts => {
      const post = posts.find(p => p.text === fields.text);
      if (post) { clearTimeout(timeout); stop(); resolve(post); }
    },reject);
  });
  const id = await publishPost(owner,uid,fields);
  const post = await observed;
  assert.equal(post.id,id);
  assert.deepEqual(post.tags,['travel']);
  assert.equal(post.image,fields.image);
  await denied(getDoc(doc(guest,'posts',id)));
  await denied(publishPost(other,uid,fields));
  await denied(deletePost(other,id));
  await deletePost(owner,id);
  assert.equal((await getDoc(doc(other,'posts',id))).exists(),false);
  console.log('Passed live cross-account delivery, photo, hashtag, signed-out access, spoofing and delete checks');
} finally {
  await Promise.all(clients.map(async ({db,app}) => { await terminate(db); await deleteApp(app); }));
}
