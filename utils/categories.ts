import { Banknote, Bus, CircleHelp, CreditCard, Film, Home, Landmark, LucideIcon, Shield, ShoppingBag, TrendingUp, Utensils, Zap } from 'lucide-react';
import { Category, TransactionType } from '../types';

export const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  [Category.FOOD]: Utensils,
  [Category.TRANSPORT]: Bus,
  [Category.SHOPPING]: ShoppingBag,
  [Category.ENTERTAINMENT]: Film,
  [Category.HOUSING]: Home,
  [Category.UTILITIES]: Zap,
  [Category.INSURANCE]: Shield,
  [Category.TAX]: Landmark,
  [Category.SALARY]: Banknote,
  [Category.INVESTMENT]: TrendingUp,
  [Category.CREDIT_CARD]: CreditCard,
  [Category.OTHER]: CircleHelp
};

export const categoriesFor = (type: TransactionType): Category[] =>
  type === TransactionType.INCOME
    ? [Category.SALARY, Category.INVESTMENT, Category.OTHER]
    : Object.values(Category).filter(c => c !== Category.SALARY);
