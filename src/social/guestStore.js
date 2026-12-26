// A separate browser database for demo content. Never sync it to a signed-in account.
async function withPosts(mode, action) {
  const db = await new Promise((resolve,reject) => {
    const request = indexedDB.open('serenity-preview',1);
    request.onupgradeneeded = () => request.result.createObjectStore('posts',{keyPath:'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve,reject) => {
      const transaction = db.transaction('posts',mode);
      const request = action(transaction.objectStore('posts'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { db.close(); }
}
export const guestList = () => withPosts('readonly',store => store.getAll());
export const guestAdd = post => withPosts('readwrite',store => store.add(post));
export const guestDelete = id => withPosts('readwrite',store => store.delete(id));
