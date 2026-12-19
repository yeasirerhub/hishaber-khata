import {
  Banknote,
  Briefcase,
  Bus,
  Car,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  Laptop,
  ReceiptText,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tags,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

export function categoryIcon(name?: string): LucideIcon {
  const n = (name ?? '').toLowerCase();
  if (n.includes('grocer')) return ShoppingCart;
  if (n.includes('food') || n.includes('eat') || n.includes('tea') || n.includes('snack') || n.includes('restaurant')) return Utensils;
  if (n.includes('rent') || n.includes('home') || n.includes('house')) return Home;
  if (n.includes('bus')) return Bus;
  if (n.includes('ride') || n.includes('transport') || n.includes('cng') || n.includes('fuel')) return Car;
  if (n.includes('shop')) return ShoppingBag;
  if (n.includes('bill') || n.includes('internet') || n.includes('mobile') || n.includes('utility')) return ReceiptText;
  if (n.includes('health') || n.includes('medic') || n.includes('doctor')) return HeartPulse;
  if (n.includes('educat') || n.includes('book') || n.includes('course') || n.includes('school')) return GraduationCap;
  if (n.includes('family') || n.includes('child')) return Users;
  if (n.includes('salary')) return Banknote;
  if (n.includes('freelanc')) return Laptop;
  if (n.includes('business')) return Store;
  if (n.includes('gift')) return Gift;
  if (n.includes('due') || n.includes('pabodibo')) return HandCoins;
  if (n.includes('profession') || n.includes('work')) return Briefcase;
  return Tags;
}

export function greetingWord(lang: string): string {
  const h = new Date().getHours();
  if (lang === 'bn') return h < 12 ? 'শুভ সকাল' : h < 17 ? 'শুভ অপরাহ্ণ' : 'শুভ সন্ধ্যা';
  if (lang === 'zh') return h < 12 ? '早上好' : h < 18 ? '下午好' : '晚上好';
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
