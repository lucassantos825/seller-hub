'use client';

import { useState } from 'react';
import { cn } from '@seller-hub/shared/utils';
import { HelpCircle, Search, ChevronDown, ChevronUp, CheckCircle, AlertTriangle, Shield, Mail, MessageSquare, Bot, ExternalLink } from 'lucide-react';

const FAQ_CATEGORIES = [
  { id: 'getting-started', label: 'Primeiros Passos', icon: HelpCircle },
  { id: 'integrations', label: 'Integrações', icon: Shield },
  { id: 'catalog', label: 'Catálogo e Produtos', icon: Bot },
  { id: 'orders', label: 'Pedidos e Logística', icon: MessageSquare },
  { id: 'margin', label: 'Precificação e Margem', icon: Bot },
  { id: 'ai', label: 'Estúdio de IA', icon: Bot },
  { id: 'ads', label: 'Ads e Cupons', icon: ExternalLink },
  { id: 'telegram', label: 'Telegram', icon: MessageSquare },
  { id: 'compliance', label: 'Conformidade e Anti-Ban', icon: AlertTriangle },
];

const FAQS = {
  'getting-started': [
    {
      q: 'Como começo a usar o Seller Hub?',
      a: '1. Crie sua conta no botão "Cadastrar". 2. Vá em Integrações e conecte sua loja Mercado Livre e/ou Shopee. 3. O sistema puxará seus anúncios automaticamente. 4. Configure seus presets de precificação. 5. Comece a gerenciar pedidos no dashboard!',
    },
    {
      q: 'Preciso de cartão de crédito para testar?',
      a: 'Não. O cadastro é gratuito e você pode conectar suas lojas sem custos iniciais. Cobramos apenas quando você tiver vendas processadas (modelo SaaS).',
    },
    {
      q: 'Posso usar em múltiplas lojas?',
      a: 'Sim! O plano suporta múltiplas lojas (até 10 no plano padrão). Cada loja tem sua própria conexão OAuth, tokens criptografados e configurações independentes.',
    },
  ],
  'integrations': [
    {
      q: 'Como conectar minha conta Mercado Livre?',
      a: 'Vá em Integrações > "Conectar Mercado Livre". Você será redirecionado para autorizar o aplicativo. Após autorizar, os tokens são criptografados e armazenados com segurança. O refresh automático mantém a conexão ativa.',
    },
    {
      q: 'E se o token do Mercado Livre expirar?',
      a: 'O sistema tem um job agendado (a cada 15 min) que verifica tokens prestes a expirar e renova automaticamente usando o refresh_token. Se o refresh_token também expirar (revogação), a loja ficará com status "desconectado" e você receberá um alerta para reconectar.',
    },
    {
      q: 'A Shopee funciona igual ao Mercado Livre?',
      a: 'A integração Shopee está em fase beta (V1). O OAuth base e webhooks estão implementados, mas a sincronização completa de catálogo/pedidos será expandida na V2. Hoje você pode conectar a loja e receber webhooks de pedidos.',
    },
    {
      q: 'Meus dados ficam seguros?',
      a: 'Sim. Tokens OAuth (access_token e refresh_token) são criptografados com libsodium (XSalsa20-Poly1305) antes de salvar no banco. A chave de criptografia fica no ambiente (ENV), nunca no código. RLS no Supabase garante isolamento entre lojas.',
    },
  ],
  'catalog': [
    {
      q: 'Como cadastro um produto novo?',
      a: 'No Catálogo, clique em "Novo Produto". Preencha SKU, nome, CMV (custo), categoria, marca e adicione variações (cor, tamanho, etc.). Faça upload de até 10 imagens. O produto fica salvo como "base" para mapear nos canais.',
    },
    {
      q: 'O que é mapear no ML/Shopee?',
      a: 'Mapear é vincular seu produto base (ou variação) a um anúncio existente no Mercado Livre (MLB...) ou Shopee (item_id). Isso permite sincronizar preço, estoque e ver pedidos unificados.',
    },
    {
      q: 'Posso ter variações diferentes por canal?',
      a: 'Sim. Cada variação do produto base pode ser mapeada para um anúncio diferente em cada canal. O sistema mantém o CMV único (base) mas permite preços diferentes por canal via presets.',
    },
    {
      q: 'Como faço upload de imagens?',
      a: 'Arraste e solte ou clique na área de upload. Suportamos JPG, PNG, WebP, AVIF (máx 10MB cada, até 10 por produto). As imagens vão para o Supabase Storage (bucket product-images) e ficam públicas via CDN.',
    },
  ],
  'orders': [
    {
      q: 'Os pedidos aparecem em tempo real?',
      a: 'Sim. Webhooks do Mercado Livre (orders_v2) e Shopee (ORDER_CREATE) chegam nas Edge Functions, validam assinatura HMAC, checam idempotência e criam o pedido no banco. O dashboard usa Supabase Realtime para atualizar sem refresh.',
    },
    {
      q: 'Como funciona o SLA de despacho?',
      a: 'Ao criar o pedido, calculamos o deadline baseado no prazo do canal (ex: 24h no ML). O dashboard mostra contagem regressiva: verde (>4h), amarelo (1-4h), vermelho (<1h), piscando se atrasado. Alertas no Telegram podem ser configurados.',
    },
    {
      q: 'Posso imprimir etiquetas?',
      a: 'Na V1, o botão "Marcar como enviado" abre modal para inserir código de rastreio e transportadora. Integração nativa com etiquetas (ML/Shopee) está prevista para V2.',
    },
  ],
  'margin': [
    {
      q: 'Como funciona o cálculo de margem?',
      a: 'Fórmula: Preço - Comissão% - Tarifa Fixa - Frete - Imposto% - CMV - Ads = Lucro Líquido. Margem = Lucro / Preço. O engine é puro TypeScript (packages/margin-engine) com 100% de testes.',
    },
    {
      q: 'Quais são os 3 presets?',
      a: '<b>Rápido</b> (margem mínima 10%): para girar estoque rápido.<br/><b>Equilibrado</b> (20%): padrão recomendado.<br/><b>Margem Alta</b> (35%): produtos diferenciados, máximo lucro. Cada preset usa defaults de comissão/frete/imposto por canal.',
    },
    {
      q: 'Posso sobrescrever os defaults?',
      a: 'Sim. No drawer de precificação, você vê o preço sugerido pelo preset e pode digitar um valor manual. O recálculo é instantâneo. Também pode criar "Regras de Precificação" por categoria/canal com overrides.',
    },
    {
      q: 'O que acontece se a margem for negativa?',
      a: 'O sistema mostra badge vermelho "Prejuízo" e sugere preço mínimo para empatar (break-even). O botão "Publicar" fica desabilitado ou com aviso se não atender a margem mínima do preset.',
    },
  ],
  'ai': [
    {
      q: 'A IA publica automaticamente?',
      a: '<b>Nunca.</b> O fluxo é: Gerar → Revisar (lado a lado: atual vs gerado) → Aprovar campo a campo → Salvar. Só após sua aprovação o conteúdo vai para o produto. Nada é publicado sem humano no loop.',
    },
    {
      q: 'Que conteúdos a IA gera?',
      a: 'Títulos SEO (3 opções), Ficha técnica completa, Descrição HTML formatada, Respostas prontas para perguntas frequentes (3 opções). Tudo baseado nos atributos do produto e palavras-chave.',
    },
    {
      q: 'Posso editar o que a IA gerou?',
      a: 'Sim. Na tela de revisão, você pode editar qualquer campo antes de aprovar. O diff mostra o que mudou (verde = adicionado, vermelho = removido).',
    },
  ],
  'ads': [
    {
      q: 'O painel de Ads conecta na API oficial?',
      a: 'Na V1, é modo manual/stub. Você cadastra campanhas e cupons manualmente, vê ROAS/ACOS simulados. A integração real com Product Ads (ML) e Ads (Shopee) virá na V2.',
    },
    {
      q: 'Como funcionam os cupons?',
      a: 'Você cria códigos (ex: BEMVINDO10), define % ou R$, valor mínimo, validade, limite de usos. O sistema valida no frontend; aplicação real no checkout do canal virá na V2.',
    },
  ],
  'telegram': [
    {
      q: 'Como ativar alertas no Telegram?',
      a: '1. Em Integrações, configure o Bot Token. 2. No Telegram, inicie o bot (@SellerHubBot) com /start. 3. Vá em Configurações > Notificações e ative os alertas desejados para Telegram. 4. Teste com o botão "Enviar Teste".',
    },
    {
      q: 'Quais alertas posso receber?',
      a: 'Novo pedido, pedido enviado/entregue, SLA atenção/crítico, estoque baixo/zerado, queda de reputação, nova pergunta, nova reclamação, pagamento recebido. Cada um pode ser ligado/desligado por canal (email/Telegram).',
    },
  ],
  'compliance': [
    {
      q: 'O que é o checklist Anti-Ban?',
      a: 'Lista de boas práticas para evitar bloqueios nos marketplaces: respeitar SLA de despacho, não duplicar anúncios, responder perguntas em <24h, manter estoque real, não comprar próprio anúncio, usar fotos reais, descrições honestas, política de trocas clara.',
    },
    {
      q: 'Como monitorar minha reputação?',
      a: 'No Dashboard, o card "Reputação" mostra score (placeholder 95%). Na V2, integraremos com as APIs oficiais de reputação do ML (seller_reputation) e Shopee (shop_rating) para trazer dados reais: taxa de cancelamento, envio atrasado, devoluções, tempo de resposta.',
    },
    {
      q: 'E se minha loja for suspensa?',
      a: 'O sistema alerta via Telegram/email se detectar queda brusca de reputação ou métricas fora do padrão. O checklist anti-ban na Central de Ajuda orienta passos de recuperação. Contate o suporte do marketplace imediatamente.',
    },
  ],
};

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('getting-started');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  const filteredFAQs = Object.entries(FAQS).flatMap(([cat, items]) =>
    items
      .filter((item) =>
        item.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.a.toLowerCase().includes(searchQuery.toLowerCase())
      )
      .map((item) => ({ ...item, category: cat }))
  );

  function toggleItem(key: string) {
    setExpandedItems(prev => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <HelpCircle className="h-6 w-6 text-primary" />
            Central de Ajuda
          </h1>
          <p className="text-muted-foreground">Perguntas frequentes, guias e checklist anti-ban</p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-2xl">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Buscar ajuda... (ex: como conectar, margem, SLA)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 border rounded-lg text-lg"
        />
      </div>

      {/* Layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Categories */}
        <aside className="lg:w-64 flex-shrink-0">
          <div className="bg-card border rounded-lg p-4 space-y-1">
            {FAQ_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const count = FAQS[cat.id as keyof typeof FAQS]?.length || 0;
              const isActive = activeCategory === cat.id && !searchQuery;
              return (
                <button
                  key={cat.id}
                  onClick={() => { setActiveCategory(cat.id); setSearchQuery(''); }}
                  className={cn(
                    'w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2',
                    isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate flex-1">{cat.label}</span>
                  <span className={cn('px-1.5 py-0.5 text-xs rounded', isActive ? 'bg-primary/20' : 'bg-muted')}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Anti-Ban Checklist */}
          <div className="mt-4 bg-warning/10 border border-warning/30 rounded-lg p-4">
            <h3 className="font-semibold flex items-center gap-2 text-warning mb-3">
              <AlertTriangle className="h-5 w-5" />
              Checklist Anti-Ban
            </h3>
            <ul className="space-y-2 text-sm">
              {[
                'Respeitar SLA de despacho',
                'Não duplicar anúncios',
                'Responder perguntas < 24h',
                'Manter estoque real atualizado',
                'Não comprar próprio anúncio',
                'Usar fotos reais do produto',
                'Descrições honestas e completas',
                'Política de trocas/devoluções clara',
                'Monitorar reputação semanalmente',
                'Configurar alertas no Telegram',
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-2">
                  <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-warning focus:ring-warning" />
                  <label className="cursor-pointer">{item}</label>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Content */}
        <main className="flex-1 min-w-0">
          {searchQuery ? (
            <div>
              <h2 className="font-semibold mb-4">Resultados para "{searchQuery}" ({filteredFAQs.length})</h2>
              <div className="space-y-3">
                {filteredFAQs.map((item, i) => (
                  <FAQItem
                    key={`${item.category}-${i}`}
                    question={item.q}
                    answer={item.a}
                    category={FAQ_CATEGORIES.find(c => c.id === item.category)?.label || item.category}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div>
              <h2 className="font-semibold mb-4">{FAQ_CATEGORIES.find(c => c.id === activeCategory)?.label}</h2>
              <div className="space-y-3">
                {FAQS[activeCategory as keyof typeof FAQS]?.map((item, i) => (
                  <FAQItem key={i} question={item.q} answer={item.a} />
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function FAQItem({ question, answer, category }: { question: string; answer: string; category?: string }) {
  const [open, setOpen] = useState(false);
  const key = question;

  return (
    <div className="bg-card border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-4 py-4 flex items-center justify-between text-left"
        aria-expanded={open}
      >
        <span className="font-medium pr-4">{question}</span>
        {category && <span className="px-2 py-0.5 text-xs bg-muted rounded text-muted-foreground">{category}</span>}
        {open ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
      </button>
      {open && (
        <div className="px-4 pb-4 border-t text-sm text-muted-foreground whitespace-pre-wrap">
          {answer}
        </div>
      )}
    </div>
  );
}