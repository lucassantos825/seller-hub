import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { crypto } from 'https://deno.land/std@0.168.0/crypto/mod.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const TELEGRAM_WEBHOOK_SECRET = Deno.env.get('TELEGRAM_WEBHOOK_SECRET')!;
const TELEGRAM_BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN')!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    from: { id: number; is_bot: boolean; first_name: string; username?: string };
    chat: { id: number; type: string };
    date: number;
    text?: string;
  };
  callback_query?: {
    id: string;
    from: { id: number; first_name: string; username?: string };
    message: { message_id: number; chat: { id: number } };
    data: string;
  };
}

async function validateSecretToken(secretToken: string): Promise<boolean> {
  // Timing-safe comparison
  if (secretToken.length !== TELEGRAM_WEBHOOK_SECRET.length) return false;
  let result = 0;
  for (let i = 0; i < secretToken.length; i++) {
    result |= secretToken.charCodeAt(i) ^ TELEGRAM_WEBHOOK_SECRET.charCodeAt(i);
  }
  return result === 0;
}

async function storeTelegramEvent(
  storeId: string | null,
  updateId: number,
  messageType: string,
  payload: any
): Promise<{ isNew: boolean }> {
  const idempotencyKey = `tg_${updateId}`;
  
  const { error } = await supabase
    .from('telegram_webhook_events')
    .insert({
      store_id: storeId,
      update_id: updateId,
      message_type: messageType,
      payload,
      processed: true,
      processed_at: new Date().toISOString(),
    });

  if (error) {
    if (error.code === '23505') { // unique violation
      return { isNew: false };
    }
    throw error;
  }
  return { isNew: true };
}

async function sendTelegramMessage(chatId: number, text: string): Promise<boolean> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });
    return response.ok;
  } catch (e) {
    console.error('Failed to send Telegram message:', e);
    return false;
  }
}

async function handleMessage(update: TelegramUpdate) {
  const message = update.message!;
  const chatId = message.chat.id;
  const text = message.text || '';
  const userId = message.from.id;

  // Find subscription for this chat
  const { data: subscription } = await supabase
    .from('telegram_subscriptions')
    .select('store_id, user_id, notifications')
    .eq('chat_id', chatId)
    .eq('is_active', true)
    .single();

  if (!subscription) {
    // Not subscribed, send welcome message
    await sendTelegramMessage(chatId, 
      '👋 Olá! Para receber alertas do Seller Hub, acesse o painel web e configure as notificações Telegram em Configurações.'
    );
    return;
  }

  // Handle commands
  if (text.startsWith('/start')) {
    await sendTelegramMessage(chatId,
      `🤖 <b>Seller Hub Bot</b>\n\n` +
      `Bem-vindo! Você está conectado à loja: <b>${subscription.store_id}</b>\n\n` +
      `Comandos disponíveis:\n` +
      `/lojas - Ver lojas conectadas\n` +
      `/pedidos - Ver pedidos pendentes\n` +
      `/alertas - Configurar notificações\n` +
      `/config - Configurações da conta`
    );
  } else if (text === '/pedidos') {
    // Fetch pending orders for this store
    const { data: orders } = await supabase
      .from('orders')
      .select('external_id, channel, buyer_name, total_amount, status, sla_deadline')
      .eq('store_id', subscription.store_id)
      .eq('status', 'paid')
      .order('created_at', { ascending: false })
      .limit(5);

    if (!orders || orders.length === 0) {
      await sendTelegramMessage(chatId, '📭 Nenhum pedido pendente no momento.');
    } else {
      let msg = '📦 <b>Pedidos Pendentes:</b>\n\n';
      for (const order of orders) {
        const hoursLeft = order.sla_deadline 
          ? Math.max(0, (new Date(order.sla_deadline).getTime() - Date.now()) / 3600000)
          : 0;
        const slaIcon = hoursLeft <= 1 ? '🔴' : hoursLeft <= 4 ? '🟡' : '🟢';
        msg += `${slaIcon} <code>${order.external_id}</code> - ${order.channel}\n`;
        msg += `   ${order.buyer_name} - R$ ${order.total_amount.toFixed(2)}\n`;
        msg += `   SLA: ${hoursLeft <= 0 ? 'ATRASADO' : `${hoursLeft.toFixed(1)}h`}\n\n`;
      }
      await sendTelegramMessage(chatId, msg);
    }
  } else if (text === '/alertas') {
    const notifs = subscription.notifications;
    let msg = '🔔 <b>Suas Notificações:</b>\n\n';
    for (const [key, enabled] of Object.entries(notifs)) {
      msg += `${enabled ? '✅' : '❌'} ${key}\n`;
    }
    msg += '\nPara alterar, acesse o painel web em Configurações > Notificações.';
    await sendTelegramMessage(chatId, msg);
  } else if (text === '/config') {
    await sendTelegramMessage(chatId,
      `⚙️ <b>Configurações</b>\n\n` +
      `Loja: ${subscription.store_id}\n` +
      `Chat ID: <code>${update.message?.chat.id}</code>\n\n` +
      `Para alterar notificações, use /alertas ou acesse o painel web.`
    );
  }
}

async function handleCallbackQuery(update: TelegramUpdate) {
  const callback = update.callback_query!;
  const chatId = callback.message.chat.id;
  const data = callback.data;
  const callbackQueryId = callback.id;

  // Answer callback query to remove loading state
  await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ callback_query_id: callbackQueryId }),
  });

  // Handle notification toggles
  if (data.startsWith('notify_')) {
    const notificationKey = data.replace('notify_', '');
    
    const { data: subscription } = await supabase
      .from('telegram_subscriptions')
      .select('notifications')
      .eq('chat_id', chatId)
      .eq('is_active', true)
      .single();

    if (subscription) {
      const newNotifications = {
        ...subscription.notifications,
        [notificationKey]: !subscription.notifications[notificationKey],
      };

      await supabase
        .from('telegram_subscriptions')
        .update({ notifications: newNotifications })
        .eq('chat_id', chatId);

      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callback_query_id: callbackQueryId,
          text: `${newNotifications[notificationKey] ? 'Ativado' : 'Desativado'}: ${notificationKey}`,
          show_alert: false,
        }),
      );
    }
  }
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  // Validate secret token
  const secretToken = req.headers.get('x-telegram-bot-api-secret-token');
  if (!secretToken || !(await validateSecretToken(secretToken))) {
    console.warn('Invalid Telegram secret token');
    return new Response('Unauthorized', { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = await req.json();
  } catch (e) {
    console.error('Invalid JSON:', e);
    return new Response('Bad Request', { status: 400 });
  }

  // Store event for audit
  await storeTelegramEvent(null, update.update_id, update.message ? 'message' : 'callback_query', update);

  // Process based on type
  if (update.message) {
    await handleMessage(update);
  } else if (update.callback_query) {
    await handleCallbackQuery(update);
  }

  return new Response('OK', { status: 200 });
});