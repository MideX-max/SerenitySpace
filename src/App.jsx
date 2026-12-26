import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { auth } from './firebaseConfig';
import { onAuthStateChanged } from 'firebase/auth';
import Loading from './Components/Loading';

// Lazy load components for better performance
const Homeauth = React.lazy(() => import('./Authentication/Homeauth'));
const Login = React.lazy(() => import('./Authentication/Login'));
const Register = React.lazy(() => import('./Authentication/Register'));
const SocialLayout = React.lazy(() => import('./social/SocialLayout'));
const Homepage = React.lazy(() => import('./Components/Homepage'));
const Profile = React.lazy(() => import('./Profile/Profile'));
const Discover = React.lazy(() => import('./social/Discover'));
const Inbox = React.lazy(() => import('./social/Inbox'));
const ProtectedRoute = React.lazy(() => import('./Components/ProtectedRoute'));
const About = React.lazy(() => import('./Pages/About'));
const CreatePost = React.lazy(() => import('./Pages/CreatePost'));
const PageNotFound = React.lazy(() => import('./Components/PageNotFound'));

function LoginRoute({ user }) {
  const { state } = useLocation();
  if (!user) return <Login />;
  const from = state?.from;
  return <Navigate to={typeof from === 'string' && /^\/[a-z]/.test(from) ? from : '/homepage'} replace />;
}

function socialRoutes(uid) {
  return (
    <Route path="/" element={<SocialLayout key={uid} />}>
      <Route path="profile" element={<Profile />} />
      <Route path="creator/:handle" element={<Profile />} />
      {['homepage', 'posts', 'saved', 'post/:id'].map(path =>
        <Route key={path} path={path} element={<Homepage />} />
      )}
      {['explore', 'categories', 'communities'].map(path =>
        <Route key={path} path={path} element={<Discover section={path} />} />
      )}
      <Route path="messages" element={<Inbox />} />
      <Route path="notifications" element={<Inbox notifications />} />
      <Route path="create-post" element={<CreatePost />} />
      <Route path="about" element={<About />} />
    </Route>
  );
}

const App = () => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  if (loading) {
    return <Loading />;
  }

  return (
    <React.Suspense fallback={<Loading />}>
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={user ? <Navigate to="/homepage" replace /> : <Homeauth />} />
          <Route path="/preview/*" element={<Navigate to={user ? '/homepage' : '/'} replace />} />
          <Route 
            path="/login" 
            element={<LoginRoute user={user} />}
          />
          <Route 
            path="/register" 
            element={!user || registering ? <Register setRegistering={setRegistering} /> : <Navigate to="/homepage" />}
          />
          
          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            {socialRoutes(user?.uid)}
          </Route>
          
          {/* 404 route */}
          <Route path="*" element={<PageNotFound />} />
        </Routes>
      </BrowserRouter>
    </React.Suspense>
  );
};

export default App;
