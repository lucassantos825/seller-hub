'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { cn, formatBRL } from '@/lib/shared/utils';
import { Plus, Search, Filter, ChevronDown, MoreHorizontal, Edit, Image, Trash2, Link2, Calculator } from 'lucide-react';
import { PricingDrawer } from '@/components/catalog/PricingDrawer';
import { ProductFormDialog } from '@/components/catalog/ProductFormDialog';
import { ColumnDef } from '@tanstack/react-table';
import { useReactTable, getCoreRowModel, getSortedRowModel, getFilteredRowModel, getPaginationRowModel, flexRender } from '@tanstack/react-table';

interface Product {
  id: string;
  sku: string;
  name: string;
  cogs: number;
  category: string | null;
  is_active: boolean;
  variants: Array<{ id: string; sku: string; name: string; stock_quantity: number }>;
  listings: Array<{ channel: string; external_id: string; status: string }>;
  created_at: string;
}

export default function CatalogPage() {
  const supabase = createClientComponentClient();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<Product[]>([]);
  const [pricingDrawerOpen, setPricingDrawerOpen] = useState(false);
  const [pricingDrawerProducts, setPricingDrawerProducts] = useState<Product[]>([]);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [imageProduct, setImageProduct] = useState<Product | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          variants:product_variants(id, sku, name, stock_quantity),
          listings:listings(channel, external_id, status)
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  }

  function handlePricingClick(product: Product) {
    setPricingDrawerProducts([product]);
    setPricingDrawerOpen(true);
  }

  function handleBatchPricing() {
    if (selectedProducts.length > 0) {
      setPricingDrawerProducts(selectedProducts);
      setPricingDrawerOpen(true);
    }
  }

  function handleEditClick(product: Product) {
    setEditProduct(product);
    setEditDialogOpen(true);
  }

  function handleImageClick(product: Product) {
    setImageProduct(product);
    setImageDialogOpen(true);
  }

  function handleRowSelection(product: Product) {
    setSelectedProducts((prev) =>
      prev.some((p) => p.id === product.id)
        ? prev.filter((p) => p.id !== product.id)
        : [...prev, product]
    );
  }

  function handleSelectAll() {
    if (selectedProducts.length === products.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(products);
    }
  }

  // Definir colunas manualmente para evitar problemas de inferência de tipos do TanStack Table v8
  const columns: ColumnDef<Product>[] = [
    {
      accessorKey: 'sku',
      header: 'SKU',
      cell: (info) => <span className="font-mono text-sm">{info.getValue() as string}</span>,
    },
    {
      accessorKey: 'name',
      header: 'Produto',
      cell: (info) => (
        <div>
          <p className="font-medium truncate max-w-[250px]">{info.getValue() as string}</p>
          <p className="text-xs text-muted-foreground">{info.row.original.variants.length} variante{info.row.original.variants.length !== 1 ? 's' : ''}</p>
        </div>
      ),
    },
    {
      accessorFn: (row: Product) => row.category ?? '',
      header: 'Categoria',
      cell: (info) => info.getValue() ? (
        <span className="px-2 py-0.5 text-xs rounded bg-muted">{info.getValue() as string}</span>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      ),
    },
    {
      accessorKey: 'cogs',
      header: 'CMV',
      cell: (info) => <span className="font-medium">{formatBRL(info.getValue() as number)}</span>,
    },
    {
      accessorKey: 'listings',
      header: 'Canais',
      cell: (info) => (
        <div className="flex gap-1">
          {(info.getValue() as Array<{ channel: string; external_id: string; status: string }>).map((l: any) => (
            <span key={l.external_id} className={cn(
              'px-2 py-0.5 text-xs rounded',
              l.status === 'active' && 'bg-green-100 text-green-700',
              l.status === 'pending' && 'bg-yellow-100 text-yellow-700',
              l.status === 'error' && 'bg-red-100 text-red-700',
              l.status === 'paused' && 'bg-gray-100 text-gray-700',
            )}>
              {l.channel === 'mercadolivre' ? 'ML' : 'SP'} {l.external_id.slice(0, 8)}
            </span>
          ))}
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Ações',
      cell: (info) => (
        <div className="flex items-center gap-1">
          <button
            onClick={() => handlePricingClick(info.row.original)}
            className="p-1.5 rounded hover:bg-accent transition-colors"
            title="Precificação"
          >
            <Calculator className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleEditClick(info.row.original)}
            className="p-1.5 rounded hover:bg-accent transition-colors"
            title="Editar"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleImageClick(info.row.original)}
            className="p-1.5 rounded hover:bg-accent transition-colors"
            title="Imagens"
          >
            <Image className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  async function fetchProducts() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          variants:product_variants(id, sku, name, stock_quantity),
          listings:listings(channel, external_id, status)
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  }

  function handlePricingClick(product: Product) {
    setPricingDrawerProducts([product]);
    setPricingDrawerOpen(true);
  }

  function handleBatchPricing() {
    if (selectedProducts.length > 0) {
      setPricingDrawerProducts(selectedProducts);
      setPricingDrawerOpen(true);
    }
  }

  function handleEditClick(product: Product) {
    setEditProduct(product);
    setEditDialogOpen(true);
  }

  function handleImageClick(product: Product) {
    setImageProduct(product);
    setImageDialogOpen(true);
  }

  function handleRowSelection(product: Product) {
    setSelectedProducts((prev) =>
      prev.some((p) => p.id === product.id)
        ? prev.filter((p) => p.id !== product.id)
        : [...prev, product]
    );
  }

  function handleSelectAll() {
    if (selectedProducts.length === products.length) {
      setSelectedProducts([]);
    } else {
      setSelectedProducts(products);
    }
  }

  const table = useReactTable({
    data: products,
    columns,
    state: {
      globalFilter,
      rowSelection: selectedProducts.reduce((acc, p) => ({ ...acc, [p.id]: true }), {}),
    },
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: (updater) => {
      const newSelection = typeof updater === 'function' ? updater(selectedProducts.reduce((acc, p) => ({ ...acc, [p.id]: true }), {})) : updater;
      setSelectedProducts(products.filter(p => newSelection[p.id]));
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Catálogo</h1>
          <p className="text-muted-foreground">Produtos base e mapeamento por canal</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleBatchPricing} disabled={selectedProducts.length === 0} className="px-3 py-2 text-sm font-medium rounded-lg border bg-muted hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
            <Calculator className="h-4 w-4" />
            Precificar ({selectedProducts.length})
          </button>
          <button onClick={() => { setEditProduct(null); setEditDialogOpen(true); }} className="px-4 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Novo Produto
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Buscar por SKU, nome, categoria..."
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <select className="border rounded-lg px-3 py-2 text-sm" aria-label="Filtrar por status">
            <option value="">Todos</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
          <select className="border rounded-lg px-3 py-2 text-sm" aria-label="Filtrar por canal">
            <option value="">Todos os canais</option>
            <option value="mercadolivre">Mercado Livre</option>
            <option value="shopee">Shopee</option>
            <option value="unmapped">Não mapeados</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full" role="grid">
            <thead className="bg-muted/50">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {header.isPlaceholder ? null : header.column.columnDef.header ? header.column.columnDef.header : null}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-muted-foreground">
                    Carregando...
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-muted-foreground">
                    Nenhum produto encontrado
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-muted/50 transition-colors"
                    onClick={() => handleRowSelection(row.original)}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {cell.column.columnDef.cell ? cell.column.columnDef.cell(cell.getContext()) : cell.getValue()}
                      </td>
                    ))}
                  </tr>
                ))}
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="border-t px-4 py-3 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {table.getRowModel().rows.length} de {products.length} produtos
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="p-1.5 rounded hover:bg-accent disabled:opacity-50"
            >
              <ChevronDown className="h-4 w-4 rotate-180" />
            </button>
            <span className="text-sm">
              Página {table.getState().pagination.pageIndex + 1} de {table.getPageCount()}
            </span>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="p-1.5 rounded hover:bg-accent disabled:opacity-50"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Drawers & Dialogs */}
      <PricingDrawer
        open={pricingDrawerOpen}
        onOpenChange={setPricingDrawerOpen}
        products={pricingDrawerProducts}
      />
      <ProductFormDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        product={editProduct}
        onSuccess={fetchProducts}
      />
    </div>
  );
}