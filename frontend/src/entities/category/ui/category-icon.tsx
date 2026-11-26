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

/**
 * Ключ иконки категории (`category.icon`) → компонент lucide.
 * Явная карта вместо импорта всех иконок — чтобы не раздувать бандл.
 */
const ICONS: Record<string, LucideIcon> = {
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
  home: House,
  house: House,
  'piggy-bank': PiggyBank,
  plane: Plane,
  shirt: Shirt,
  'shopping-cart': ShoppingCart,
  smartphone: Smartphone,
  utensils: Utensils,
  wallet: Wallet,
  zap: Zap,
};

/** Иконка категории; неизвестный ключ — нейтральная «бирка». */
export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon] ?? Tag;
  return <Icon className={className} aria-hidden />;
}
