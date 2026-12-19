export type Kind =
  | 'wallet'
  | 'category'
  | 'transaction'
  | 'transfer'
  | 'budget'
  | 'goal'
  | 'saving'
  | 'recurring'
  | 'quick'
  | 'task'
  | 'note'
  | 'label'
  | 'person'
  | 'due'
  | 'notification';

export type Swatch = 'teal' | 'green' | 'amber' | 'red' | 'blue' | 'rose' | 'olive' | 'slate' | 'clay';

export interface RecordRow {
  id: string;
  kind: Kind;
  bookId: string | null;
  data: Record<string, any>;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Book {
  id: string;
  name: string;
  description: string;
  position: number;
}

export interface InvoiceSettings {
  companyName: string;
  companySubtitle: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  authorizedPerson: string;
  designation: string;
  logo: string;
  signature: string;
}

export interface Profile {
  name: string;
  email: string;
  phone: string;
  profession: string;
  district: string;
  birthday: string;
  publicId: string;
  avatar: string;
}

export interface Settings {
  language: 'en' | 'bn' | 'zh';
  theme: 'light' | 'dark' | 'system';
  currencyCode: string;
  currencySymbol: string;
  useCustomSymbol: boolean;
  customSymbol: string;
  privacy: boolean;
  carryForward: boolean;
  carryForwardCategoryId: string;
  duesIncomeLink: boolean;
  sidebarCollapsed: boolean;
  tabBudget: boolean;
  tabSavings: boolean;
  tabTasks: boolean;
  activeBookId: string;
  smsCredits: number;
  organizationName: string;
  appBarTheme: string;
  pinEnabled: boolean;
  invoice: InvoiceSettings;
}

export const SWATCHES: Swatch[] = ['teal', 'green', 'amber', 'red', 'blue', 'rose', 'olive', 'slate', 'clay'];

export const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  theme: 'light',
  currencyCode: 'BDT',
  currencySymbol: '৳',
  useCustomSymbol: false,
  customSymbol: '',
  privacy: false,
  carryForward: false,
  carryForwardCategoryId: '',
  duesIncomeLink: false,
  sidebarCollapsed: false,
  tabBudget: true,
  tabSavings: true,
  tabTasks: true,
  activeBookId: '',
  smsCredits: 10,
  organizationName: '',
  appBarTheme: 'teal',
  pinEnabled: false,
  invoice: {
    companyName: '',
    companySubtitle: '',
    companyAddress: '',
    companyPhone: '',
    companyEmail: '',
    authorizedPerson: '',
    designation: '',
    logo: '',
    signature: '',
  },
};

export const CURRENCIES: { code: string; symbol: string; name: string }[] = [
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'SAR', symbol: '﷼', name: 'Saudi Riyal' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit' },
  { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
];

export const APP_BAR_THEMES: { id: string; name: string; description: string; primary: string; sidebar: string }[] = [
  { id: 'teal', name: 'Khata Teal', description: 'The default deep teal ledger cover.', primary: '#0B585C', sidebar: '#0A3639' },
  { id: 'ink', name: 'Midnight Ink', description: 'Quiet ink for focused bookkeeping.', primary: '#33454C', sidebar: '#1C2629' },
  { id: 'forest', name: 'Ledger Green', description: 'Garden green with a warm paper desk.', primary: '#2F5D3A', sidebar: '#1D3A25' },
  { id: 'clay', name: 'Terracotta', description: 'Warm clay for a personal khata.', primary: '#8A4D2B', sidebar: '#4B2B1B' },
];
