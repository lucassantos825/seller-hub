'use client';

import { useSession, signOut } from 'next-auth/react';
import { cn } from '@seller-hub/shared/utils';
import { LogOut, User, Bell, Moon, Sun, Menu, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useTheme } from 'next-themes';

export function Header() {
  const { data: session, status } = useSession();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (status === 'loading' || !mounted) {
    return (
      <header className="h-16 border-b bg-card px-4 flex items-center justify-between">
        <div className="h-8 w-32 animate-pulse bg-muted rounded" />
        <div className="h-8 w-8 animate-pulse bg-muted rounded-full" />
      </header>
    );
  }

  return (
    <header className="h-16 border-b bg-card/80 backdrop-blur-sm sticky top-0 z-30 flex items-center justify-between px-4">
      {/* Mobile menu button */}
      <button className="lg:hidden p-2 rounded-lg hover:bg-accent" aria-label="Abrir menu">
        <Menu className="h-5 w-5" />
      </button>

      {/* Page title - would come from router in real app */}
      <h1 className="hidden md:block text-lg font-semibold truncate max-w-md">
        Seller Hub
      </h1>

      {/* Right side actions */}
      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-2 rounded-lg hover:bg-accent transition-colors"
          aria-label={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
        >
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            ref={notificationsRef}
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative p-2 rounded-lg hover:bg-accent transition-colors"
            aria-label="Notificações"
            aria-expanded={notificationsOpen}
          >
            <Bell className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-xs font-medium flex items-center justify-center">
              3
            </span>
          </button>

          {notificationsOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-80 bg-card border rounded-lg shadow-lg py-2 z-50 animate-in"
              role="menu"
            >
              <div className="px-4 py-2 border-b font-medium">Notificações</div>
              <div className="max-h-60 overflow-y-auto">
                {[
                  { title: 'Novo pedido #12345', time: '2 min atrás', type: 'order' },
                  { title: 'SLA crítico: Pedido #12340', time: '15 min atrás', type: 'warning' },
                  { title: 'Estoque baixo: SKU-001', time: '1 hora atrás', type: 'stock' },
                ].map((notif, i) => (
                  <button
                    key={i}
                    className="w-full px-4 py-3 text-left hover:bg-accent transition-colors flex items-start gap-3"
                    role="menuitem"
                  >
                    <div className={cn(
                      'h-2 w-2 rounded-full mt-2 flex-shrink-0',
                      notif.type === 'order' && 'bg-primary',
                      notif.type === 'warning' && 'bg-destructive',
                      notif.type === 'stock' && 'bg-warning'
                    )} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{notif.title}</p>
                      <p className="text-xs text-muted-foreground">{notif.time}</p>
                    </div>
                  </button>
                ))}
              </div>
              <div className="border-t pt-2">
                <a href="/notifications" className="block px-4 py-2 text-center text-sm text-primary hover:bg-accent rounded-lg mx-2">
                  Ver todas
                </a>
              </div>
            </div>
          )}
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            ref={userMenuRef}
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-accent transition-colors"
            aria-label="Menu do usuário"
            aria-expanded={userMenuOpen}
          >
            <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="h-4 w-4 text-primary" />
            </div>
            <span className="hidden md:block text-sm font-medium truncate max-w-[120px]">
              {session?.user?.name || session?.user?.email || 'Usuário'}
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </button>

          {userMenuOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-48 bg-card border rounded-lg shadow-lg py-1 z-50 animate-in"
              role="menu"
            >
              <div className="px-4 py-3 border-b">
                <p className="text-sm font-medium truncate">{session?.user?.name}</p>
                <p className="text-xs text-muted-foreground truncate">{session?.user?.email}</p>
              </div>
              <a href="/profile" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-accent transition-colors" role="menuitem">
                <User className="h-4 w-4" />
                Perfil
              </a>
              <a href="/settings" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-accent transition-colors" role="menuitem">
                <Settings className="h-4 w-4" />
                Configurações
              </a>
              <hr className="my-1" />
              <button
                onClick={() => signOut({ callbackUrl: '/login' })}
                className="flex items-center gap-2 w-full px-4 py-2 text-sm text-destructive hover:bg-accent transition-colors"
                role="menuitem"
              >
                <LogOut className="h-4 w-4" />
                Sair
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}