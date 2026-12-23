'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { cn, formatRelativeTime } from '@seller-hub/shared/utils';
import { Store, Plus, Truck, Package, CheckCircle, AlertCircle, X, Loader2, ExternalLink, Settings, Trash2, RefreshCw } from 'lucide-react';

interface Store {
  id: string;
  name: string;
  channel: 'mercadolivre' | 'shopee';
  external_id: string | null;
  status: 'active' | 'inactive' | 'disconnected' | 'error';
  last_sync_at: string | null;
  settings: Record<string, any>;
  created_at: string;
}

const CHANNEL_CONFIG = {
  mercadolivre: { name: 'Mercado Livre', icon: Truck, color: 'bg-yellow-500', authUrl: '/api/auth/ml/start' },
  shopee: { name: 'Shopee', icon: Package, color: 'bg-orange-500', authUrl: '/api/auth/shopee/start' },
};

export default function IntegrationsPage() {
  const supabase = createClientComponentClient();
  const [stores, setStores] = useState<Store[]>([]);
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
    if (!confirm('Tem certeza que deseja desconectar esta loja? Os tokens serão revogados.')) return;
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
      // Call sync edge function
      const { error } = await supabase.functions.invoke('sync-store', { body: { store_id: storeId } });
      if (error) throw error;
      await fetchStores();
    } catch (err) {
      console.error('Error syncing store:', err);
    }
  }

  const activeStores = stores.filter(s => s.status === 'active');
  const inactiveStores = stores.filter(s => s.status !== 'active');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Store className="h-6 w-6 text-primary" />
            Integrações
          </h1>
          <p className="text-muted-foreground">Conecte suas contas Mercado Livre e Shopee</p>
        </div>
      </div>

      {/* Connect Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(['mercadolivre', 'shopee'] as const).map((channel) => {
          const config = CHANNEL_CONFIG[channel];
          const Icon = config.icon;
          const connectedStore = stores.find(s => s.channel === channel && s.status === 'active');
          const isConnecting = connecting === channel;

          return (
            <div key={channel} className={cn('bg-card border rounded-lg p-6 relative', connectedStore && 'border-primary/50')}>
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
                      <p className={cn('font-medium', connectedStore.last_sync_at ? '' : 'text-muted-foreground')}>
                        {connectedStore.last_sync_at ? formatRelativeTime(connectedStore.last_sync_at) : 'Nunca'}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSync(connectedStore.id)}
                      disabled={isConnecting}
                      className="flex-1 px-3 py-2 border rounded-lg hover:bg-accent flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Sincronizar Agora
                    </button>
                    <button
                      onClick={() => handleDisconnect(connectedStore.id)}
                      className="px-3 py-2 border rounded-lg hover:bg-accent text-destructive flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Desconectar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => handleConnect(channel)}
                  disabled={isConnecting}
                  className={cn('w-full px-4 py-3 rounded-lg font-medium flex items-center justify-center gap-2', isConnecting ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground hover:bg-primary/90')}
                >
                  {isConnecting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Conectando...
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Conectar {config.name}
                    </>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Connected Stores List */}
      {activeStores.length > 0 && (
        <div className="bg-card border rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b font-semibold">Lojas Conectadas</div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  <th className="pb-3 px-4">Loja</th>
                  <th className="pb-3 px-4">Canal</th>
                  <th className="pb-3 px-4">ID Externo</th>
                  <th className="pb-3 px-4">Status</th>
                  <th className="pb-3 px-4">Última Sync</th>
                  <th className="pb-3 px-4">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {activeStores.map((store) => (
                  <tr key={store.id} className="hover:bg-muted/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className={cn('h-8 w-8 rounded-lg flex items-center justify-center', store.channel === 'mercadolivre' ? 'bg-yellow-100' : 'bg-orange-100')}>
                          {CHANNEL_CONFIG[store.channel].icon.className={cn('h-4 w-4', store.channel === 'mercadolivre' ? 'text-yellow-600' : 'text-orange-600')}}
                        </div>
                        <div>
                          <p className="font-medium">{store.name}</p>
                          <p className="text-xs text-muted-foreground">Criada em {formatRelativeTime(store.created_at)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={cn('px-2 py-0.5 text-xs rounded', store.channel === 'mercadolivre' ? 'bg-yellow-100 text-yellow-700' : 'bg-orange-100 text-orange-700')}>
                        {CHANNEL_CONFIG[store.channel].name}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-sm">{store.external_id || '—'}</td>
                    <td className="py-3 px-4">
                      <span className={cn('px-2 py-0.5 text-xs rounded font-medium', store.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700')}>
                        {store.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-muted-foreground">
                      {store.last_sync_at ? formatRelativeTime(store.last_sync_at) : 'Nunca'}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleSync(store.id)} className="p-1.5 rounded hover:bg-accent" title="Sincronizar"><RefreshCw className="h-4 w-4" /></button>
                        <button onClick={() => handleDisconnect(store.id)} className="p-1.5 rounded hover:bg-accent text-destructive" title="Desconectar"><Trash2 className="h-4 w-4" /></button>
                        <a href={`/stores/${store.id}`} className="p-1.5 rounded hover:bg-accent" title="Configurações"><Settings className="h-4 w-4" /></a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function formatRelativeTime(date: string) {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 60) return `${diffMins}min atrás`;
  if (diffHours < 24) return `${diffHours}h atrás`;
  return `${diffDays}d atrás`;
}