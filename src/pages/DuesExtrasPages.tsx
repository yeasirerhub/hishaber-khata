import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Share2, Plus } from 'lucide-react';
import {
  Banner, Button, EmptyState, PageHeader, Tabs,
} from '../components/ui';

export function DuesSharingPage() {
  const [tab, setTab] = useState<'incoming' | 'sent' | 'history'>('incoming');

  const empty = {
    incoming: { title: 'No requests shared with you', body: 'When another Hishaber Khata user shares a ledger with you, it will wait here for you to accept or decline each entry.' },
    sent: { title: 'No requests sent by you', body: 'Open a person ledger and choose Share ledger to send entries to another Hishaber Khata user once live sharing is connected.' },
    history: { title: 'No sharing history yet', body: 'Accepted, declined, withdrawn and ended requests will appear here.' },
  }[tab];

  return (
    <>
      <PageHeader
        title="Dues sharing"
        description="Share a person's ledger with another Hishaber Khata user and agree on each entry."
        backTo="/dues"
        backLabel="Back to Pabodibo"
        actions={<Link to="/dues/person/new" className="btn btn-primary"><Plus size={16} aria-hidden="true" /> Add person</Link>}
      />

      <Banner tone="info" icon={Share2} title="Live sharing is not connected yet">
        Two-account sharing needs the live server. You can still export a text copy of any ledger from the person page and send it with your phone&apos;s share sheet.
      </Banner>

      <Tabs
        ariaLabel="Dues sharing inbox"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'incoming', label: 'Shared with me', count: 0 },
          { value: 'sent', label: 'Sent by me', count: 0 },
          { value: 'history', label: 'History', count: 0 },
        ]}
      />

      <div className="card">
        <EmptyState icon={Share2} title={empty.title} body={empty.body} action={<Link to="/dues" className="btn btn-secondary">Open Pabodibo</Link>} />
      </div>

      <section className="card">
        <h2 className="section-title" style={{ marginBottom: 12 }}>How dues sharing works</h2>
        <div className="steps-grid">
          <div className="step-card"><span className="tile tile-sm swatch-teal" aria-hidden="true">1</span><strong>Link a person</strong><p>Match a person ledger to another Hishaber Khata user by phone or email.</p></div>
          <div className="step-card"><span className="tile tile-sm swatch-amber" aria-hidden="true">2</span><strong>Send a request</strong><p>Choose all entries or selected entries to share. A proposal waits for the other side.</p></div>
          <div className="step-card"><span className="tile tile-sm swatch-green" aria-hidden="true">3</span><strong>Agree on changes</strong><p>Each side accepts or declines. New, edited, or deleted entries need approval before they count.</p></div>
        </div>
      </section>
    </>
  );
}
