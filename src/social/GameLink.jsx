import { useRef, useState } from 'react';
import { IoGameControllerOutline } from 'react-icons/io5';

export default function GameLink() {
  const [position, setPosition] = useState({});
  const drag = useRef(null);
  const moved = useRef(false);

  function start(e) {
    if (!e.isPrimary || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = false;
    drag.current = [e.clientX,e.clientY];
  }

  function move(e) {
    if (!drag.current || !e.isPrimary) return;
    if (Math.hypot(e.clientX - drag.current[0], e.clientY - drag.current[1]) < 5) return;
    moved.current = true;
    setPosition({ left: Math.min(innerWidth - 60, Math.max(12,e.clientX - 23)),
      top: Math.min(innerHeight - 112, Math.max(82,e.clientY - 23)), bottom:'auto', right:'auto' });
  }

  function snap(e) {
    drag.current = null;
    if (!moved.current) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    setPosition({ left: bounds.left < innerWidth / 2 ? 16 : 'auto', top: bounds.top < innerHeight / 2 ? 86 : 'auto' });
  }

  return <a className="ss-game" style={position} aria-label="Open games in a new tab" title="Games"
    href="https://idunnogames.netlify.app/" target="_blank" rel="noopener noreferrer"
    draggable={false} onPointerDown={start} onPointerMove={move} onLostPointerCapture={snap}
    onClick={e => { if (moved.current && e.detail) e.preventDefault(); }}>
    <IoGameControllerOutline />
  </a>;
}
