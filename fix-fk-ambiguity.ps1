# PowerShell Script to Fix Foreign Key Ambiguity Issues
# Run this from the project root directory

Write-Host "🔧 Starting Foreign Key Ambiguity Fix..." -ForegroundColor Cyan

$fixedCount = 0
$apiPath = "app\api"

# Get all TypeScript files in the API directory
$files = Get-ChildItem -Path $apiPath -Filter "*.ts" -Recurse

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $originalContent = $content
    
    # Fix roles!inner( to roles!user_profiles_role_id_fkey!inner(
    $content = $content -replace 'roles!inner\(', 'roles!user_profiles_role_id_fkey!inner('
    
    # Fix locations!inner( to locations!user_profiles_location_id_fkey!inner( 
    # Only when it's in user_profiles context (after select with id, location_id, role_id pattern)
    $content = $content -replace '(?<=select\([^)]*)\blocations!inner\(', 'locations!user_profiles_location_id_fkey!inner('
    
    # Additional pattern: when locations appears with roles in the same select
    $content = $content -replace 'roles!user_profiles_role_id_fkey!inner\([^)]+\),\s*locations!inner\(', 'roles!user_profiles_role_id_fkey!inner$&locations!user_profiles_location_id_fkey!inner('
    $content = $content -replace '(?<=roles!user_profiles_role_id_fkey!inner\([^)]+\),\s*)locations!inner\(', 'locations!user_profiles_location_id_fkey!inner('
    
    # Save if changed
    if ($content -ne $originalContent) {
        Set-Content $file.FullName -Value $content -NoNewline
        Write-Host "✅ Fixed: $($file.FullName -replace [regex]::Escape($PWD), '')" -ForegroundColor Green
        $fixedCount++
    }
}

Write-Host "`n🎉 Fixed $fixedCount file(s)" -ForegroundColor Green
Write-Host "📝 Please test the following operations:" -ForegroundColor Yellow
Write-Host "  1. Assign pest requests" -ForegroundColor White
Write-Host "  2. Claim/release requests" -ForegroundColor White  
Write-Host "  3. Generate estimates" -ForegroundColor White
Write-Host "  4. Create invoices" -ForegroundColor White
Write-Host "  5. Load team member dropdown" -ForegroundColor White
