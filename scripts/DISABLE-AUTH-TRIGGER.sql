-- Temporarily disable the trigger that's causing issues
ALTER TABLE auth.users DISABLE TRIGGER on_auth_user_created;

-- List all triggers to confirm it's disabled
SELECT 
    trigger_name,
    event_object_table,
    action_statement,
    tg.tgenabled as enabled_status
FROM information_schema.triggers t
JOIN pg_trigger tg ON tg.tgname = t.trigger_name
WHERE event_object_schema = 'auth' 
AND event_object_table = 'users'
AND trigger_name = 'on_auth_user_created';
