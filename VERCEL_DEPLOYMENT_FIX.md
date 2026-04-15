# 🚨 Vercel Deployment Error Fix Guide

## Error Message
\`\`\`
Application error: a client-side exception has occurred while loading v0-qcc-marketing-ap-git-7a6084-ohemengappiah-gmailcoms-projects.vercel.app
\`\`\`

## 🎯 Root Causes & Solutions

### 1. Missing Environment Variables (Most Likely) 🔴

**Problem:** Vercel doesn't have your Supabase credentials

**Check:** 
1. Go to: https://vercel.com/dashboard
2. Select your project
3. Go to **Settings** → **Environment Variables**

**Required Variables:**
\`\`\`bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
\`\`\`

**How to Add:**
1. In Vercel Dashboard → Settings → Environment Variables
2. Add `NEXT_PUBLIC_SUPABASE_URL`
   - Value: `https://llwbwxwqcjgbwsbabbjt.supabase.co`
3. Add `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Value: Get from Supabase Dashboard → Project Settings → API
4. Check boxes for: **Production**, **Preview**, **Development**
5. Click **Save**
6. **Trigger Redeploy**: Go to Deployments → Click "..." → Redeploy

---

### 2. Browser Console Check 🔍

**To see the actual error:**
1. Open the Vercel deployment URL in browser
2. Press `F12` to open DevTools
3. Click **Console** tab
4. Look for red error messages

**Common Errors You Might See:**

#### Error: "process is not defined"
**Cause:** Trying to access Node.js `process.env` in client components
**Fix:** ✅ Already fixed - we use `NEXT_PUBLIC_` prefix

#### Error: "Cannot read properties of undefined"
**Cause:** Environment variables not set
**Fix:** Add variables in Vercel dashboard (see #1 above)

#### Error: "Hydration failed"
**Cause:** Server/client HTML mismatch
**Fix:** Check layout.tsx (see #3 below)

---

### 3. Font Loading Issue (layout.tsx) ⚠️

**Current Issue in layout.tsx:**
\`\`\`tsx
const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })
\`\`\`

**Problem:** Fonts imported but not used (underscore prefix means unused)

**Fix:** Apply the fonts to body:
