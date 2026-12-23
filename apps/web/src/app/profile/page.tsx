'use client';

import { useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { useSession } from 'next-auth/react';
import { cn, formatRelativeTime } from '@seller-hub/shared/utils';
import { User, Mail, Phone, Building, Calendar, Shield, CheckCircle, AlertTriangle, Loader2, Save, Edit2 } from 'lucide-react';

export default function ProfilePage() {
  const supabase = createClientComponentClient();
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<'overview' | 'stores' | 'preferences' | 'security'>('overview');
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    name: session?.user?.name || '',
    email: session?.user?.email || '',
    phone: '',
    company: '',
    document_type: 'cpf',
    document_number: '',
    avatar_url: '',
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Meu Perfil</h1>
          <p className="text-muted-foreground">Gerencie seus dados e preferências da conta</p>
        </div>
      </div>

      {/* Profile Header */}
      <div className="bg-card border rounded-lg p-6">
        <div className="flex items-center gap-4">
          <div className={cn('h-20 w-20 rounded-full bg-primary/20 flex items-center justify-center', profile.avatar_url ? '' : '')}>
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="Avatar" className="h-20 w-20 rounded-full object-cover" />
            ) : (
              <User className="h-10 w-10 text-primary" />
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-semibold">{profile.name || session?.user?.name || 'Usuário'}</h2>
            <p className="text-muted-foreground">{profile.email || session?.user?.email}</p>
            <p className="text-sm text-muted-foreground mt-1">Membro desde {formatRelativeTime(session?.user?.created_at || new Date().toISOString())}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded">Conta Ativa</span>
            <button className="px-3 py-1.5 border rounded-lg text-sm hover:bg-accent">Editar Perfil</button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-card border rounded-lg overflow-hidden">
        <div className="border-b flex gap-1 p-1">
          {[
            { key: 'overview', label: 'Visão Geral', icon: User },
            { key: 'stores', label: 'Minhas Lojas', icon: Building },
            { key: 'preferences', label: 'Preferências', icon: Calendar },
            { key: 'security', label: 'Segurança', icon: Shield },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'px-4 py-2 text-sm font-medium rounded transition-colors',
                  activeTab === tab.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <Icon className="h-4 w-4 mr-2" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6 max-w-2xl">
              <form onSubmit={(e) => { e.preventDefault(); }} className="space-y-4">
                <h3 className="font-semibold">Dados Pessoais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Nome Completo</label>
                    <input value={profile.name} onChange={(e) => setProfile(p => ({ ...p, name: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Email</label>
                    <input value={profile.email} className="w-full px-3 py-2 border rounded-lg bg-muted" disabled />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Telefone</label>
                    <input value={profile.phone} onChange={(e) => setProfile(p => ({ ...p, phone: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" placeholder="(11) 99999-9999" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Empresa</label>
                    <input value={profile.company} onChange={(e) => setProfile(p => ({ ...p, company: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <label className="block text-sm font-medium mb-1">Tipo de Documento</label>
                    <select value={profile.document_type} onChange={(e) => setProfile(p => ({ ...p, document_type: e.target.value }))} className="w-full px-3 py-2 border rounded-lg">
                      <option value="cpf">CPF</option>
                      <option value="cnpj">CNPJ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Número do Documento</label>
                    <input value={profile.document_number} onChange={(e) => setProfile(p => ({ ...p, document_number: e.target.value }))} className="w-full px-3 py-2 border rounded-lg" placeholder={profile.document_type === 'cpf' ? '000.000.000-00' : '00.000.000/0000-00'} />
                  </div>
                </div>
              </form>

              <div className="border-t pt-6">
                <h3 className="font-semibold">Estatísticas da Conta</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  <StatCard label="Lojas Conectadas" value="2" icon={Building} />
                  <StatCard label="Produtos no Catálogo" value="147" icon={Package} />
                  <StatCard label="Pedidos (30d)" value="1.234" icon={ShoppingCart} />
                  <StatCard label="Faturamento (30d)" value="R$ 45.670" icon={DollarSign} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'stores' && (
            <div>
              <h3 className="font-semibold mb-4">Minhas Lojas Conectadas</h3>
              <div className="space-y-4">
                {[
                  { id: '1', name: 'Loja Principal ML', channel: 'mercadolivre', status: 'active', external_id: '123456789', last_sync: '2h atrás' },
                  { id: '2', name: 'Shopee Oficial', channel: 'shopee', status: 'active', external_id: '987654321', last_sync: '5h atrás' },
                ].map((store) => (
                  <div key={store.id} className="border rounded-lg p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center', store.channel === 'mercadolivre' ? 'bg-yellow-100' : 'bg-orange-100')}>
                        {store.channel === 'mercadolivre' ? <Truck className="h-5 w-5 text-yellow-600" /> : <Package className="h-5 w-5 text-orange-600" />}
                      </div>
                      <div>
                        <p className="font-medium">{store.name}</p>
                        <p className="text-sm text-muted-foreground">{store.channel === 'mercadolivre' ? 'Mercado Livre' : 'Shopee'} • ID: {store.external_id}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={cn('px-2 py-1 rounded text-xs font-medium', store.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700')}>
                        {store.status}
                      </span>
                      <span className="text-sm text-muted-foreground">Última sync: {store.last_sync}</span>
                      <button className="px-3 py-1.5 border rounded-lg text-sm hover:bg-accent">Gerenciar</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="space-y-6 max-w-2xl">
              <h3 className="font-semibold">Preferências de Notificação</h3>
              <p className="text-sm text-muted-foreground">Configure como deseja ser notificado</p>
              <div className="space-y-4">
                {[
                  { key: 'email_new_order', label: 'Novo pedido (Email)', channel: 'email' },
                  { key: 'email_sla_warning', label: 'SLA atenção (Email)', channel: 'email' },
                  { key: 'telegram_new_order', label: 'Novo pedido (Telegram)', channel: 'telegram' },
                  { key: 'telegram_sla_critical', label: 'SLA crítico (Telegram)', channel: 'telegram' },
                ].map((pref) => (
                  <label key={pref.key} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-3">
                      <span className={cn('h-8 w-8 rounded-lg flex items-center justify-center', pref.channel === 'email' ? 'bg-blue-100' : 'bg-primary/10')}>
                        {pref.channel === 'email' ? <Mail className="h-4 w-4 text-blue-600" /> : <MessageSquare className="h-4 w-4 text-primary" />}
                      </span>
                      <span>{pref.label}</span>
                    </div>
                    <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                  </label>
                ))}
              </div>

              <div className="border-t pt-6">
                <h3 className="font-semibold">Preferências de Interface</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Tema</label>
                    <select className="w-full px-3 py-2 border rounded-lg" defaultValue="system">
                      <option value="light">Claro</option>
                      <option value="dark">Escuro</option>
                      <option value="system">Sistema</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Idioma</label>
                    <select className="w-full px-3 py-2 border rounded-lg" defaultValue="pt-BR">
                      <option value="pt-BR">Português (Brasil)</option>
                      <option value="en-US">English</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Fuso Horário</label>
                    <select className="w-full px-3 py-2 border rounded-lg" defaultValue="America/Sao_Paulo">
                      <option value="America/Sao_Paulo">Brasília (UTC-3)</option>
                      <option value="America/Manaus">Manaus (UTC-4)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="max-w-2xl space-y-8">
              <div>
                <h3 className="font-semibold">Autenticação de Dois Fatores (2FA)</h3>
                <p className="text-sm text-muted-foreground mb-4">Adicione uma camada extra de segurança</p>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="font-medium">Autenticador App (TOTP)</p>
                    <p className="text-sm text-muted-foreground">Google Authenticator, Authy, Microsoft Authenticator</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" defaultChecked />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              </div>

              <div className="border-t pt-6">
                <h3 className="font-semibold">Alterar Senha</h3>
                <form className="space-y-4 mt-4 max-w-md">
                  <div>
                    <label className="block text-sm font-medium mb-1">Senha Atual</label>
                    <input type="password" className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Nova Senha</label>
                    <input type="password" className="w-full px-3 py-2 border rounded-lg" minLength={8} />
                    <p className="text-xs text-muted-foreground mt-1">Mínimo 8 caracteres</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Confirmar Nova Senha</label>
                    <input type="password" className="w-full px-3 py-2 border rounded-lg" />
                  </div>
                  <button type="submit" className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90">Alterar Senha</button>
                </form>
              </div>

              <div className="border-t pt-6">
                <h3 className="font-semibold">Sessões Ativas</h3>
                <div className="space-y-2 mt-4">
                  {[
                    { device: 'Chrome no Windows', location: 'São Paulo, BR', current: true, last_active: 'Agora' },
                    { device: 'App Mobile', location: 'São Paulo, BR', current: false, last_active: '2h atrás' },
                  ].map((session, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Monitor className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{session.device}</p>
                          <p className="text-sm text-muted-foreground">{session.location} • {session.last_active}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {session.current && <span className="px-2 py-0.5 text-xs bg-primary/10 text-primary rounded">Atual</span>}
                        {!session.current && <button className="text-sm text-destructive hover:underline">Encerrar</button>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon }: { label: string; value: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="bg-muted/50 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <Icon className="h-5 w-5 text-muted-foreground" />
      </div>
      <p className="text-2xl font-bold mt-2">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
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