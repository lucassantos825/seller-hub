'use client';

import { useState } from 'react';
import { cn, formatBRL } from '@seller-hub/shared/utils';
import { Bot, Sparkles, Loader2, CheckCircle, XCircle, ChevronLeft, ChevronRight, Copy, Eye, Edit2, FileText, MessageSquare } from 'lucide-react';

interface AIContent {
  type: 'title' | 'specs' | 'description' | 'reply';
  current: string;
  generated: string[];
  approved?: string;
}

const product = {
  id: '1',
  sku: 'SMART-001',
  name: 'Smartphone XYZ 128GB Preto',
  cogs: 800,
  category: 'Celulares e Smartphones',
  attributes: { Marca: 'XYZ', Armazenamento: '128GB', Cor: 'Preto', Tela: '6.5"' },
};

const aiContents: AIContent[] = [
  {
    type: 'title',
    current: 'Smartphone XYZ 128GB Preto - Original',
    generated: [
      'Smartphone XYZ 128GB Preto 6.5" 4G Câmera Tripla 48MP - Original com Nota Fiscal',
      'XYZ 128GB Preto - Smartphone 6.5" Octa-Core 6GB RAM 128GB ROM Dual Chip',
      'Smartphone XYZ 128GB Preto Desbloqueado 6.5" Full HD+ 48MP + 8MP + 2MP',
    ],
  },
  {
    type: 'specs',
    current: 'Marca: XYZ\nArmazenamento: 128GB\nCor: Preto\nTela: 6.5"',
    generated: [
      'Marca: XYZ\nModelo: XYZ Pro\nArmazenamento Interno: 128GB\nMemória RAM: 6GB\nCor: Preto\nTela: 6.5" Full HD+ (2400x1080)\nProcessador: Octa-Core 2.2GHz\nCâmera Traseira: Tripla 48MP + 8MP (Ultrawide) + 2MP (Macro)\nCâmera Frontal: 16MP\nBateria: 5000mAh com Carregamento Rápido 18W\nSistema: Android 13\nConectividade: 4G, Wi-Fi, Bluetooth 5.1, USB-C\nDual Chip: Sim\nGarantia: 12 meses',
    ],
  },
  {
    type: 'description',
    current: 'Smartphone XYZ novo, lacrado, com nota fiscal.',
    generated: [
      '📱 <b>Smartphone XYZ 128GB Preto - Performance e Estilo</b>\n\n✨ <b>Destaques:</b>\n• Tela imersiva 6.5" Full HD+ para vídeos e jogos\n• Câmera tripla 48MP: fotos profissionais em qualquer luz\n• 128GB de armazenamento + 6GB RAM: espaço de sobra\n• Bateria 5000mAh: dura o dia todo\n• Design elegante na cor Preto\n\n📦 <b>Na caixa:</b> Aparelho, carregador 18W, cabo USB-C, capa de silicone, película de vidro, manual, pinça do chip.\n\n🛡️ <b>Garantia:</b> 12 meses direto com fabricante + Nota Fiscal.\n\n🚀 <b>Envio imediato</b> após confirmação de pagamento. Produto original, lacrado, com procedência garantida.',
    ],
  },
  {
    type: 'reply',
    current: '',
    generated: [
      'Olá! Sim, o produto é novo, original, lacrado na caixa com todos os acessórios e nota fiscal. Enviamos no mesmo dia para pagamentos confirmados até 14h. Qualquer dúvida, estou à disposição!',
      'Oi! Esse modelo tem 128GB de armazenamento interno e 6GB de RAM. Não tem entrada para cartão de memória, mas o espaço costuma ser suficiente para a maioria dos usuários. A câmera principal é 48MP e faz ótimas fotos até à noite. Fico no aguardo!',
      'Olá! Sim, trabalhamos apenas com produtos originais com nota fiscal e garantia de 12 meses. O aparelho vai lacrado de fábrica com todos os acessórios. O envio é rápido e seguro. Pode comprar com tranquilidade!',
    ],
  },
];

const typeLabels = {
  title: 'Títulos SEO',
  specs: 'Ficha Técnica',
  description: 'Descrição HTML',
  reply: 'Respostas Prontas',
};

const typeIcons = {
  title: FileText,
  specs: Edit2,
  description: FileText,
  reply: MessageSquare,
};

export default function AIStudioPage() {
  const [activeTab, setActiveTab] = useState<'title' | 'specs' | 'description' | 'reply'>('title');
  const [generating, setGenerating] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [approvedContent, setApprovedContent] = useState<Record<string, string>>({});

  const content = aiContents.find(c => c.type === activeTab)!;

  function handleGenerate() {
    setGenerating(true);
    setTimeout(() => {
      setGenerating(false);
      setReviewMode(true);
    }, 1500);
  }

  function handleApprove(selected: string) {
    setApprovedContent(prev => ({ ...prev, [activeTab]: selected }));
    setReviewMode(false);
  }

  function handleReject() {
    setReviewMode(false);
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bot className="h-6 w-6 text-primary" />
            Estúdio de IA
          </h1>
          <p className="text-muted-foreground">Gere títulos, fichas técnicas, descrições e respostas com revisão humana</p>
        </div>
        <div className="flex items-center gap-2">
          <select value={product.sku} className="border rounded-lg px-3 py-2 text-sm w-full sm:w-64" disabled>
            <option value={product.sku}>{product.name}</option>
          </select>
        </div>
      </div>

      {/* Product Context */}
      <div className="bg-card border rounded-lg p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div><span className="text-muted-foreground">SKU:</span> <span className="font-mono font-medium ml-2">{product.sku}</span></div>
          <div><span className="text-muted-foreground">Categoria:</span> <span className="ml-2">{product.category}</span></div>
          <div><span className="text-muted-foreground">CMV:</span> <span className="font-medium ml-2">{formatBRL(product.cogs)}</span></div>
          <div><span className="text-muted-foreground">Atributos:</span> <span className="ml-2">{Object.entries(product.attributes).map(([k,v]) => `${k}: ${v}`).join(', ')}</span></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-card border rounded-lg overflow-hidden">
        <div className="border-b flex overflow-x-auto">
          {(Object.keys(typeLabels) as Array<keyof typeof typeLabels>).map((type) => {
            const Icon = typeIcons[type];
            const isApproved = !!approvedContent[type];
            return (
              <button
                key={type}
                onClick={() => { setActiveTab(type); setReviewMode(false); }}
                className={cn(
                  'px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px flex items-center gap-2',
                  activeTab === type
                    ? 'border-primary text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:border-transparent'
                )}
              >
                <Icon className="h-4 w-4" />
                {typeLabels[type]}
                {isApproved && <CheckCircle className="h-3.5 w-3.5 text-success" />}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {reviewMode ? (
            <ReviewMode
              content={content}
              onApprove={handleApprove}
              onReject={handleReject}
              onCopy={handleCopy}
            />
          ) : (
            <GenerateMode
              content={content}
              onGenerate={handleGenerate}
              generating={generating}
            />
          )}
        </div>
      </div>

      {/* Approved Content Summary */}
      {Object.keys(approvedContent).length > 0 && (
        <div className="bg-success/5 border-success/20 border rounded-lg p-4">
          <h3 className="font-semibold flex items-center gap-2 text-success">
            <CheckCircle className="h-5 w-5" />
            Conteúdo Aprovado
          </h3>
          <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            {(Object.keys(typeLabels) as Array<keyof typeof typeLabels>).map((type) => (
              <div key={type} className={cn('p-2 rounded', approvedContent[type] ? 'bg-success/10' : 'bg-muted/50')}>
                <p className="text-xs text-muted-foreground">{typeLabels[type]}</p>
                <p className={cn('font-medium truncate', approvedContent[type] ? 'text-success' : 'text-muted-foreground')}>
                  {approvedContent[type] ? 'Aprovado ✓' : 'Pendente'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function GenerateMode({ content, onGenerate, generating }: { content: AIContent; onGenerate: () => void; generating: boolean }) {
  return (
    <div className="text-center py-12">
      <Sparkles className="h-16 w-16 text-primary/50 mx-auto mb-4" />
      <h3 className="text-lg font-semibold mb-2">Gerar {typeLabels[content.type]}</h3>
      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
        A IA vai criar {content.generated.length} opções baseadas nos dados do produto.
        Você poderá revisar e aprovar cada campo antes de salvar.
      </p>
      <button
        onClick={onGenerate}
        disabled={generating}
        className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center justify-center gap-2 mx-auto"
      >
        {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        {generating ? 'Gerando...' : `Gerar ${content.generated.length} Opções`}
      </button>
    </div>
  );
}

function ReviewMode({ content, onApprove, onReject, onCopy }: { content: AIContent; onApprove: (text: string) => void; onReject: () => void; onCopy: (text: string) => void }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Revisar {typeLabels[content.type]} - {content.generated.length} Opções</h3>
        <button onClick={onReject} className="text-sm text-muted-foreground hover:text-foreground">Voltar</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {content.generated.map((option, index) => (
          <div key={index} className="border rounded-lg p-4 relative">
            <div className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full">
              Opção {index + 1}
            </div>
            <div className="prose prose-sm max-h-64 overflow-y-auto mb-4">
              {content.type === 'specs' ? (
                <pre className="whitespace-pre-wrap font-mono text-sm">{option}</pre>
              ) : content.type === 'description' ? (
                <div dangerouslySetInnerHTML={{ __html: option }} />
              ) : (
                <p className="whitespace-pre-wrap">{option}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onApprove(option)}
                className="flex-1 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90"
              >
                Aprovar esta
              </button>
              <button
                onClick={() => onCopy(option)}
                className="p-2 rounded-lg border hover:bg-accent"
                title="Copiar"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {content.current && (
        <div className="border-t pt-4">
          <h4 className="font-medium mb-2">Conteúdo Atual</h4>
          <div className="bg-muted/50 p-3 rounded max-h-40 overflow-y-auto text-sm">
            {content.type === 'specs' ? (
              <pre className="whitespace-pre-wrap font-mono text-sm">{content.current}</pre>
            ) : content.type === 'description' ? (
              <div dangerouslySetInnerHTML={{ __html: content.current }} />
            ) : (
              <p>{content.current}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}