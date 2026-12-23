$files = @(
  'src/components/ui/Toaster.tsx',
  'src/components/layout/Sidebar.tsx',
  'src/components/catalog/ProductFormDialog.tsx',
  'src/components/layout/Header.tsx',
  'src/components/catalog/PricingDrawer.tsx',
  'src/components/dashboard/SLAAlertCard.tsx',
  'src/components/dashboard/RevenueChart.tsx',
  'src/components/dashboard/MarginChart.tsx',
  'src/app/telegram/page.tsx',
  'src/components/dashboard/KPICard.tsx',
  'src/app/signup/page.tsx',
  'src/app/help/page.tsx',
  'src/app/settings/page.tsx',
  'src/app/dashboard/page.tsx',
  'src/app/profile/page.tsx',
  'src/app/catalog/page.tsx',
  'src/app/orders/page.tsx',
  'src/app/margin/page.tsx',
  'src/app/login/page.tsx',
  'src/app/integrations/page.tsx',
  'src/app/api/auth/shopee/callback/route.ts',
  'src/app/ai-studio/page.tsx',
  'src/app/api/auth/ml/callback/route.ts',
  'src/app/ads/page.tsx'
)

foreach ($f in $files) {
  $path = "src\$f"
  if (Test-Path $path) {
    $content = Get-Content $path -Raw
    $newContent = $content -replace '@seller-hub/shared/', '@/lib/shared/'
    if ($content -ne $newContent) {
      Set-Content $path $newContent
      Write-Host "Updated: $path"
    }
  }
}