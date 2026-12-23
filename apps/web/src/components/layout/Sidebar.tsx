'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { cn } from '@seller-hub/shared/utils';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  TrendingUp,
  Bot,
  Megaphone,
  FileText,
  MessageSquare,
  Instagram,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Store,
  AlertTriangle,
  Zap,
  Sparkles,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Catálogo', href: '/catalog', icon: Package, badge: 'Beta' },
  { name: 'Pedidos', href: '/orders', icon: ShoppingCart },
  { name: 'Previsão de Lucro', href: '/margin', icon: TrendingUp },
  { name: 'Estúdio de IA', href: '/ai-studio', icon: Bot, badge: 'Novo' },
  { name: 'Ads & Cupons', href: '/ads', icon: Megaphone },
  { name: 'Notas Automáticas', href: '/notas', icon: FileText, disabled: true },
  { name: 'Telegram', href: '/telegram', icon: MessageSquare },
  { name: 'Instagram', href: '/instagram', icon: Instagram, disabled: true },
  { name: 'Integrações', href: '/integrations', icon: Store },
  { name: 'Configurações', href: '/settings', icon: Settings },
  { name: 'Ajuda', href: '/help', icon: HelpCircle },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen border-r bg-card transition-all duration-200',
        collapsed ? 'w-16' : 'w-64'
      )}
      aria-label="Navegação principal"
    >
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className={cn('flex h-16 items-center justify-between px-4 border-b', collapsed && 'justify-center')}>
          <Link href="/dashboard" className="flex items-center gap-2" aria-label="Seller Hub - Início">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Zap className="h-5 w-5" />
            </div>
            {!collapsed && (
              <span className="font-semibold text-lg">Seller Hub</span>
            )}
          </Link>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors',
              collapsed && 'ml-auto'
            )}
            aria-label={collapsed ? 'Expandir menu' : 'Colapsar menu'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-1" aria-label="Menu principal">
          {navigation.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            const isDisabled = item.disabled;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  isDisabled && 'opacity-50 cursor-not-allowed pointer-events-none',
                  collapsed && 'justify-center px-2'
                )}
                aria-current={isActive ? 'page' : undefined}
                aria-disabled={isDisabled}
                title={collapsed ? item.name : undefined}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                {!collapsed && (
                  <>
                    <span className="truncate">{item.name}</span>
                    {item.badge && (
                      <span className="ml-auto px-1.5 py-0.5 text-xs font-medium rounded-full bg-primary/20 text-primary">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className={cn('border-t p-4', collapsed && 'px-2')}>
          <div className="flex items-center gap-3 rounded-lg bg-muted p-3">
            <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0" aria-hidden="true" />
            {!collapsed && (
              <div className="text-xs text-muted-foreground">
                <p className="font-medium">Checklist Anti-Ban</p>
                <p>Verifique SLA, reputação e estoque</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}