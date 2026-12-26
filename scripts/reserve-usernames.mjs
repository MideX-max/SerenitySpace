import { normalizeHandle } from '../src/Profile/profileData.js';

// Read only the fields needed to reconcile accounts. Never copy private profile data.
export function planReservations(users, profiles, claims) {
  const issues = [];
  const planned = new Map();
  for (const [uid,name] of profiles) {
    if (!name || claims.get(name) !== uid) issues.push('Unmatched profile ' + uid);
  }
  for (const [name,uid] of claims) {
    if (profiles.get(uid) !== name) issues.push('Unmatched reservation ' + name);
  }
  for (const [uid,value] of users) {
    if (profiles.has(uid)) continue;
    let name;
    try { name = normalizeHandle(value); }
    catch { issues.push('Invalid legacy username for ' + uid); continue; }
    const owner = claims.get(name) || planned.get(name);
    if (owner) issues.push('Conflicting username ' + name + ' for ' + owner + ' and ' + uid);
    else planned.set(name,uid);
  }
  return {issues,planned};
}

export async function reserveNames({project,token,emulator = false,apply = false}) {
  if (!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project || '')) throw Error('Specify a Firebase project ID.');
  if (emulator && project !== 'demo-serenity') throw Error('Use demo-serenity for local tests.');
  if (!emulator && !token) throw Error('Set FIRESTORE_MIGRATION_TOKEN to a short-lived administrator access token.');
  const root = 'projects/' + project + '/databases/(default)/documents';
  const host = emulator ? 'http://127.0.0.1:8188' : 'https://firestore.googleapis.com';
  async function request(path,body) {
    const result = await fetch(host + '/v1/' + root + path,{
      headers:{Authorization:'Bearer ' + (emulator ? 'owner' : token),'Content-Type':'application/json'},
      method:body ? 'POST' : 'GET',body:body && JSON.stringify(body),
    });
    if (!result.ok) throw Error('Firestore returned ' + result.status + '. Check permissions and rerun the dry run.');
    return result.json();
  }
  async function list(collection,field) {
    const rows = new Map();
    let cursor;
    do {
      const query = new URLSearchParams({pageSize:'300','mask.fieldPaths':field});
      if (cursor) query.set('pageToken',cursor);
      const result = await request('/' + collection + '?' + query);
      for (const row of result.documents || []) {
        rows.set(row.name.split('/').at(-1),row.fields?.[field]?.stringValue);
      }
      cursor = result.nextPageToken;
    } while (cursor);
    return rows;
  }
  const plan = planReservations(await list('users','username'),await list('profiles','username'),await list('usernames','uid'));
  if (!apply || plan.issues.length) return plan;
  const create = (path,fields) => ({update:{name:root + '/' + path,fields},currentDocument:{exists:false}});
  for (const [name,uid] of plan.planned) {
    await request(':commit',{writes:[
      create('usernames/' + name,{uid:{stringValue:uid}}),
      create('profiles/' + uid,{username:{stringValue:name},pending:{booleanValue:true}}),
    ]});
  }
  return plan;
}
