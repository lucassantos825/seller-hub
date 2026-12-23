'use client';

import { useState } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { useSession } from 'next-auth/react';
import { cn } from '@seller-hub/shared/utils';
import { User, Mail, Lock, Bell, Shield, Palette, Globe, Save, Loader2, Eye, EyeOff } from 'lucide-react';

export default function SettingsPage() {
  const supabase = createClientComponentClient();
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'security' | 'appearance'>('profile');
  const [saving, setSaving] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [profile, setProfile] = useState({
    name: session?.user?.name || '',
    email: session?.user?.email || '',
    phone: '',
    company: '',
    document_type: 'cpf',
    document_number: '',
  });

  const [notifications, setNotifications] = useState({
    email_new_order: true,
    email_order_shipped: true,
    email_sla_warning: true,
    email_stock_low: true,
    telegram_new_order: true,
    telegram_sla_critical: true,
    telegram_stock_out: true,
  });

  const [security, setSecurity] = useState({
    two_factor: false,
    session_timeout: 30,
  });

  const [appearance, setAppearance] = useState({
    theme: 'system',
    language: 'pt-BR',
    timezone: 'America/Sao_Paulo',
    compact_mode: false,
  });

  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: '',
  });

  async function handleSaveProfile() {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({ id: session?.user?.id, ...profile });
      if (error) throw error;
      alert('Perfil salvo com sucesso!');
    } catch (err) {
      console.error('Error saving profile:', err);
      alert('Erro ao salvar perfil');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveNotifications() {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('notification_preferences')
        .upsert(
          Object.entries(notifications).map(([event_type, enabled]) => ({
            user_id: session?.user?.id,
            channel: event_type.startsWith('telegram_') ? 'telegram' : 'email',
            event_type: event_type.replace('email_', '').replace('telegram_', ''),
            enabled,
          }))
        );
      if (error) throw error;
      alert('Preferências salvas!');
    } catch (err) {
      console.error('Error saving notifications:', err);
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword() {
    if (passwords.new !== passwords.confirm) {
      alert('As senhas não coincidem');
      return;
    }
    if (passwords.new.length < 8) {
      alert('A nova senha deve ter pelo menos 8 caracteres');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: passwords.new });
      if (error) throw error;
      setPasswords({ current: '', new: '', confirm: '' });
      alert('Senha alterada com sucesso!');
    } catch (err) {
      console.error('Error changing password:', err);
      alert('Erro ao alterar senha');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Configurações</h1>
        <p className="text-muted-foreground">Gerencie sua conta e preferências</p>
      </div>

      {/* Tabs */}
      <div className="bg-card border rounded-lg overflow-hidden">
        <div className="border-b flex gap-1 p-1">
          {[
            { key: 'profile', label: 'Perfil', icon: User },
            { key: 'notifications', label: 'Notificações', icon: Bell },
            { key: 'security', label: 'Segurança', icon: Shield },
            { key: 'appearance', label: 'Aparência', icon: Palette },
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

        <div className="p-6 max-w-2xl">
          {activeTab === 'profile' && (
            <form onSubmit={(e) => { e.preventDefault(); handleSaveProfile(); }} className="space-y-6">
              <h3 className="font-semibold">Informações Pessoais</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Nome Completo</label>
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <input
                    value={profile.email}
                    onChange={(e) => setProfile(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg"
                    disabled
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Telefone</label>
                  <input
                    value={profile.phone}
                    onChange={(e) => setProfile(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="(11) 99999-9999"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Empresa</label>
                  <input
                    value={profile.company}
                    onChange={(e) => setProfile(prev => ({ ...prev, company: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <label className="block text-sm font-medium mb-1">Tipo de Documento</label>
                  <select
                    value={profile.document_type}
                    onChange={(e) => setProfile(prev => ({ ...prev, document_type: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="cpf">CPF</option>
                    <option value="cnpj">CNPJ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Número do Documento</label>
                  <input
                    value={profile.document_number}
                    onChange={(e) => setProfile(prev => ({ ...prev, document_number: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder={profile.document_type === 'cpf' ? '000.000.000-00' : '00.000.000/0000-00'}
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t">
                <button type="submit" disabled={saving} className={cn('px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium', saving && 'opacity-50')}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  Salvar Perfil
                </button>
              </div>
            </form>
          )}

          {activeTab === 'notifications' && (
            <form onSubmit={(e) => { e.preventDefault(); handleSaveNotifications(); }} className="space-y-6">
              <h3 className="font-semibold">Preferências de Notificação</h3>
              <p className="text-sm text-muted-foreground">Configure como e quando você quer ser notificado</p>

              <div className="space-y-4">
                <h4 className="font-medium text-lg flex items-center gap-2"><Mail className="h-5 w-5" /> Email</h4>
                {[
                  { key: 'email_new_order', label: 'Novo pedido recebido' },
                  { key: 'email_order_shipped', label: 'Pedido enviado/entregue' },
                  { key: 'email_sla_warning', label: 'Alerta de SLA (atenção/crítico)' },
                  { key: 'email_stock_low', label: 'Estoque baixo/zerado' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between py-2 border-b last:border-0">
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={notifications[item.key]}
                      onChange={(e) => setNotifications(prev => ({ ...prev, [item.key]: e.target.checked }))}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                  </label>
                ))}
              </div>

              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium text-lg flex items-center gap-2"><MessageSquare className="h-5 w-5" /> Telegram</h4>
                {[
                  { key: 'telegram_new_order', label: 'Novo pedido recebido' },
                  { key: 'telegram_sla_critical', label: 'SLA crítico (<1h)' },
                  { key: 'telegram_stock_out', label: 'Estoque zerado' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between py-2 border-b last:border-0">
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={notifications[item.key]}
                      onChange={(e) => setNotifications(prev => ({ ...prev, [item.key]: e.target.checked }))}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                  </label>
                ))}
              </div>
            </div>

              <div className="flex justify-end pt-4 border-t">
                <button type="submit" disabled={saving} className={cn('px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium', saving && 'opacity-50')}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                  Salvar Preferências
                </button>
              </div>
            </form>
          )}

          {activeTab === 'security' && (
            <div className="space-y-8">
              <div>
                <h3 className="font-semibold">Alterar Senha</h3>
                <form onSubmit={(e) => { e.preventDefault(); handleChangePassword(); }} className="space-y-4 mt-4 max-w-md">
                  <div>
                    <label className="block text-sm font-medium mb-1">Senha Atual</label>
                    <div className="relative">
                      <input
                        type={showCurrentPassword ? 'text' : 'password'}
                        value={passwords.current}
                        onChange={(e) => setPasswords(prev => ({ ...prev, current: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-lg pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Nova Senha</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={passwords.new}
                        onChange={(e) => setPasswords(prev => ({ ...prev, new: e.target.value }))}
                        className="w-full px-3 py-2 border rounded-lg pr-10"
                        minLength={8}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">Mínimo 8 caracteres</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Confirmar Nova Senha</label>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={passwords.confirm}
                      onChange={(e) => setPasswords(prev => ({ ...prev, confirm: e.target.value }))}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <button type="submit" className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90">Alterar Senha</button>
                </form>
              </div>

              <div className="border-t pt-6">
                <h3 className="font-semibold">Autenticação de Dois Fatores (2FA)</h3>
                <p className="text-sm text-muted-foreground mb-4">Adicione uma camada extra de segurança à sua conta</p>
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <p className="font-medium">Autenticador App (TOTP)</p>
                    <p className="text-sm text-muted-foreground">Use Google Authenticator, Authy ou similar</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={security.two_factor} onChange={(e) => setSecurity(prev => ({ ...prev, two_factor: e.target.checked }))} />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              </div>

              <div className="border-t pt-6">
                <h3 className="font-semibold">Tempo de Sessão</h3>
                <p className="text-sm text-muted-foreground mb-4">Tempo de inatividade antes de sair automaticamente</p>
                <select
                  value={security.session_timeout}
                  onChange={(e) => setSecurity(prev => ({ ...prev, session_timeout: parseInt(e.target.value) }))}
                  className="w-full max-w-xs px-3 py-2 border rounded-lg"
                >
                  <option value={15}>15 minutos</option>
                  <option value={30}>30 minutos</option>
                  <option value={60}>1 hora</option>
                  <option value={120}>2 horas</option>
                  <option value={480}>8 horas</option>
                </select>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-semibold">Tema</h3>
                <div className="grid grid-cols-3 gap-4 mt-4">
                  {[
                    { value: 'light', label: 'Claro', icon: '☀️' },
                    { value: 'dark', label: 'Escuro', icon: '🌙' },
                    { value: 'system', label: 'Sistema', icon: '💻' },
                  ].map((theme) => (
                    <label key={theme.value} className={cn('relative cursor-pointer p-4 border-2 rounded-lg transition-colors', appearance.theme === theme.value ? 'border-primary bg-primary/5' : 'border-muted hover:border-primary/50')}>
                      <input type="radio" name="theme" value={theme.value} checked={appearance.theme === theme.value} onChange={(e) => setAppearance(prev => ({ ...prev, theme: e.target.value }))} className="sr-only" />
                      <div className="text-center">
                        <span className="text-3xl block mb-2">{theme.icon}</span>
                        <span className="font-medium">{theme.label}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Idioma</label>
                  <select value={appearance.language} onChange={(e) => setAppearance(prev => ({ ...prev, language: e.target.value }))} className="w-full px-3 py-2 border rounded-lg">
                    <option value="pt-BR">Português (Brasil)</option>
                    <option value="en-US">English (US)</option>
                    <option value="es-ES">Español</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Fuso Horário</label>
                  <select value={appearance.timezone} onChange={(e) => setAppearance(prev => ({ ...prev, timezone: e.target.value }))} className="w-full px-3 py-2 border rounded-lg">
                    <option value="America/Sao_Paulo">Brasília (UTC-3)</option>
                    <option value="America/Manaus">Manaus (UTC-4)</option>
                    <option value="America/Belem">Belém (UTC-3)</option>
                    <option value="America/Fortaleza">Fortaleza (UTC-3)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Modo Compacto</label>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" checked={appearance.compact_mode} onChange={(e) => setAppearance(prev => ({ ...prev, compact_mode: e.target.checked }))} />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}