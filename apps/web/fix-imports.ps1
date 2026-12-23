$files = Get-ChildItem -Recurse -Include *.tsx, *.ts -File | Where-Object { $_.FullName -notmatch 'node_modules' }

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $newContent = $content -replace '@seller-hub/shared/', '@/lib/shared/'
    if ($content -ne $newContent) {
        Set-Content $file.FullName $newContent
        Write-Host "Updated: $($file.FullName)"
    }
}