import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Loader2,
  RefreshCw,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { formatDate, formatMoneyValue, formatNumber, initials, monthLabel } from '../lib/format';
import { symbolFor } from '../lib/calc';
import { SWATCHES, type Swatch } from '../lib/types';

/* ---------------------------------------------------------------- Logo */

export function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <span className={`logo ${light ? 'logo-light' : ''}`}>
      <span className="logo-word">Hishaber Khata</span>
    </span>
  );
}

/* ---------------------------------------------------------------- Money */

type MoneySize = 'hero' | 'lg' | 'md' | 'body' | 'sm';
type MoneyTone = 'income' | 'expense' | 'neutral' | 'inherit';

export function Money({
  amount,
  tone = 'neutral',
  signed = false,
  size = 'body',
  className = '',
  forceShow = false,
}: {
  amount: number;
  tone?: MoneyTone;
  signed?: boolean;
  size?: MoneySize;
  className?: string;
  forceShow?: boolean;
}) {
  const { settings } = useStore();
  const privacy = settings.privacy && !forceShow;
  const symbol = symbolFor(settings);
  const value = Math.abs(Number(amount) || 0);
  const sign = signed ? (tone === 'expense' ? '-' : tone === 'income' ? '+' : amount < 0 ? '-' : '') : amount < 0 ? '-' : '';
  const text = privacy ? '***' : `${sign}${symbol}${formatNumber(value, settings.language)}`;
  return (
    <span
      className={`money money-${size} ${tone !== 'neutral' ? `tone-${tone}` : ''} ${className}`}
      data-money
      aria-label={privacy ? 'Amount hidden' : undefined}
    >
      {text}
    </span>
  );
}

/* ---------------------------------------------------------------- Button */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
type ButtonSize = 'sm' | 'md' | 'lg';

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = ''): string {
  return `btn btn-${variant} btn-${size} ${extra}`.trim();
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  children,
  className = '',
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <button
      type="button"
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Loader2 size={16} className="spin" aria-hidden="true" /> : Icon ? <Icon size={16} aria-hidden="true" /> : null}
      {children != null && <span>{children}</span>}
    </button>
  );
}

export function IconButton({
  label,
  icon: Icon,
  className = '',
  active = false,
  size = 20,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: LucideIcon; active?: boolean; size?: number }) {
  return (
    <button
      type="button"
      className={`icon-btn ${active ? 'is-active' : ''} ${className}`.trim()}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      {...rest}
    >
      <Icon size={size} aria-hidden="true" />
    </button>
  );
}

/* ---------------------------------------------------------------- Badge */

export function Badge({
  children,
  tone = 'neutral',
  icon: Icon,
  className = '',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'primary' | 'success' | 'expense' | 'danger' | 'warning' | 'accent' | 'outline';
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <span className={`badge badge-${tone} ${className}`.trim()}>
      {Icon && <Icon size={12} aria-hidden="true" />}
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- Forms */

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
  className = '',
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`field ${className}`.trim()}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {optional && <span className="field-optional"> (optional)</span>}
      </label>
      {children}
      {error ? (
        <p className="field-error" role="alert">
          <AlertTriangle size={14} aria-hidden="true" /> {error}
        </p>
      ) : hint ? (
        <p className="field-hint">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`input ${className}`.trim()} {...rest} />;
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`input select ${className}`.trim()} {...rest}>
      {children}
    </select>
  );
}

export function Textarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`input textarea ${className}`.trim()} {...rest} />;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  label = 'Search',
  className = '',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`search-box ${className}`.trim()}>
      <Search size={18} aria-hidden="true" />
      <input
        className="search-input"
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
      />
      {value && (
        <button type="button" className="search-clear" aria-label="Clear search" onClick={() => onChange('')}>
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div className={`segmented ${className}`.trim()} role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`segmented-item ${value === o.value ? 'is-selected' : ''}`}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div className="tabs" role="tablist" aria-label={ariaLabel}>
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          className={`tab ${value === t.value ? 'is-active' : ''}`}
          onClick={() => onChange(t.value)}
        >
          {t.label}
          {typeof t.count === 'number' && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function ColorPicker({
  value,
  onChange,
  label = 'Colour',
}: {
  value: Swatch | string;
  onChange: (value: Swatch) => void;
  label?: string;
}) {
  return (
    <div className="swatch-picker" role="group" aria-label={label}>
      {SWATCHES.map((c) => (
        <button
          key={c}
          type="button"
          className={`swatch swatch-${c} ${value === c ? 'is-selected' : ''}`}
          aria-label={`${c} colour`}
          aria-pressed={value === c}
          onClick={() => onChange(c)}
        >
          {value === c && <Check size={16} aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

export function SwatchTile({ color = 'teal', icon: Icon, size = 'md' }: { color?: string; icon?: LucideIcon; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`tile tile-${size} swatch-${color}`} aria-hidden="true">
      {Icon ? <Icon size={size === 'sm' ? 16 : size === 'lg' ? 24 : 20} /> : <span className="tile-letter">{(color || 't')[0].toUpperCase()}</span>}
    </span>
  );
}

export function Avatar({ name, image, size = 'md' }: { name: string; image?: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`avatar avatar-${size}`} aria-hidden="true">
      {image ? <img src={image} alt="" /> : initials(name || 'Hishaber Khata')}
    </span>
  );
}

/* ---------------------------------------------------------------- Layout bits */

export function PageHeader({
  title,
  description,
  actions,
  backTo,
  backLabel = 'Back',
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  backTo?: string;
  backLabel?: string;
}) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        {backTo && (
          <Link to={backTo} className="back-link">
            <ArrowLeft size={16} aria-hidden="true" /> {backLabel}
          </Link>
        )}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-header-actions">{actions}</div>}
    </header>
  );
}

export function Banner({
  tone = 'info',
  title,
  children,
  icon: Icon,
  action,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success';
  title?: string;
  children?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
}) {
  return (
    <div className={`banner banner-${tone}`} role={tone === 'danger' ? 'alert' : undefined}>
      {Icon && <Icon size={18} aria-hidden="true" className="banner-icon" />}
      <div className="banner-body">
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {action && <div className="banner-action">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state ${compact ? 'is-compact' : ''}`}>
      <span className="empty-icon" aria-hidden="true">
        <Icon size={compact ? 20 : 24} />
      </span>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-state" role="alert">
      <AlertTriangle size={20} aria-hidden="true" />
      <div>
        <strong>Something went wrong</strong>
        <p>{message}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="skeleton-row" key={i}>
          <span className="skeleton-block skeleton-tile" />
          <span className="skeleton-lines">
            <span className="skeleton-block skeleton-line" style={{ width: '55%' }} />
            <span className="skeleton-block skeleton-line" style={{ width: '32%' }} />
          </span>
          <span className="skeleton-block skeleton-amount" />
        </div>
      ))}
    </div>
  );
}

export function Progress({ value, max, tone = 'primary', label }: { value: number; max: number; tone?: 'primary' | 'warning' | 'expense' | 'income'; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
      <span className={`progress-fill progress-${tone}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function MonthSelect({ value, onChange, label = 'Month' }: { value: string; onChange: (value: string) => void; label?: string }) {
  const { settings } = useStore();
  const now = new Date();
  const options = Array.from({ length: 18 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  if (value && !options.includes(value)) options.unshift(value);
  return (
    <label className="month-select">
      <span className="sr-only">{label}</span>
      <input type="month" className="input" value={value} onChange={(e) => onChange(e.target.value || options[0])} aria-label={label} />
      <span className="month-select-label" aria-hidden="true">{monthLabel(value, settings.language)}</span>
    </label>
  );
}

/* ---------------------------------------------------------------- Modal */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  headerAction,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  headerAction?: ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'Tab' && panelRef.current) {
        const nodes = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const timer = window.setTimeout(() => {
      const focusable = panelRef.current?.querySelector<HTMLElement>('[data-autofocus], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])');
      focusable?.focus();
    }, 30);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      const prev = restoreRef.current as HTMLElement | null;
      if (prev && typeof prev.focus === 'function') prev.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={panelRef} className={`modal-card modal-${size}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal-handle" aria-hidden="true" />
        <header className="modal-header">
          <div>
            <h2 id={titleId}>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <div className="modal-header-actions">
            {headerAction}
            <IconButton label="Close dialog" icon={X} onClick={onClose} />
          </div>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} data-autofocus>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={`confirm-body ${tone === 'danger' ? 'confirm-danger' : ''}`}>
        {tone === 'danger' && (
          <span className="confirm-icon" aria-hidden="true">
            <AlertTriangle size={22} />
          </span>
        )}
        <div className="confirm-text">{body}</div>
      </div>
    </Modal>
  );
}

export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="info-row">
      <span className="info-label">{label}</span>
      <span className="info-value">{children}</span>
    </div>
  );
}

export function DateText({ iso, withTime = false }: { iso: string | null | undefined; withTime?: boolean }) {
  const { settings } = useStore();
  void withTime;
  return <>{formatDate(iso, settings.language)}</>;
}

export { formatMoneyValue };
