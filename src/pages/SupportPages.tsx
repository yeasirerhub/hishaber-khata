import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Headphones, HelpCircle, MessagesSquare, Send, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows } from '../lib/calc';
import { formatDate } from '../lib/format';
import { Badge, Banner, Button, Field, Input, PageHeader } from '../components/ui';

const FAQS: { q: string; a: string }[] = [
  { q: 'How do I add my first transaction?', a: 'Tap “Add transaction” in the top bar or use the plus button on mobile. Pick Income or Expense, enter the amount, choose a wallet and category, then save.' },
  { q: 'What is Pabodibo?', a: 'Pabodibo is the dues ledger. It tracks money you give to and receive from people, and keeps a running balance for each person.' },
  { q: 'How does privacy mode work?', a: 'When privacy mode is on, every money amount shows as *** across the app. You can turn it off from the eye button or from Settings.' },
  { q: 'What is the transaction trash?', a: 'Deleted transactions go to Trash for 30 days. You can restore them or delete them forever from Home or from the Trash page.' },
  { q: 'Can I keep separate books?', a: 'Yes. Use the book switcher in the top bar to keep a Personal Account, a Family book, or a shop book. Each book has its own records.' },
  { q: 'How do I cancel a budget?', a: 'Open Budgets, choose the budget, and delete it. Monthly budgets stop at once. One-month budgets stay in history until the month ends.' },
  { q: 'Is my data safe when I am offline?', a: 'Reading still works offline. Changes need a connection because they are saved to your cloud khata.' },
];

export function SupportPage() {
  const { create, profile, toast } = useStore();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!message.trim()) { setError('Write a short message so we can help.'); return; }
    setBusy(true);
    try {
      await create('notification', {
        title: `Support request: ${subject.trim() || 'General question'}`,
        body: `${message.trim()}\n\nFrom: ${profile.name || 'Hishaber Khata user'} (${profile.email || 'no email'})`,
        tone: 'info',
        read: false,
        route: '/notifications',
      });
      setSubject(''); setMessage(''); setError('');
      toast('Your message was sent to support. Replies appear in Notifications.', 'success');
    } catch {
      toast('Could not send your message. Check your connection and try again.', 'error');
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Live Support" description="Tell us what went wrong or what you need. We reply in Notifications." />
      <div className="support-grid">
        <section className="card card-lg">
          <h2 className="section-title">Send a message</h2>
          <div className="form-grid">
            <Field label="Subject" htmlFor="sup-subject" optional>
              <Input id="sup-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={80} placeholder="e.g. Wallet balance question" />
            </Field>
            <Field label="Message" htmlFor="sup-message" error={error}>
              <textarea id="sup-message" className="input textarea" rows={5} value={message} onChange={(e) => { setMessage(e.target.value); setError(''); }} maxLength={1000} placeholder="Describe the problem. Add the screen name and what you expected." />
            </Field>
            <div className="form-actions">
              <Button icon={Send} loading={busy} onClick={() => void submit()}>Send message</Button>
            </div>
          </div>
        </section>
        <section className="card card-lg">
          <h2 className="section-title">Other ways to get help</h2>
          <div className="list">
            <Link to="/faq" className="list-row list-row-px"><span className="tile tile-sm swatch-teal" aria-hidden="true"><HelpCircle size={16} /></span><span className="row-main"><span className="row-title">FAQ</span><span className="row-sub">Quick answers to common questions</span></span></Link>
            <Link to="/community" className="list-row list-row-px"><span className="tile tile-sm swatch-green" aria-hidden="true"><MessagesSquare size={16} /></span><span className="row-main"><span className="row-title">Community</span><span className="row-sub">Tips from other Hishaber Khata users</span></span></Link>
            <Link to="/notifications" className="list-row list-row-px"><span className="tile tile-sm swatch-amber" aria-hidden="true"><Headphones size={16} /></span><span className="row-main"><span className="row-title">Your replies</span><span className="row-sub">Support answers appear in Notifications</span></span></Link>
          </div>
          <p className="row-meta">Signed in as {profile.email || 'Hishaber Khata user'}.</p>
        </section>
      </div>
    </>
  );
}

export function FaqPage() {
  return (
    <>
      <PageHeader title="FAQ" description="Short answers to the questions people ask most." backTo="/support" backLabel="Support" />
      <div className="card card-lg faq-list">
        {FAQS.map((f) => (
          <details key={f.q} className="faq-item">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
      <p className="page-note">Still need help? <Link to="/support">Send us a message</Link>.</p>
    </>
  );
}

export function CommunityPage() {
  const { records, settings } = useStore();
  const tips = [
    { icon: BookOpen, title: 'One book per part of life', body: 'Keep a Family book and a Shop book apart so reports stay clear.' },
    { icon: Users, title: 'Share Pabodibo with a friend', body: 'Link a person to their account in Dues Sharing and agree on entries together.' },
  ];
  const notifs = activeRows(records, 'notification').slice(0, 3);
  void notifs;
  return (
    <>
      <PageHeader title="Community" description="Ideas from people who keep a daily khata." backTo="/support" backLabel="Support" />
      <div className="support-grid">
        {tips.map((t) => {
          const Icon = t.icon;
          return (
            <section key={t.title} className="card">
              <span className="tile tile-md swatch-teal" aria-hidden="true"><Icon size={20} /></span>
              <h2 className="section-title">{t.title}</h2>
              <p className="row-sub">{t.body}</p>
            </section>
          );
        })}
        <Banner tone="info" icon={MessagesSquare} title="Share a tip">
          Have a good habit or feature idea? Send it to us from <Link to="/support">Live Support</Link>. We read every message.
        </Banner>
      </div>
      <p className="page-note">Last updated {formatDate(new Date().toISOString(), settings.language)}.</p>
    </>
  );
}
