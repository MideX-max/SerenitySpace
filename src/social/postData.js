import { topics } from './sample.js';

export const day = 86400000;
export const photoLimit = 600000;
export const hashtag = /#[\p{L}\p{N}_]+/gu;
export const extractTags = text => [...new Set((text.match(hashtag) || []).map(tag => tag.slice(1).toLowerCase()))];
export const topicChoices = ['Personal', ...topics];
export function normalizeTopic(value) {
  const topic = value.trim().replace(/\s+/g,' ') || 'Personal';
  if (topic.length > 32) throw new Error('Use up to 32 characters for your topic.');
  return topicChoices.find(item => item.toLowerCase() === topic.toLowerCase()) || topic;
}

export function postFields({text, image = '', topic = 'Personal', story = false}) {
  const caption = text.trim();
  if (!caption && !image) throw new Error('Write something or add a photo.');
  if (story && !image) throw new Error('Add a photo to your story.');
  if (caption.length > 3000) throw new Error('Use at most 3,000 characters.');
  if (image && (!image.startsWith('data:image/jpeg;base64,') || image.length > photoLimit)) {
    throw new Error('Choose a smaller photo.');
  }
  const tags = extractTags(caption);
  if (tags.length > 30) throw new Error('Use up to 30 different hashtags.');
  return { text:caption, tags, topic:story ? 'Personal' : normalizeTopic(topic), story, image };
}

export function presentPost(record, uid, now) {
  const minutes = Math.max(0, Math.floor((now - record.createdAt) / 60000));
  const age = minutes < 1 ? 'Just now' : minutes < 60 ? minutes + 'm' :
    minutes < 1440 ? Math.floor(minutes / 60) + 'h' : Math.floor(minutes / 1440) + 'd';
  return { ...record, age, minutes, author:record.uid === uid ? 'me' : record.uid,
    images:record.image ? [record.image] : [], alt:record.text || 'Shared photo',
    likes:0, replies:0, shares:0 };
}

// Keep photos bounded so the post and its media can commit as one Firestore document.
export async function openPhoto(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 15*1024*1024) {
    throw new Error('Choose a JPG, PNG or WebP file under 15 MB.');
  }
  const image = await createImageBitmap(file).catch(() => null);
  if (!image) throw new Error('This photo could not be opened.');
  return image;
}

export function cropArea(width,height,aspect) {
  const w = aspect ? Math.min(width,height*aspect) : width;
  const h = aspect ? Math.min(height,width/aspect) : height;
  return [(width-w)/2,(height-h)/2,w,h];
}

export function renderPhoto(image, aspect = 0, filter = 'none', maxEdge = 1600) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const [x,y,w,h] = cropArea(image.width,image.height,aspect);
  for (const edge of [maxEdge,1280,960,720]) {
    const scale = Math.min(1,edge / Math.max(w,h));
    canvas.width = Math.max(1,Math.round(w*scale));
    canvas.height = Math.max(1,Math.round(h*scale));
    context.fillStyle = 'white';
    context.fillRect(0,0,canvas.width,canvas.height);
    context.filter = filter;
    context.drawImage(image,x,y,w,h,0,0,canvas.width,canvas.height);
    const src = canvas.toDataURL('image/jpeg',.84);
    if (src.startsWith('data:image/jpeg;') && src.length <= photoLimit) return src;
  }
  throw new Error('Choose a smaller photo.');
}
