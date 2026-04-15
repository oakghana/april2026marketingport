-- Check clients table schema
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'clients' 
  AND table_schema = 'public'
  AND column_name = 'id'
ORDER BY ordinal_position;

-- Check locations table schema  
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'locations' 
  AND table_schema = 'public'
  AND column_name = 'id'
ORDER BY ordinal_position;
