import { useCallback, useRef, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firestore';
import SearchContext from './SearchContext';

export const SearchProvider = ({ children }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState(null);

  const requestId = useRef(0);

  const searchPosts = useCallback(async (queryText) => {
    const id = ++requestId.current;
    const term = queryText.trim().toLowerCase();
    if (!term) {
      setSearchResults([]);
      setIsSearching(false);
      setError(null);
      return;
    }

    setIsSearching(true);
    setError(null);

    try {
      const postsRef = collection(db, 'posts');
      const q = query(
        postsRef,
        where('keywords', 'array-contains-any', term.split(/\s+/))
      );
      
      const querySnapshot = await getDocs(q);
      if (id !== requestId.current) return;
      const results = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setSearchResults(results);
    } catch (err) {
      if (id !== requestId.current) return;
      console.error('Error searching posts:', err);
      setError('Failed to search posts. Please try again.');
    } finally {
      if (id === requestId.current) setIsSearching(false);
    }
  }, []);

  const clearSearch = useCallback(() => {
    requestId.current++;
    setIsSearching(false);
    setSearchQuery('');
    setSearchResults([]);
    setError(null);
  }, []);

  return (
    <SearchContext.Provider
      value={{
        searchQuery,
        setSearchQuery,
        searchResults,
        isSearching,
        error,
        searchPosts,
        clearSearch,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
};

