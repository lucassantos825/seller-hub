'use client';

import { useState } from 'react';
import { cn, formatRelativeTime } from '@seller-hub/shared/utils';
import { MessageSquare, Bell, Check, X, Loader2, Bot, Hash, User, Settings, Plus, Trash2 } from 'lucide-react';

interface TelegramBot {
  id: string;
  username: string;
  is_active: boolean;
  allowed_chats: number[];
}

interface Subscription {
  id: string;
  user_id: string;
  chat_id: number;
  username: string | null;
  first_name: string;
  last_name: string | null;
  notifications: Record<string, boolean>;
  is_active: boolean;
  subscribed_at: string;
}

interface WebhookEvent {
  id: string;
  update_id: number;
  message_type: string;
  payload: any;
  processed: boolean;
  created_at: string;
}

const mockBot: TelegramBot = {
  id: '1',
  username: 'SellerHubBot',
  is_active: true,
  allowed_chats: [123456789, 987654321],
};

const mockSubscriptions: Subscription[] = [
  {
    id: '1',
    user_id: 'user-1',
    chat_id: 123456789,
    username: 'joao_silva',
    first_name: 'João',
    last_name: 'Silva',
    notifications: {
      new_order: true,
      order_shipped: true,
      sla_warning: true,
      sla_critical: true,
      stock_low: true,
      stock_out: true,
    },
    is_active: true,
    subscribed_at: '2024-11-15T10:30:00Z',
  },
  {
    id: '2',
    user_id: 'user-2',
    chat_id: 987654321,
    username: 'maria_santos',
    first_name: 'Maria',
    last_name: 'Santos',
    notifications: {
      new_order: true,
      order_shipped: false,
      sla_warning: true,
      sla_critical: true,
      stock_low: false,
      stock_out: true,
    },
    is_active: true,
    subscribed_at: '2024-11-20T14:00:00Z',
  },
];

const mockEvents: WebhookEvent[] = [
  {
    id: '1',
    update_id: 123456789,
    message_type: 'message',
    payload: { message: { chat: { id: 123456789 }, text: '/start' } },
    processed: true,
    created_at: '2024-12-20T10:00:00Z',
  },
  {
    id: '2',
    update_id: 123456790,
    message_type: 'callback_query',
    payload: { callback_query: { id: '123', data: 'notify_new_order', from: { id: 123456789 } } },
    processed: true,
    created_at: '2024-12-20T10:05:00Z',
  },
  {
    id: '3',
    update_id: 123456791,
    message_type: 'message',
    payload: { message: { chat: { id: 123456789 }, text: '/pedidos' } },
    processed: false,
    created_at: '2024-12-20T10:10:00Z',
  },
];

const NOTIFICATION_TYPES = [
  { key: 'new_order', label: 'Novo Pedido', icon: '📦' },
  { key: 'order_shipped', label: 'Pedido Enviado', icon: '🚚' },
  { key: 'order_delivered', label: 'Pedido Entregue', icon: '✅' },
  { key: 'sla_warning', label: 'SLA Atenção (<4h)', icon: '⚠️' },
  { key: 'sla_critical', label: 'SLA Crítico (<1h)', icon: '🔴' },
  { key: 'stock_low', label: 'Estoque Baixo', icon: '📉' },
  { key: 'stock_out', label: 'Estoque Zerado', icon: '🚫' },
  { key: 'reputation_drop', label: 'Queda Reputação', icon: '📊' },
  { key: 'new_question', label: 'Nova Pergunta', icon: '❓' },
  { key: 'new_claim', label: 'Nova Reclamação', icon: '⚖️' },
  { key: 'payment_received', label: 'Pagamento Recebido', icon: '💰' },
];

export default function TelegramPage() {
  const [activeTab, setActiveTab] = useState<'bot' | 'subscriptions' | 'events'>('bot');
  const [testing, setTesting] = useState(false);
  const [testChatId, setTestChatId] = useState('');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-primary" />
            Telegram
          </h1>
          <p className="text-muted-foreground">Bot de alertas e comandos para operação</p>
        </div>
        {activeTab === 'bot' && (
          <button onClick={() => { setTesting(true); setTestChatId('123456789'); }} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 flex items-center gap-2">
            <Bot className="h-4 w-4" />
            Testar Bot
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="bg-card border rounded-lg overflow-hidden">
        <div className="border-b flex gap-1 p-1">
          {[
            { key: 'bot', label: 'Configuração do Bot', icon: Bot },
            { key: 'subscriptions', label: 'Inscrições', icon: User },
            { key: 'events', label: 'Eventos/Webhooks', icon: Hash },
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

        <div className="p-4">
          {activeTab === 'bot' && <BotConfig bot={mockBot} onTest={handleTest} testing={testing} testChatId={testChatId} setTestChatId={setTestChatId} setTesting={setTesting} />}
          {activeTab === 'subscriptions' && <SubscriptionsList subscriptions={mockSubscriptions} />}
          {activeTab === 'events' && <EventsList events={mockEvents} />}
        </div>
      </div>
    </div>
  );
}

function BotConfig({ bot, onTest, testing, testChatId, setTestChatId, setTesting }: any) {
  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-muted/50 rounded-lg p-4">
        <h3 className="font-semibold mb-4">Status do Bot</h3>
        <div className="flex items-center gap-4">
          <div className={cn('h-3 w-3 rounded-full', bot.is_active ? 'bg-success' : 'bg-destructive')} />
          <div>
            <p className="font-medium">@{bot.username}</p>
            <p className="text-sm text-muted-foreground">{bot.is_active ? 'Bot ativo e recebendo mensagens' : 'Bot inativo'}</p>
          </div>
        </div>
      </div>

      <div className="border rounded-lg p-4">
        <h3 className="font-semibold mb-4">Configuração</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Token do Bot (criptografado)</label>
            <div className="flex items-center gap-2">
              <input type="password" value="••••••••••••••••••••••••••••••••" className="flex-1 px-3 py-2 border rounded-lg font-mono" readOnly />
              <button className="px-3 py-2 border rounded-lg hover:bg-accent text-sm">Mostrar</button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Secret do Webhook (criptografado)</label>
            <input type="password" value="••••••••••••••••" className="w-full px-3 py-2 border rounded-lg font-mono" readOnly />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Chats Permitidos</label>
            <div className="flex flex-wrap gap-2">
              {bot.allowed_chats.map((chat: number) => (
                <span key={chat} className="px-2 py-1 bg-muted rounded text-sm font-mono">{chat}</span>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Apenas estes chat_ids podem interagir com o bot</p>
          </div>
        </div>
      </div>

      <div className="border rounded-lg p-4">
        <h3 className="font-semibold mb-4">Testar Bot</h3>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Chat ID para teste"
            value={testChatId}
            onChange={(e) => setTestChatId(e.target.value)}
            className="flex-1 px-3 py-2 border rounded-lg"
          />
          <button
            onClick={() => onTest(testChatId)}
            disabled={testing || !testChatId}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
          >
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
            {testing ? 'Enviando...' : 'Enviar Teste'}
          </button>
        </div>
        {testing && <p className="text-sm text-success mt-2">Mensagem de teste enviada para chat {testChatId}</p>}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold mb-2">Comandos Disponíveis</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
          {[
            ['/start', 'Iniciar bot e ver menu'],
            ['/lojas', 'Listar lojas conectadas'],
            ['/pedidos', 'Ver pedidos pendentes'],
            ['/alertas', 'Configurar notificações'],
            ['/config', 'Configurações da conta'],
          ].map(([cmd, desc]) => (
            <div key={cmd} className="flex items-center gap-2 p-2 bg-white rounded">
              <code className="font-mono bg-blue-100 text-blue-800 px-2 py-1 rounded">{cmd}</code>
              <span className="text-blue-700">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SubscriptionsList({ subscriptions }: { subscriptions: Subscription[] }) {
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b">
              <th className="pb-3 pr-4">Usuário</th>
              <th className="pb-3 pr-4">Chat ID</th>
              <th className="pb-3 pr-4">Notificações Ativas</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 pr-4">Inscrito em</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {subscriptions.map((sub) => {
              const activeCount = Object.values(sub.notifications).filter(v => v).length;
              return (
                <tr key={sub.id} className="hover:bg-muted/50">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-medium">
                        {sub.first_name[0]}{sub.last_name?.[0] || ''}
                      </div>
                      <div>
                        <p className="font-medium">{sub.first_name} {sub.last_name || ''}</p>
                        <p className="text-xs text-muted-foreground">@{sub.username || 'sem username'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-mono text-sm">{sub.chat_id}</td>
                  <td className="py-3 pr-4">
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(sub.notifications).filter(([_, v]) => v).map(([k]) => (
                        <span key={k} className="px-2 py-0.5 text-xs bg-muted rounded">{k}</span>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{activeCount} de {Object.keys(sub.notifications).length}</p>
                  </td>
                  <td className="py-3 pr-4">
                    <span className={cn('px-2 py-0.5 text-xs rounded font-medium', sub.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
                      {sub.is_active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-sm text-muted-foreground">{formatRelativeTime(sub.subscribed_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EventsList({ events }: { events: WebhookEvent[] }) {
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b">
              <th className="pb-3 pr-4">Update ID</th>
              <th className="pb-3 pr-4">Tipo</th>
              <th className="pb-3 pr-4">Payload</th>
              <th className="pb-3 pr-4">Status</th>
              <th className="pb-3 pr-4">Recebido em</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {events.map((event) => (
              <tr key={event.id} className="hover:bg-muted/50">
                <td className="py-3 pr-4 font-mono text-sm">{event.update_id}</td>
                <td className="py-3 pr-4">
                  <span className="px-2 py-0.5 text-xs rounded bg-muted">{event.message_type}</span>
                </td>
                <td className="py-3 pr-4">
                  <details>
                    <summary className="text-xs text-muted-foreground cursor-pointer">Ver JSON</summary>
                    <pre className="mt-1 text-xs bg-muted p-2 rounded overflow-x-auto max-h-32">{JSON.stringify(event.payload, null, 2)}</pre>
                  </details>
                </td>
                <td className="py-3 pr-4">
                  <span className={cn('px-2 py-0.5 text-xs rounded font-medium', event.processed ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700')}>
                    {event.processed ? 'Processado' : 'Pendente'}
                  </span>
                </td>
                <td className="py-3 pr-4 text-sm text-muted-foreground">{formatRelativeTime(event.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function handleTest(chatId: string) {
  console.log('Test message to', chatId);
}

function formatRelativeTime(date: string) {
  return new Date(date).toLocaleString('pt-BR');
}