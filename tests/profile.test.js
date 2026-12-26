import test from 'node:test';
import assert from 'node:assert/strict';
import { accountProfile, connections, validateProfile, webLink } from '../src/Profile/profileData.js';
const defaultGuest = { ...accountProfile(null), handle:'member', name:'Member' };

test('profile writes contain edited fields only and normalize usernames and links', () => {
  const result = validateProfile({ ...defaultGuest, name:' Maya ', handle:' @My_Name ',
    links:['example.org','https://example.org/',''], email:'private@example.org' });
  assert.equal(result.name,'Maya');
  assert.equal(result.handle,'my_name');
  assert.deepEqual(result.links,['https://example.org/']);
  assert.equal('email' in result,false);
  assert.equal('id' in result,false);
  assert.equal(validateProfile({...defaultGuest,handle:'Amara'}).handle,'amara');
  for (const handle of ['x','bad name','a'.repeat(25)]) {
    assert.throws(() => validateProfile({...defaultGuest,handle}));
  }
});

test('links reject unsafe protocols, credentials and invalid addresses', () => {
  for (const input of ['javascript:alert(1)','data:text/html,example.org','https://one:two@example.org','not a URL']) {
    assert.equal(webLink(input),'');
    assert.throws(() => validateProfile({...defaultGuest,links:[input]}));
  }
});

test('registration records load without copying private account data', () => {
  const user = {email:'private@example.org', photoURL:'https://example.org/avatar.jpg'};
  const profile = accountProfile(user,{username:'river',email:user.email,avatar:'',links:['javascript:bad()']});
  assert.equal(profile.name,'river');
  assert.equal(profile.handle,'river');
  assert.equal(profile.avatar,'');
  assert.equal('email' in profile,false);
  assert.deepEqual(profile.links,[]);
  assert.equal(accountProfile(user).name,'You');
});

test('the follow list contains only members selected this session', () => {
  const other = {id:'other'};
  const space = {me:defaultGuest, following:[other.id],author:id => id === other.id ? other : undefined};
  assert.deepEqual(connections(defaultGuest,space).following,[other]);
  assert.deepEqual(connections(other,space).followers,[defaultGuest]);
  space.following = [];
  assert.deepEqual(connections(other,space).followers,[]);
  assert.deepEqual(connections(defaultGuest,space).followers,[]);
});
