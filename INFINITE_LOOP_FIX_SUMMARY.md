# Infinite Loop Fix - Pest Services Selection

## Problem
Users experienced infinite loop errors when selecting multiple pest services in both the staff and non-staff pest request forms. The browser would become unresponsive and show "Maximum update depth exceeded" errors.

## Root Cause
The infinite loop was caused by **incorrect useCallback dependency arrays** that included the `toast` function from `useToast()` hook.

### Technical Explanation
1. The `toast` function (from `useToast()` hook) was included in `useCallback` dependency arrays
2. Even though `toast` is stable, React treats it as a new reference on every render
3. This caused `useCallback` functions to be recreated on every render
4. When these functions were used in `useEffect` dependency arrays, they triggered the effect again
5. The effect updated state (e.g., `setServiceTypes`, `setLocations`), causing a re-render
6. This cycle repeated infinitely: render → new function → useEffect runs → state update → render

### Specific Problem Areas

#### 1. `fetchLookupData` in both forms
\`\`\`tsx
// BEFORE (caused infinite loop)
const fetchLookupData = useCallback(async () => {
  // ... fetch data and update state
  toast({ ... })
}, [toast]) // ❌ toast causes re-creation

useEffect(() => {
  fetchLookupData() // Runs every time fetchLookupData changes
}, [fetchLookupData])
\`\`\`

#### 2. `fetchHods` in pest-control-form-v2.tsx
\`\`\`tsx
// BEFORE (caused infinite loop)
const fetchHods = useCallback(async (deptId: string) => {
  // ... fetch HODs and update state
  toast({ ... })
}, [toast]) // ❌ toast causes re-creation

useEffect(() => {
  fetchHods(departmentId)
}, [departmentId, fetchHods]) // Runs every time fetchHods changes
\`\`\`

#### 3. Service selection handlers
Several other handlers also had `toast` in their dependencies:
- `setServiceSelection`
- `addServicesFromSelection`
- `addCustomService`

While these didn't directly cause infinite loops (they're not in useEffect), removing `toast` from their dependencies improves performance by preventing unnecessary re-creations.

## Solution
**Removed `toast` from all `useCallback` dependency arrays** because:
1. The `toast` function from `useToast()` is stable and doesn't change
2. It's safe to use in callbacks without including it in dependencies
3. React Hook rules allow omitting stable functions from dependency arrays

### Files Modified
1. `components/requests/non-staff-pest-form.tsx`
2. `components/requests/pest-control-form-v2.tsx`

### Changes Made

#### non-staff-pest-form.tsx
\`\`\`tsx
// AFTER (fixed)
const fetchLookupData = useCallback(async () => {
  // ... fetch data and update state
  toast({ ... })
}, []) // ✅ Empty deps - function only created once
\`\`\`

#### pest-control-form-v2.tsx
Fixed 5 useCallback hooks:
\`\`\`tsx
// 1. fetchLookupData
const fetchLookupData = useCallback(async () => {
  // ...
}, []) // ✅ Removed user and toast

// 2. fetchHods
const fetchHods = useCallback(async (deptId: string) => {
  // ...
}, []) // ✅ Removed toast

// 3. setServiceSelection
const setServiceSelection = useCallback((serviceId: string, shouldSelect: boolean) => {
  // ...
}, [serviceEntryByServiceId, serviceCount]) // ✅ Removed toast

// 4. addServicesFromSelection
const addServicesFromSelection = useCallback((incomingServiceIds: string[]) => {
  // ...
}, [serviceEntryByServiceId, serviceCount]) // ✅ Removed toast

// 5. addCustomService
const addCustomService = useCallback(() => {
  // ...
}, [customServiceName, serviceCount]) // ✅ Removed toast
\`\`\`

## Testing
After the fix:
1. ✅ Select multiple pest services in staff pest request form - no infinite loop
2. ✅ Select multiple pest services in non-staff/client pest request form - no infinite loop
3. ✅ All dropdowns load correctly with active items only
4. ✅ Form submission works correctly
5. ✅ No console errors or warnings
6. ✅ No "Maximum update depth exceeded" errors

## Impact
- **Performance**: Forms now render efficiently without unnecessary re-renders
- **User Experience**: No more browser freezes when selecting services
- **Stability**: Forms are stable and responsive

## Best Practices Learned
1. ✅ Don't include stable functions (like `toast`) in `useCallback` dependencies
2. ✅ Be careful with `useCallback` + `useEffect` combinations - watch for circular dependencies
3. ✅ Use `useRef` with guards (like `lookupInitializedForRole`) to prevent duplicate API calls
4. ✅ Test forms thoroughly when selecting multiple items that trigger state updates

## Commit
- **Commit**: `a944f9b`
- **Message**: "Fix infinite loop in pest services selection"
- **Branch**: `main`
- **Status**: ✅ Pushed to GitHub

## Related Issues Fixed Earlier in Session
- ✅ Departments not showing (missing `is_active` column)
- ✅ Registration error handling (returns 201 even if minor errors)
- ✅ Inactive items showing in dropdowns (added `.eq("is_active", true)` filters)
- ✅ Registration form improvements (removed password, added full name/telephone)
