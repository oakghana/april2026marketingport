# 🔐 Quick Setup Guide - Route Guards

## For Other Pages That Need Protection

### Step 1: Identify Pages to Protect

Check `lib/route-permissions.ts` for routes that need guards:
- Admin pages
- Financial pages (invoices, payments)
- Director/HOD approval pages
- Any page with sensitive operations

### Step 2: Add RouteGuard to Page

**Example: Protecting Payment Page**

1. **Import RouteGuard**:
\`\`\`tsx
import { RouteGuard } from "@/components/route-guard"
\`\`\`

2. **Wrap Content** (extract existing component):
\`\`\`tsx
// Before:
export default function PaymentPage() {
  return (
    <div>Payment content...</div>
  )
}

// After:
function PaymentPageContent() {
  return (
    <div>Payment content...</div>
  )
}

export default function PaymentPage() {
  return (
    <RouteGuard 
      requiredRoles={["accounts", "regional-accounts", "director", "admin"]}
      redirectOnUnauthorized={true}
    >
      <PaymentPageContent />
    </RouteGuard>
  )
}
\`\`\`

### Step 3: Test

1. Login as unauthorized role
2. Try to access page via URL
3. Should redirect with error message
4. Login as authorized role
5. Should access successfully

---

## Quick Reference: Common Role Combinations

### Admin Only
\`\`\`tsx
requiredRoles={["admin"]}
\`\`\`

### Financial Operations
\`\`\`tsx
requiredRoles={["accounts", "regional-accounts", "director", "admin"]}
\`\`\`

### Management (Director/HOD)
\`\`\`tsx
requiredRoles={["hod", "director", "admin"]}
\`\`\`

### Marketing Operations
\`\`\`tsx
requiredRoles={["marketing-head", "marketing-head-office", "regional-marketing", "marketing-staff", "hod", "director", "admin"]}
\`\`\`

---

## Files Modified So Far

✅ `middleware.ts` - Server-side protection
✅ `lib/route-permissions.ts` - Route configuration  
✅ `components/route-guard.tsx` - Client component
✅ `app/dashboard/invoices/raise/page.tsx` - Example implementation

---

## Next Pages to Protect (High Priority)

1. **`app/dashboard/invoices/new/page.tsx`** - Create invoice
2. **`app/dashboard/invoices/[id]/edit/page.tsx`** - Edit invoice
3. **`app/dashboard/payments/*`** - Payment operations
4. **`app/dashboard/admin/*`** - Admin pages
5. **`app/dashboard/director-approvals/*`** - Director workflows
6. **`app/dashboard/users/*`** - User management

---

## Testing Checklist

For each protected page:
- [ ] Login as admin → Should access ✅
- [ ] Login as director → Check if allowed ✅/❌
- [ ] Login as accounts → Check if allowed ✅/❌
- [ ] Login as marketing → Should be blocked ❌
- [ ] Try direct URL navigation
- [ ] Check error message is clear
- [ ] Verify redirect works correctly

---

## Common Mistakes to Avoid

❌ **Don't** forget to rename the main component when wrapping
❌ **Don't** use only client-side guards (middleware is essential)
❌ **Don't** forget to import RouteGuard
❌ **Don't** use incorrect role names (check database)

✅ **Do** test with multiple roles
✅ **Do** check middleware logs
✅ **Do** provide clear error messages
✅ **Do** keep route-permissions.ts updated

---

## Need Help?

1. Check `ROUTE_BASED_ACCESS_CONTROL_COMPLETE.md` for full documentation
2. Look at `app/dashboard/invoices/raise/page.tsx` for working example
3. Test with browser DevTools Network tab to see redirects
4. Check server logs for `[Middleware]` messages
