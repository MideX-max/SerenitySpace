import React, { useState } from 'react';
import './Register.css';
import ocean from '../assets/ocean.jpg';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../firebaseConfig';
import { normalizeHandle } from '../Profile/profileData';
import { db } from '../firestore';
import { signOut } from 'firebase/auth';
import { accountError, createLogin, finishRegistration } from './account';

const Register = ({ setRegistering, resumeUser = null }) => {
  const navigate = useNavigate();

  // Form state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [account, setAccount] = useState(resumeUser);
  React.useEffect(() => () => setRegistering?.(false), [setRegistering]);

  // Email/Password Signup
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    
    let handle;
    try { handle = normalizeHandle(username); }
    catch (err) { setError(err.message); return; }
    if (!account && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    // Validate password length
    if (!account && password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    setRegistering?.(true);

    let user = account;
    try {
      if (!user) user = await createLogin(auth, db, email, password);
      setAccount(user);
      setPassword('');
      setConfirmPassword('');
      await finishRegistration(auth, db, user.uid, handle);

      // Redirect to home page after successful registration
      navigate('/homepage', {
        replace:true,
        state: { message: 'Registration successful! Welcome to our platform.' } 
      });
    } catch (err) {
      if (!user) setRegistering?.(false);
      setError(accountError(err, user ? 'username' : 'register'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-container">
      <div 
        className="bg-image-3" 
        style={{ backgroundImage: `url(${ocean})` }}
      ></div>
      
      <div className="overlay-3">
        <div className="register-content">
          <h1>{account ? 'Choose your username' : 'Create Account'}</h1>
          
          {error && (
            <div role="alert" className="error-message" style={{
              color: '#ff6b6b', 
              marginBottom: '15px',
              textAlign: 'center',
              maxWidth: '300px'
            }}>
              {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Username"
              autoComplete="username"
              disabled={loading}
              maxLength={25}
              autoCapitalize="none"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(''); }}
              required
            />
            
            {!account && <>
            <input
              type="email"
              placeholder="Email"
              autoComplete="email"
              disabled={loading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            
            <input
              type="password"
              placeholder="Password (min 6 characters)"
              autoComplete="new-password"
              disabled={loading}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
            
            <input
              type="password"
              placeholder="Confirm Password"
              autoComplete="new-password"
              disabled={loading}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={6}
              required
            />
            
            </>}
            <button 
              type="submit" 
              disabled={loading}
              style={{
                opacity: loading ? 0.7 : 1,
                cursor: loading ? 'not-allowed' : 'pointer',
                backgroundColor: '#4a90e2',
                color: 'white',
                border: 'none',
                padding: '12px',
                borderRadius: '6px',
                marginTop: '10px',
                width: '100%',
                fontSize: '16px',
                fontWeight: 'bold',
                transition: 'background-color 0.3s ease'
              }}
              onMouseOver={e => !loading && (e.target.style.backgroundColor = '#357abd')}
              onMouseOut={e => !loading && (e.target.style.backgroundColor = '#4a90e2')}
            >
              {loading ? 'Saving…' : account ? 'Save username' : 'Sign Up'}
            </button>
          </form>

          {account ? <p>
            <Link to="/login" onClick={async e => {
              e.preventDefault();
              if (loading) return;
              try {
                await signOut(auth);
                navigate('/login', {replace:true});
              } catch { setError('Could not sign out. Please try again.'); }
            }}>Sign out</Link>
          </p> : <p style={{
            marginTop: '15px', 
            textAlign: 'center',
            color: 'white'
          }}>
            Already have an account?{' '}
            <Link to="/login" style={{ 
              color: '#4a90e2', 
              textDecoration: 'none',
              fontWeight: 'bold'
            }}>
              Login here
            </Link>
          </p>}
        </div>
      </div>
    </div>
  );
};

export default Register;
