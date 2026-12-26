import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/btter.png';
import './Post.css';

const Post = () => {
  return (
    <div className="post-page">
      {/* Header (same as homepage) */}
      <header className="header">
        <div className="header-container">
          <div className="nav-brand">
            <img src={logo} alt="logo" className="logoi" />
          </div>
          <nav className="nav-menu">
            <Link to="/homepage" className="nav-link">Home</Link>
            <Link to="/posts" className="nav-link active">Posts</Link>
            <Link to="/categories" className="nav-link">Categories</Link>
            <Link to="/about" className="nav-link">About</Link>
          </nav>
        </div>
      </header>

      {/* Post Section */}
      <div className="post-container">
        <h2 className="post-heading">Posts</h2>
        <p className="post-subtitle">Here you can view or create posts</p>

        <Link to="/create-post" className="create-post-btn">
          ➕ Create Post
        </Link>
      </div>
    </div>
  );
};

export default Post;
