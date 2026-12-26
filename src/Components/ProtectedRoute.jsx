import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { auth } from "../firebaseConfig";
import { useAuthState } from "react-firebase-hooks/auth";

const ProtectedRoute = ({ children }) => {
  const [user, loading] = useAuthState(auth);
  const { pathname, search, hash } = useLocation();

  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/login" state={{from:pathname + search + hash}} replace />;

  return children ?? <Outlet />;
};

export default ProtectedRoute;
