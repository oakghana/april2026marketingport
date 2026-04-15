# =====================================================
# Quick Fix Script - Clear Cache and Restart
# =====================================================
# This script:
# 1. Stops any running Next.js processes
# 2. Clears the .next cache folder
# 3. Restarts the development server
# =====================================================

Write-Host "🔧 Fixing Next.js Cache Issues..." -ForegroundColor Cyan
Write-Host ""

# Step 1: Stop running Next.js processes
Write-Host "1. Stopping any running Next.js processes..." -ForegroundColor Yellow
try {
    Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
    Write-Host "   ✅ Stopped Node processes" -ForegroundColor Green
} catch {
    Write-Host "   ⚠️  No Node processes running" -ForegroundColor Gray
}

Start-Sleep -Seconds 2

# Step 2: Clear .next cache
Write-Host ""
Write-Host "2. Clearing .next cache folder..." -ForegroundColor Yellow
if (Test-Path ".next") {
    Remove-Item -Path ".next" -Recurse -Force
    Write-Host "   ✅ Cache cleared" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  No .next folder found" -ForegroundColor Gray
}

# Step 3: Instructions for next steps
Write-Host ""
Write-Host "✅ Cache cleared successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next Steps:" -ForegroundColor Cyan
Write-Host "   1. Make sure you ran the Supabase migration scripts:" -ForegroundColor White
Write-Host "      • scripts/add-ghana-locations.sql" -ForegroundColor Gray
Write-Host "      • scripts/add-qcc-departments.sql" -ForegroundColor Gray
Write-Host ""
Write-Host "   2. Start the development server:" -ForegroundColor White
Write-Host "      npm run dev" -ForegroundColor Yellow
Write-Host ""
Write-Host "   3. Test registration at http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "⚠️  IMPORTANT: Registration will still fail if you haven't run" -ForegroundColor Red
Write-Host "   the migration scripts in Supabase SQL Editor!" -ForegroundColor Red
Write-Host ""

# Option to start dev server
$response = Read-Host "Do you want to start the dev server now? (y/n)"
if ($response -eq "y" -or $response -eq "Y") {
    Write-Host ""
    Write-Host "🚀 Starting development server..." -ForegroundColor Cyan
    npm run dev
} else {
    Write-Host ""
    Write-Host "👍 Run 'npm run dev' when you're ready!" -ForegroundColor Cyan
}
