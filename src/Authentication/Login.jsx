import React, { useState } from 'react';
import './Login.css';
import ocean from '../assets/ocean.jpg';
import { Link } from 'react-router-dom';
import { auth } from '../firebaseConfig';
import { accountError, login } from './account';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    
    if (loading) return;
    if (!email.trim() || !password) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);

    try {
      // App redirects when Firebase has actually delivered the signed-in user.
      await login(auth, email, password);
    } catch (err) {
      setError(accountError(err,'login'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container page-fade">
      <div 
        className="bg-image-3" 
        style={{ backgroundImage: `url(${ocean})` }}
      ></div>

      <div className="overlay-3">
        <div className="register-content">
          <h1>Welcome Back</h1>
          
          {error && (
            <div role="alert" className="error-message">
              {error}
            </div>
          )}
          
          <form onSubmit={handleLogin}>
            <input
              type="email"
              autoComplete="username"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            
            <button 
              type="submit" 
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p>
            Don't have an account? <Link to="/register">Register</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
