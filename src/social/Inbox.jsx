import { Link } from 'react-router-dom';

export default function Inbox({ notifications }) {
  return <section className="surface rail-card">
    <h1>{notifications ? 'Notifications' : 'Messages'}</h1>
    <p>{notifications ? 'Notifications are' : 'Private messages are'} coming soon.</p>
    <Link className="accent" to="/homepage">Back to feed</Link>
  </section>;
}
