-- Check if UUID 4213bcf7-3853-47b0-909e-24dabb79c90c exists in profiles
SELECT 
    id,
    email,
    full_name,
    user_type,
    is_active,
    created_at
FROM public.user_profiles
WHERE id = '4213bcf7-3853-47b0-909e-24dabb79c90c';

-- Check if it exists in auth.users
SELECT 
    id,
    email,
    created_at,
    email_confirmed_at
FROM auth.users
WHERE id = '4213bcf7-3853-47b0-909e-24dabb79c90c';
