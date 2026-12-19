import { useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Printer, Trash2, Upload } from 'lucide-react';
import { useStore } from '../lib/store';
import { activeRows, byId, personBalance, symbolFor } from '../lib/calc';
import { formatDate, formatMoneyValue, formatNumber } from '../lib/format';
import { Button, EmptyState, Field, Input, PageHeader } from '../components/ui';
import type { InvoiceSettings } from '../lib/types';

const EMPTY: InvoiceSettings = {
  companyName: '', companySubtitle: '', companyAddress: '', companyPhone: '', companyEmail: '',
  authorizedPerson: '', designation: '', logo: '', signature: '',
};

export function InvoiceSettingsPage() {
  const { settings, updateSettings, toast } = useStore();
  const [form, setForm] = useState<InvoiceSettings>({ ...EMPTY, ...settings.invoice });
  const [saving, setSaving] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const signRef = useRef<HTMLInputElement>(null);

  const patch = (k: keyof InvoiceSettings, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      await updateSettings({ invoice: form });
      toast('Invoice settings saved.', 'success');
    } catch { toast('Could not save invoice settings. Try again.', 'error'); } finally { setSaving(false); }
  };

  const readImage = (file: File | undefined, key: 'logo' | 'signature', pngOnly = false) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast('Choose an image file.', 'error'); return; }
    if (pngOnly && file.type !== 'image/png') { toast('The signature must be a PNG image with a clear background.', 'error'); return; }
    if (file.size > 1024 * 1024) { toast('Choose an image smaller than 1 MB.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => patch(key, String(reader.result || ''));
    reader.onerror = () => toast('Could not read that image.', 'error');
    reader.readAsDataURL(file);
  };

  return (
    <>
      <PageHeader title="Invoice settings" description="Brand the invoices and reports you share." backTo="/settings" backLabel="Settings" />
      <section className="card card-lg">
        <div className="form-grid form-grid-2">
          <Field label="Company name" htmlFor="inv-name"><Input id="inv-name" value={form.companyName} onChange={(e) => patch('companyName', e.target.value)} maxLength={80} placeholder="e.g. Hishaber Khata Store" /></Field>
          <Field label="Company subtitle" htmlFor="inv-sub" optional><Input id="inv-sub" value={form.companySubtitle} onChange={(e) => patch('companySubtitle', e.target.value)} maxLength={80} placeholder="e.g. Daily needs and khata" /></Field>
          <Field label="Company address" htmlFor="inv-addr" optional><Input id="inv-addr" value={form.companyAddress} onChange={(e) => patch('companyAddress', e.target.value)} maxLength={160} /></Field>
          <Field label="Company phone" htmlFor="inv-phone" optional><Input id="inv-phone" type="tel" value={form.companyPhone} onChange={(e) => patch('companyPhone', e.target.value)} maxLength={30} /></Field>
          <Field label="Company email" htmlFor="inv-email" optional><Input id="inv-email" type="email" value={form.companyEmail} onChange={(e) => patch('companyEmail', e.target.value)} maxLength={80} /></Field>
          <Field label="Authorized person name" htmlFor="inv-auth" optional><Input id="inv-auth" value={form.authorizedPerson} onChange={(e) => patch('authorizedPerson', e.target.value)} maxLength={60} /></Field>
          <Field label="Designation" htmlFor="inv-desig" optional><Input id="inv-desig" value={form.designation} onChange={(e) => patch('designation', e.target.value)} maxLength={60} /></Field>
        </div>
        <div className="upload-grid">
          <div className="upload-card">
            <strong>Company logo</strong>
            {form.logo ? <img src={form.logo} alt="Company logo preview" className="upload-preview" /> : <p className="row-sub">No logo added yet.</p>}
            <div className="form-actions">
              <Button variant="secondary" size="sm" icon={Upload} onClick={() => logoRef.current?.click()}>Upload logo</Button>
              {form.logo && <Button variant="ghost" size="sm" icon={Trash2} onClick={() => patch('logo', '')}>Remove</Button>}
            </div>
            <input ref={logoRef} type="file" accept="image/*" hidden onChange={(e) => { readImage(e.target.files?.[0], 'logo'); e.target.value = ''; }} />
          </div>
          <div className="upload-card">
            <strong>Signature (PNG only)</strong>
            {form.signature ? <img src={form.signature} alt="Signature preview" className="upload-preview upload-signature" /> : <p className="row-sub">No signature added yet.</p>}
            <div className="form-actions">
              <Button variant="secondary" size="sm" icon={Upload} onClick={() => signRef.current?.click()}>Upload signature</Button>
              {form.signature && <Button variant="ghost" size="sm" icon={Trash2} onClick={() => patch('signature', '')}>Remove</Button>}
            </div>
            <input ref={signRef} type="file" accept="image/png" hidden onChange={(e) => { readImage(e.target.files?.[0], 'signature', true); e.target.value = ''; }} />
          </div>
        </div>
        <div className="form-actions">
          <Button loading={saving} onClick={() => void save()}>Save invoice settings</Button>
        </div>
      </section>
    </>
  );
}

function InvoicePaper({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const { settings, profile } = useStore();
  const inv = { ...EMPTY, ...settings.invoice };
  return (
    <article className="invoice-paper" id="invoice-paper">
      <header className="invoice-head">
        <div>
          {inv.logo && <img src={inv.logo} alt="" className="invoice-logo" />}
          <h2>{inv.companyName || profile.name || 'Hishaber Khata'}</h2>
          {inv.companySubtitle && <p>{inv.companySubtitle}</p>}
          <p className="row-meta">{[inv.companyAddress, inv.companyPhone, inv.companyEmail].filter(Boolean).join(' · ')}</p>
        </div>
        <div className="invoice-meta">
          <strong>{title}</strong>
          {subtitle && <span>{subtitle}</span>}
        </div>
      </header>
      {children}
      <footer className="invoice-foot">
        <div>
          {inv.authorizedPerson && (
            <>
              {inv.signature && <img src={inv.signature} alt="Authorized signature" className="invoice-signature" />}
              <strong>{inv.authorizedPerson}</strong>
              {inv.designation && <span>{inv.designation}</span>}
            </>
          )}
        </div>
        <p className="row-meta">Generated by Hishaber Khata on {formatDate(new Date().toISOString(), settings.language)}</p>
      </footer>
    </article>
  );
}

export function TransactionInvoicePage() {
  const { id } = useParams();
  const { records, activeBookId, settings } = useStore();
  const tx = byId(records, id);
  const wallet = tx ? byId(records, tx.data.walletId) : undefined;
  const category = tx ? byId(records, tx.data.categoryId) : undefined;
  const sym = symbolFor(settings);

  if (!tx || tx.kind !== 'transaction' || tx.deletedAt) {
    return <EmptyState icon={FileText} title="Invoice not found" body="This transaction may have been deleted." action={<Link to="/transactions" className="btn btn-primary">Back</Link>} />;
  }
  const amount = Number(tx.data.amount) || 0;
  const income = tx.data.type === 'income';

  return (
    <>
      <PageHeader title="Transaction invoice" backTo={`/transactions/${tx.id}`} backLabel="Transaction"
        actions={<Button icon={Printer} onClick={() => window.print()}>Print / Save PDF</Button>} />
      <InvoicePaper title="TRANSACTION RECEIPT" subtitle={`#${tx.id.slice(0, 8).toUpperCase()}`}>
        <table className="invoice-table">
          <thead><tr><th>Description</th><th>Details</th><th className="num">Amount</th></tr></thead>
          <tbody>
            <tr>
              <td>{category?.data.name || (income ? 'Income' : 'Expense')}</td>
              <td>{formatDate(tx.data.date, settings.language)}{tx.data.note ? ` · ${tx.data.note}` : ''}{wallet ? ` · ${wallet.data.name}` : ''}</td>
              <td className={`num money ${income ? 'tone-income' : 'tone-expense'}`}>{income ? '+' : '−'}{formatMoneyValue(amount, sym, settings.language)}</td>
            </tr>
          </tbody>
        </table>
        <div className="invoice-total">
          <span>Total {income ? 'received' : 'paid'}</span>
          <strong className="money">{formatMoneyValue(amount, sym, settings.language)}</strong>
        </div>
      </InvoicePaper>
      <p className="page-note desktop-only">Use “Print / Save PDF” to save this page as a PDF from your browser&apos;s print dialog.</p>
      {void activeBookId}
    </>
  );
}

export function PersonInvoicePage() {
  const { id } = useParams();
  const { records, activeBookId, settings } = useStore();
  if (settings) { /* no-op to keep hook rules stable */ }
  const person = byId(records, id);
  const sym = symbolFor(settings);
  const ledger = useMemo(
    () => (person ? activeRows(records, 'due', activeBookId).filter((d) => d.data.personId === person.id)
      .sort((a, b) => String(a.data.date).localeCompare(String(b.data.date))) : []),
    [records, activeBookId, person],
  );

  if (!person || person.kind !== 'person' || person.deletedAt) {
    return <EmptyState icon={FileText} title="Person not found" body="This person may have been deleted." action={<Link to="/dues" className="btn btn-primary">Back to Pabodibo</Link>} />;
  }
  const balance = personBalance(records, person.id);
  const toGive = balance > 0;
  const totalGive = ledger.filter((d) => d.data.type === 'give').reduce((s, d) => s + (Number(d.data.amount) || 0), 0);
  const totalReceive = ledger.filter((d) => d.data.type === 'receive').reduce((s, d) => s + (Number(d.data.amount) || 0), 0);

  return (
    <>
      <PageHeader title="Person invoice" backTo={`/dues/person/${person.id}`} backLabel="Person ledger"
        actions={<Button icon={Printer} onClick={() => window.print()}>Print / Save PDF</Button>} />
      <InvoicePaper title="ACCOUNT STATEMENT" subtitle={person.data.name}>
        <div className="invoice-people">
          <div><span className="row-meta">Statement for</span><strong>{person.data.name}</strong>{person.data.phone && <span className="row-sub">{person.data.phone}</span>}</div>
          <div><span className="row-meta">Current balance</span><strong>{formatMoneyValue(Math.abs(balance), sym, settings.language)}</strong><span className="row-sub">{Math.abs(balance) < 0.005 ? 'Settled' : toGive ? 'To give' : 'To receive'}</span></div>
        </div>
        {ledger.length === 0 ? <p className="row-sub">No entries yet.</p> : (
          <table className="invoice-table">
            <thead><tr><th>Date</th><th>Type</th><th>Note</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {ledger.map((d) => (
                <tr key={d.id}>
                  <td>{formatDate(d.data.date, settings.language)}</td>
                  <td>{d.data.type === 'give' ? 'Given' : 'Received'}</td>
                  <td>{d.data.note || '—'}</td>
                  <td className="num money">{formatNumber(Number(d.data.amount) || 0, settings.language)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="invoice-total">
          <span>Given {formatMoneyValue(totalGive, sym, settings.language)} · Received {formatMoneyValue(totalReceive, sym, settings.language)}</span>
          <strong className="money">{Math.abs(balance) < 0.005 ? 'Settled' : `${toGive ? 'To give' : 'To receive'} ${formatMoneyValue(Math.abs(balance), sym, settings.language)}`}</strong>
        </div>
      </InvoicePaper>
      <p className="page-note desktop-only">Use “Print / Save PDF” to save this page as a PDF from your browser&apos;s print dialog.</p>
    </>
  );
}

void ArrowLeft;
