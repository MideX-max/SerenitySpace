import React, { useState, useEffect } from 'react';
import { useSearch } from './SearchContext';
import { Link } from 'react-router-dom';
import './Search.css';

const Search = () => {
  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    error,
    searchPosts,
    clearSearch,
  } = useSearch();

  const [isFocused, setIsFocused] = useState(false);

  // Debounce search input
  useEffect(() => {
    if (!searchQuery) {
      clearSearch();
      return;
    }
    const timerId = setTimeout(() => searchPosts(searchQuery), 500);
    return () => clearTimeout(timerId);
  }, [searchQuery, searchPosts, clearSearch]);

  const handleInputChange = (e) => {
    setSearchQuery(e.target.value);
  };

  return (
    <div className="search-container">
      <div className="search-input-container">
        <input
          type="text"
          value={searchQuery}
          onChange={handleInputChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          placeholder="Search posts..."
          className="search-input"
          aria-label="Search posts"
        />
        {searchQuery && (
          <button 
            onClick={clearSearch}
            className="clear-search"
            aria-label="Clear search"
          >
            &times;
          </button>
        )}
      </div>

      {(isSearching || searchResults.length > 0 || error) && isFocused && (
        <div className="search-results">
          {isSearching ? (
            <div className="search-loading">
              <div className="spinner"></div>
              <span>Searching...</span>
            </div>
          ) : error ? (
            <div className="error-message">{error}</div>
          ) : searchResults.length > 0 ? (
            <ul className="results-list">
              {searchResults.map((post) => (
                <li key={post.id} className="result-item">
                  <Link 
                    to={`/post/${post.id}`} 
                    className="result-link"
                    onClick={clearSearch}
                  >
                    <h4 className="result-title">{post.title}</h4>
                    {post.excerpt && (
                      <p className="result-excerpt">{post.excerpt}</p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : searchQuery ? (
            <div className="no-results">No results found for "{searchQuery}"</div>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default Search;
