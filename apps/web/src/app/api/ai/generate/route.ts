import { NextResponse } from 'next/server';
import { z } from 'zod';

const generateSchema = z.object({
  product_id: z.string().uuid(),
  type: z.enum(['title', 'specs', 'description', 'reply']),
  keywords: z.array(z.string()).optional(),
  tone: z.enum(['professional', 'casual', 'persuasive', 'technical']).optional(),
  language: z.string().default('pt-BR'),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parseResult = generateSchema.safeParse(body);

  if (!parseResult.success) {
    return NextResponse.json({ error: parseResult.error.flatten() }, { status: 422 });
  }

  const { product_id, type, keywords, tone } = parseResult.data;

  // In production, this would call an AI service (OpenAI, Anthropic, etc.)
  // For V1, we return mock data based on type

  const mockResponses: Record<string, any> = {
    title: {
      options: [
        `Produto Premium ${keywords?.[0] || ''} - Alta Qualidade`,
        `${keywords?.[0] || 'Produto'} Original - Entrega Rápida`,
        `Kit ${keywords?.[0] || 'Produto'} Completo - Melhor Custo-Benefício`,
      ],
    },
    specs: {
      options: [
        `Marca: Premium Brand\nModelo: Pro Max\nMaterial: Alumínio Aeronáutico\nCor: Preto Fosco\nDimensões: 15x10x5cm\nPeso: 200g\nGarantia: 12 meses\nCertificações: ISO 9001, CE`,
      ],
    },
    description: {
      options: [
        `<h2>Produto Premium - Qualidade Superior</h2>\n<p>Experimente a excelência com nosso <strong>Produto Premium</strong>. Desenvolvido com materiais de alta qualidade e design inovador.</p>\n\n<h3>✨ Destaques:</h3>\n<ul>\n<li>Material premium resistente</li>\n<li>Design ergonômico e moderno</li>\n<li>Fácil de usar e limpar</li>\n<li>Garantia de 12 meses</li>\n</ul>\n\n<h3>📦 Na caixa:</h3>\n<ul>\n<li>1x Produto Principal</li>\n<li>1x Manual do Usuário</li>\n<li>1x Certificado de Garantia</li>\n</ul>\n\n<p><strong>Envio imediato</strong> após confirmação. Produto original com nota fiscal.</p>`,
      ],
    },
    reply: {
      options: [
        'Olá! Sim, o produto é novo, original, lacrado na caixa com todos os acessórios e nota fiscal. Enviamos no mesmo dia para pagamentos confirmados até 14h. Qualquer dúvida, estou à disposição!',
        'Oi! Esse modelo tem excelente custo-benefício. A qualidade é superior e a durabilidade é comprovada. Temos estoque disponível para envio imediato. Fico no aguardo!',
        'Olá! Sim, trabalhamos apenas com produtos originais com nota fiscal e garantia de 12 meses. O aparelho vai lacrado de fábrica com todos os acessórios. O envio é rápido e seguro. Pode comprar com tranquilidade!',
      ],
    },
  };

  const response = mockResponses[type] || { options: ['Conteúdo gerado (mock)'] };

  // Simulate AI processing delay
  await new Promise(resolve => setTimeout(resolve, 500));

  return NextResponse.json({
    product_id,
    type,
    generated: response.options,
    current: null, // Would fetch current content in production
    metadata: {
      model: 'gpt-4o-mini',
      tokens_used: 150,
      generated_at: new Date().toISOString(),
    },
  });
}