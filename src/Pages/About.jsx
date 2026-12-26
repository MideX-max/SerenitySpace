import { Link, useOutletContext } from 'react-router-dom';

export default function About() {
  const { url } = useOutletContext();
  return <section className="surface rail-card">
    <h1>About Serenity Space</h1>
    <p>Share a moment from your day, swap ideas with people who share your interests, or discover something new.</p>
    <p className="muted">Members can see your published posts and profile. Reactions, replies, saves and follows last only for this session. Use More to send feedback.</p>
    <Link className="accent" to={url('homepage')}>Back to feed</Link>
  </section>;
}
