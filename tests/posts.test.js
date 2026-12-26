import test from 'node:test';
import assert from 'node:assert/strict';
import { cropArea, day, postFields, presentPost, photoLimit } from '../src/social/postData.js';
import { planReservations } from '../scripts/reserve-usernames.mjs';
import { accountProfile, validateProfile } from '../src/Profile/profileData.js';

const image = 'data:image/jpeg;base64,/9j/2Q==';

test('custom topics are saved, trimmed and constrained to the database limit', () => {
  const posted = topic => postFields({text:'Hello',topic}).topic;
  assert.equal(posted('  Street   fashion '),'Street fashion');
  assert.equal(posted('旅行'),'旅行');
  assert.equal(posted('aNiMe'),'Anime');
  assert.equal(posted('   '),'Personal');
  assert.throws(() => posted('a'.repeat(33)));
});

test('square and story crops use the center of the original photo', () => {
  assert.deepEqual(cropArea(1200,800,1),[200,0,800,800]);
  assert.deepEqual(cropArea(1200,800,9/16),[375,0,450,800]);
  assert.deepEqual(cropArea(800,1200,0),[0,0,800,1200]);
});

test('custom covers and five distinct links survive editing', () => {
  const links = Array.from({length:5},(_,i) => 'https://example.org/' + i);
  const profile = validateProfile({...accountProfile(null),handle:'new_member',links,cover:image});
  assert.deepEqual(profile.links,links);
  assert.equal(profile.cover,image);
  assert.throws(() => validateProfile({...profile,links:[...links,'example.com']}));
  assert.throws(() => validateProfile({...profile,cover:'data:text/html,hello'}));
  assert.throws(() => validateProfile({...profile,handle:'__reserved__'}));
});

test('migration flags conflicting names and skips previously reserved profiles', () => {
  const users = new Map([['one',' @Rise '],['two','RISE'],['three','bad name']]);
  assert.equal(planReservations(users,new Map(),new Map()).issues.length,2);
  users.delete('two');
  users.delete('three');
  const plan = planReservations(users,new Map(),new Map());
  assert.deepEqual([...plan.planned],[['rise','one']]);
  const next = planReservations(users,new Map([['one','rise']]),plan.planned);
  assert.equal(next.planned.size,0);
  assert.deepEqual(next.issues,[]);
});

test('captions normalize duplicate hashtags, preserve text and support multiple scripts', () => {
  const text = 'Day one #Art #ART #旅行 #my_day';
  assert.deepEqual(postFields({text:' ' + text + ' '}),
    {text,tags:['art','旅行','my_day'],image:'',story:false,topic:'Personal'});
});

test('invalid and oversized posts are rejected before writes', () => {
  for (const input of [{text:' '},{text:'story',story:true},{text:'x'.repeat(3001)},
    {text:Array.from({length:31},(_,i) => '#' + i).join(' ')},
    {text:'',image:'https://example.org/image.jpg'},{text:'',image:image + 'a'.repeat(photoLimit)}]) {
    assert.throws(() => postFields(input));
  }
});

test('photos retain ownership and age across feed and profile views', () => {
  const post = {...postFields({text:'',image,story:true}),uid:'one',createdAt:day};
  assert.equal(presentPost(post,'one',day).author,'me');
  const view = presentPost(post,'two',day * 2);
  assert.equal(view.author,'one');
  assert.equal(view.age,'1d');
  assert.deepEqual(view.images,[image]);
});
