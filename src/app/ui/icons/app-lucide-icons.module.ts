import { NgModule } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import {
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CreditCard,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Upload,
  User,
  X,
  Zap,
} from 'lucide-angular';

/** Icônes Lucide centralisées pour l’application (compat standalone via NgModule). */
const ICONS = {
  ArrowRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CreditCard,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Upload,
  User,
  X,
  Zap,
};

@NgModule({
  imports: [LucideAngularModule.pick(ICONS)],
  exports: [LucideAngularModule],
})
export class AppLucideIconsModule {}
