import {
  Book,
  Briefcase,
  Car,
  Coffee,
  Dumbbell,
  Film,
  Gamepad2,
  Gift,
  GraduationCap,
  Heart,
  House,
  PiggyBank,
  Plane,
  Shirt,
  ShoppingCart,
  Smartphone,
  Tag,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryIconKey } from '@expense/shared';

/**
 * Ключ иконки категории (`category.icon`, список — CATEGORY_ICONS в @expense/shared) →
 * компонент lucide. Record по CategoryIconKey: новый ключ в shared без иконки здесь
 * не скомпилируется. Явная карта вместо импорта всех иконок — чтобы не раздувать бандл.
 */
const ICONS: Record<CategoryIconKey, LucideIcon> = {
  book: Book,
  briefcase: Briefcase,
  car: Car,
  coffee: Coffee,
  dumbbell: Dumbbell,
  film: Film,
  gamepad: Gamepad2,
  gift: Gift,
  'graduation-cap': GraduationCap,
  heart: Heart,
  house: House,
  'piggy-bank': PiggyBank,
  plane: Plane,
  shirt: Shirt,
  'shopping-cart': ShoppingCart,
  smartphone: Smartphone,
  tag: Tag,
  utensils: Utensils,
  wallet: Wallet,
  zap: Zap,
};

/** Иконка категории; неизвестный (старый) ключ — нейтральная «бирка». */
export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  // hasOwn, а не ICONS[icon] ?? …: ключ вроде «constructor» вернул бы функцию из прототипа.
  const Icon = Object.hasOwn(ICONS, icon) ? ICONS[icon as CategoryIconKey] : Tag;
  return <Icon className={className} aria-hidden />;
}
