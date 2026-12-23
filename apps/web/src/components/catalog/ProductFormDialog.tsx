'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { cn, formatBRL } from '@seller-hub/shared/utils';
import { X, Loader2, Plus, Trash2, Image, ChevronDown } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const productSchema = z.object({
  sku: z.string().min(1, 'SKU é obrigatório'),
  name: z.string().min(1, 'Nome é obrigatório'),
  description: z.string().optional(),
  cogs: z.coerce.number().min(0, 'CMV deve ser positivo'),
  category: z.string().optional(),
  brand: z.string().optional(),
  weight_grams: z.coerce.number().min(0).optional(),
  length_cm: z.coerce.number().min(0).optional(),
  width_cm: z.coerce.number().min(0).optional(),
  height_cm: z.coerce.number().min(0).optional(),
  is_active: z.boolean().default(true),
});

type ProductFormData = z.infer<typeof productSchema>;

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: ProductFormData & { id?: string; variants?: any[] } | null;
  onSuccess: () => void;
}

const CATEGORIES = [
  'Eletrônicos', 'Celulares e Smartphones', 'Informática',
  'Moda e Acessórios', 'Roupas Femininas', 'Roupas Masculinas', 'Calçados',
  'Casa e Decoração', 'Cama, Mesa e Banho', 'Móveis',
  'Beleza e Perfumaria', 'Cuidados Pessoais',
  'Esportes e Lazer', 'Fitness e Musculação',
  'Brinquedos e Jogos', 'Jogos de Tabuleiro',
  'Livros', 'Automotivo', 'Peças e Acessórios', 'Pet Shop', 'Outros'
];

export function ProductFormDialog({ open, onOpenChange, product, onSuccess }: ProductFormDialogProps) {
  const supabase = createClientComponentClient();
  const [saving, setSaving] = useState(false);
  const [images, setImages] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [variants, setVariants] = useState<Array<{ id?: string; sku: string; name: string; attributes: Record<string, string>; cogs: number; stock_quantity: number }>>([]);

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      sku: '',
      name: '',
      description: '',
      cogs: 0,
      category: '',
      brand: '',
      weight_grams: 0,
      length_cm: 0,
      width_cm: 0,
      height_cm: 0,
      is_active: true,
      ...product,
    },
  });

  useEffect(() => {
    if (product) {
      form.reset({
        sku: product.sku,
        name: product.name,
        description: product.description || '',
        cogs: product.cogs,
        category: product.category || '',
        brand: product.brand || '',
        weight_grams: product.weight_grams || 0,
        length_cm: product.length_cm || 0,
        width_cm: product.width_cm || 0,
        height_cm: product.height_cm || 0,
        is_active: product.is_active,
      });
      setVariants(product.variants || []);
      setImages([]);
    } else {
      form.reset({
        sku: '',
        name: '',
        description: '',
        cogs: 0,
        category: '',
        brand: '',
        weight_grams: 0,
        length_cm: 0,
        width_cm: 0,
        height_cm: 0,
        is_active: true,
      });
      setVariants([]);
      setImages([]);
    }
  }, [product, form]);

  async function handleImageUpload(files: FileList) {
    const newFiles = Array.from(files);
    if (images.length + newFiles.length > 10) {
      alert('Máximo de 10 imagens por produto');
      return;
    }
    setImages((prev) => [...prev, ...newFiles]);
  }

  async function uploadImages(productId: string) {
    if (images.length === 0) return [];

    setUploading(true);
    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < images.length; i++) {
        const file = images[i];
        const ext = file.name.split('.').pop();
        const path = `products/${productId}/${Date.now()}-${i}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(path, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(path);

        uploadedUrls.push(publicUrl);

        // Save to product_images table
        await supabase.from('product_images').insert({
          product_id: productId,
          url: publicUrl,
          path,
          size_bytes: file.size,
          is_primary: i === 0,
          sort_order: i,
        });
      }
      return uploadedUrls;
    } catch (err) {
      console.error('Image upload error:', err);
      throw err;
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(data: ProductFormData) {
    setSaving(true);
    try {
      let productId = product?.id;

      if (productId) {
        // Update existing
        const { error } = await supabase
          .from('products')
          .update({
            ...data,
            dimensions_cm: {
              length: data.length_cm,
              width: data.width_cm,
              height: data.height_cm,
            },
            updated_at: new Date().toISOString(),
          })
          .eq('id', productId);

        if (error) throw error;
      } else {
        // Create new
        const { data: newProduct, error } = await supabase
          .from('products')
          .insert({
            ...data,
            dimensions_cm: {
              length: data.length_cm,
              width: data.width_cm,
              height: data.height_cm,
            },
          })
          .select('id')
          .single();

        if (error) throw error;
        productId = newProduct.id;
      }

      // Upload images
      if (images.length > 0 && productId) {
        await uploadImages(productId);
      }

      // Save variants
      if (variants.length > 0 && productId) {
        // Delete existing variants not in list
        const existingVariantIds = variants.filter(v => v.id).map(v => v.id);
        await supabase
          .from('product_variants')
          .delete()
          .eq('product_id', productId)
          .not('id', 'in', `(${existingVariantIds.join(',')})`);

        // Upsert variants
        for (const variant of variants) {
          const { id, ...variantData } = variant;
          if (id) {
            await supabase
              .from('product_variants')
              .update({ ...variantData, updated_at: new Date().toISOString() })
              .eq('id', id);
          } else {
            await supabase
              .from('product_variants')
              .insert({ ...variantData, product_id: productId });
          }
        }
      }

      onSuccess();
      onOpenChange(false);
    } catch (err) {
      console.error('Save product error:', err);
      alert('Erro ao salvar produto: ' + (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function addVariant() {
    setVariants((prev) => [...prev, { sku: '', name: '', attributes: {}, cogs: 0, stock_quantity: 0 }]);
  }

  function removeVariant(index: number) {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  function updateVariant(index: number, field: string, value: any) {
    setVariants((prev) => prev.map((v, i) => i === index ? { ...v, [field]: value } : v));
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/50" onClick={() => onOpenChange(false)} />
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-card shadow-xl rounded-lg animate-in">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-card border-b px-4 py-3 flex items-center justify-between">
          <h2 className="font-semibold">{product ? 'Editar Produto' : 'Novo Produto'}</h2>
          <button onClick={() => onOpenChange(false)} className="p-2 rounded-lg hover:bg-accent transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="max-h-[80vh] overflow-y-auto p-4 space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="font-medium text-lg">Informações Básicas</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">SKU *</label>
                <input
                  {...form.register('sku')}
                  disabled={!!product}
                  className={cn('w-full px-3 py-2 border rounded-lg', form.formState.errors.sku && 'border-destructive')}
                />
                {form.formState.errors.sku && (
                  <p className="text-sm text-destructive mt-1">{form.formState.errors.sku.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Nome *</label>
                <input
                  {...form.register('name')}
                  className={cn('w-full px-3 py-2 border rounded-lg', form.formState.errors.name && 'border-destructive')}
                />
                {form.formState.errors.name && (
                  <p className="text-sm text-destructive mt-1">{form.formState.errors.name.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">CMV (Custo) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  {...form.register('cogs')}
                  className={cn('w-full px-3 py-2 border rounded-lg', form.formState.errors.cogs && 'border-destructive')}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Categoria</label>
                <select {...form.register('category')} className="w-full px-3 py-2 border rounded-lg">
                  <option value="">Selecione...</option>
                  {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Marca</label>
                <input {...form.register('brand')} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">Descrição</label>
                <textarea {...form.register('description')} rows={3} className="w-full px-3 py-2 border rounded-lg" />
              </div>
            </div>

            {/* Dimensions */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t">
              <div>
                <label className="block text-sm font-medium mb-1">Peso (g)</label>
                <input type="number" {...form.register('weight_grams')} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Comprimento (cm)</label>
                <input type="number" step="0.1" {...form.register('length_cm')} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Largura (cm)</label>
                <input type="number" step="0.1" {...form.register('width_cm')} className="w-full px-3 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Altura (cm)</label>
                <input type="number" step="0.1" {...form.register('height_cm')} className="w-full px-3 py-2 border rounded-lg" />
              </div>
            </div>
          </div>

          {/* Variants */}
          <div className="space-y-4 border-t pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-medium text-lg">Variações</h3>
              <button type="button" onClick={addVariant} className="px-3 py-1.5 text-sm font-medium rounded-lg border flex items-center gap-1">
                <Plus className="h-4 w-4" />
                Adicionar Variação
              </button>
            </div>

            {variants.length === 0 && (
              <p className="text-center text-muted-foreground py-8">
                Nenhuma variação. O produto principal será usado como variação única.
              </p>
            )}

            {variants.map((variant, index) => (
              <div key={index} className="border rounded-lg p-4 space-y-3 bg-muted/30">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Variação {index + 1}</h4>
                  <button type="button" onClick={() => removeVariant(index)} className="p-1.5 rounded hover:bg-accent text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">SKU da Variação</label>
                    <input
                      value={variant.sku}
                      onChange={(e) => updateVariant(index, 'sku', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Nome</label>
                    <input
                      value={variant.name}
                      onChange={(e) => updateVariant(index, 'name', e.target.value)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">CMV</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={variant.cogs}
                      onChange={(e) => updateVariant(index, 'cogs', parseFloat(e.target.value) || 0)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Estoque</label>
                    <input
                      type="number"
                      min="0"
                      value={variant.stock_quantity}
                      onChange={(e) => updateVariant(index, 'stock_quantity', parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border rounded-lg"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id={`active-${index}`}
                      checked={true}
                      className="rounded"
                    />
                    <label htmlFor={`active-${index}`} className="text-sm">Ativa</label>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Images */}
          <div className="space-y-4 border-t pt-6">
            <h3 className="font-medium text-lg">Imagens</h3>
            <div
              className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary/50 transition-colors"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleImageUpload(e.dataTransfer.files); }}
            >
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => e.target.files && handleImageUpload(e.target.files)}
                className="hidden"
                id="image-upload"
              />
              <label htmlFor="image-upload" className="cursor-pointer">
                <Image className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">Clique ou arraste imagens aqui</p>
                <p className="text-xs text-muted-foreground mt-1">Máx. 10 imagens • JPG, PNG, WebP • 10MB cada</p>
              </label>
            </div>

            {images.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((file, index) => (
                  <div key={index} className="relative flex-shrink-0">
                    <img src={URL.createObjectURL(file)} alt={`Preview ${index}`} className="h-20 w-20 object-cover rounded" />
                    <button
                      type="button"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== index))}
                      className="absolute -top-2 -right-2 p-1 bg-destructive text-destructive-foreground rounded-full hover:bg-destructive/90"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    {index === 0 && <span className="absolute bottom-1 left-1 px-1.5 py-0.5 text-xs bg-primary text-primary-foreground rounded">Principal</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="sticky bottom-0 bg-card border-t px-4 py-3 flex justify-end gap-3">
          <button type="button" onClick={() => onOpenChange(false)} className="px-4 py-2 rounded-lg border hover:bg-accent">
            Cancelar
          </button>
          <button
            type="submit"
            form="product-form"
            disabled={saving || uploading}
            className={cn('px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium', saving && 'opacity-50')}
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : `Salvar ${product ? 'Alterações' : 'Produto'}`}
          </button>
        </div>
      </div>
    </div>
  );
}