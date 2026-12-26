import React, { useEffect, useState } from "react";
import "./Loading.css";

const Loading = () => {
  const [online, setOnline] = useState(navigator.onLine);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const checkConnection = () => setOnline(navigator.onLine);
    const timer = setTimeout(() => setSlow(true), 12000);
    window.addEventListener("online", checkConnection);
    window.addEventListener("offline", checkConnection);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", checkConnection);
      window.removeEventListener("offline", checkConnection);
    };
  }, []);

  return (
    <div className="loading-container">
      <div className="loading-logo">
        <img src="/serenity.svg" alt="Serenity Space" />
      </div>
      <h2 className="loading-text">{online ? "Loading…" : "No internet connection ❌"}</h2>
      {slow && <button onClick={() => window.location.reload()}>Reload page</button>}
    </div>
  );
};

export default Loading;
