'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { cn } from '@/lib/shared/utils';
import { Store, Plus, Truck, Package, Settings, Trash2, RefreshCw } from 'lucide-react';

interface Store {
  id: string;
  name: string;
  channel: 'mercadolivre' | 'shopee';
  external_id: string | null;
  status: string;
  last_sync_at: string | null;
  created_at: string;
}

const CHANNEL_CONFIG = {
  mercadolivre: { name: 'Mercado Livre', icon: Truck, color: 'bg-yellow-500', authUrl: '/api/auth/ml/start' },
  shopee: { name: 'Shopee', icon: Package, color: 'bg-orange-500', authUrl: '/api/auth/shopee/start' },
};

export default function IntegrationsPage() {
  const supabase = createClientComponentClient();
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    fetchStores();
  }, []);

  async function fetchStores() {
    try {
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setStores(data || []);
    } catch (err) {
      console.error('Error fetching stores:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleConnect(channel: 'mercadolivre' | 'shopee') {
    setConnecting(channel);
    window.location.href = CHANNEL_CONFIG[channel].authUrl;
  }

  async function handleDisconnect(storeId: string) {
    if (!confirm('Tem certeza que deseja desconectar esta loja?')) return;
    try {
      const { error } = await supabase.from('stores').update({ status: 'disconnected' }).eq('id', storeId);
      if (error) throw error;
      await fetchStores();
    } catch (err) {
      console.error('Error disconnecting store:', err);
    }
  }

  async function handleSync(storeId: string) {
    try {
      const { error } = await supabase.functions.invoke('sync-store', { body: { store_id: storeId } });
      if (error) throw error;
      await fetchStores();
    } catch (err) {
      console.error('Error syncing store:', err);
    }
  }

  if (loading) {
    return <div className="space-y-6"><div className="animate-pulse h-8 bg-muted rounded w-1/4" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Store className="h-6 w-6 text-primary" />
            Integrações
          </h1>
          <p className="text-muted-foreground">Conecte suas contas Mercado Livre e Shopee</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(['mercadolivre', 'shopee'] as const).map((channel) => {
          const config = CHANNEL_CONFIG[channel];
          const Icon = config.icon;
          const connectedStore = stores.find((s) => s.channel === channel && s.status === 'active');
          const isConnecting = connecting === channel;

          return (
            <div key={channel} className={cn('bg-card border rounded-lg p-6', connectedStore && 'border-primary/50')}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center', config.color + '/20')}>
                    <Icon className={cn('h-6 w-6', config.color.replace('500', '600'))} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{config.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {connectedStore ? `Conectado: ${connectedStore.name}` : 'Não conectado'}
                    </p>
                  </div>
                </div>
                {connectedStore && (
                  <span className={cn('px-2 py-1 rounded text-xs font-medium', connectedStore.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700')}>
                    {connectedStore.status}
                  </span>
                )}
              </div>

              {connectedStore ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">ID Externo</p>
                      <p className="font-mono">{connectedStore.external_id}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Última Sincronização</p>
                      <p>{connectedStore.last_sync_at ? 'Recentemente' : 'Nunca'}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleSync(connectedStore.id)} disabled={false} className="flex-1 px-3 py-2 border rounded-lg hover:bg-accent flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4" />
                      Sincronizar Agora
                    </button>
                    <button onClick={() => handleDisconnect(connectedStore.id)} className="px-3 py-2 border rounded-lg hover:bg-accent text-destructive flex items-center gap-2">
                      <Trash2 className="h-4 w-4" />
                      Desconectar
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={() => handleConnect(channel)} disabled={false} className="w-full px-4 py-3 rounded-lg font-medium bg-primary text-primary-foreground hover:bg-primary/90 flex items-center justify-center gap-2">
                  <Plus className="h-4 w-4" />
                  Conectar {config.name}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const CHANNEL_CONFIG = {
  mercadolivre: { name: 'Mercado Livre', icon: Truck, color: 'bg-yellow-500', authUrl: '/api/auth/ml/start' },
  shopee: { name: 'Shopee', icon: Package, color: 'bg-orange-500', authUrl: '/api/auth/shopee/start' },
};