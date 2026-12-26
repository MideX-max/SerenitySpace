import { photo } from '../social/sample.js';

export const covers = [1482193, 189349, 2662116, 374870, 2387873, 3165335];
export const maxLinks = 5;
export const validCover = value => covers.includes(value) ||
  (typeof value === 'string' && value.length <= 350000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value));

export function webLink(raw) {
  const input = raw.trim();
  if (!input || /\s/.test(input)) return '';
  try {
    const url = new URL(input.includes(':') ? input : 'https://' + input);
    if (!['https:', 'http:'].includes(url.protocol) || !url.hostname.includes('.') ||
        url.username || url.password || url.href.length > 300) return '';
    return url.href;
  } catch {
    return '';
  }
}

export function normalizeHandle(input) {
  const handle = input.trim().replace(/^@/, '').toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(handle) || /^__.*__$/.test(handle)) {
    throw new Error('Use 3–24 letters, numbers or underscores for your username.');
  }
  return handle;
}

export function validateProfile(values) {
  const name = values.name.trim();
  const handle = normalizeHandle(values.handle);
  if (!name || name.length > 50) throw new Error('Enter a display name of up to 50 characters.');
  if (!validCover(values.cover)) throw new Error('Choose a different cover photo.');
  const links = values.links.filter(link => link.trim()).map(webLink);
  if (links.some(link => !link) || links.length > maxLinks) throw new Error('Check your links. Use up to five valid web addresses.');
  return { name, handle, bio:values.bio.trim(), location:values.location.trim(),
    avatar:values.avatar || '', cover:values.cover, links:[...new Set(links)] };
}

// Extract only profile fields. Registration records also contain private account data.
export function accountProfile(user, data = {}) {
  const value = key => typeof data[key] === 'string' ? data[key].trim() : '';
  const username = value('username');
  return {
    id:'me', name:value('displayName') || user?.displayName || username || 'You',
    handle:username || 'me', bio:value('bio'), location:value('location'),
    avatar:typeof data.avatar === 'string' ? data.avatar : user?.photoURL || '',
    cover:validCover(data.cover) ? data.cover : covers[0],
    links:Array.isArray(data.links) ? data.links.filter(link => typeof link === 'string').map(webLink).filter(Boolean).slice(0,maxLinks) : [],
  };
}

export function connections(person, space) {
  return {
    followers:space.following.includes(person.id) ? [space.me] : [],
    following:person.id === 'me' ? space.following.map(space.author).filter(Boolean) : [],
  };
}

export const imageSrc = image => typeof image === 'number' ? photo(image) : image;
