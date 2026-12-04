-- Initial administrator (info@d2a.pro / admin). Only a PBKDF2-SHA256 hash is stored.
-- Change the password from /admin/account after the first sign-in.
INSERT INTO `admin_users` (`id`, `email`, `username`, `password_hash`, `created_at`, `updated_at`)
SELECT 'admin-1', 'info@d2a.pro', 'admin', 'pbkdf2_sha256$100000$s0By0WTbcuOR26FjY82EOA==$2KN7RebTof2tBevaYVg8QdB4uJHATn6OO8RbJL7sqf4=', '2026-12-04T00:00:00.000Z', '2026-12-04T00:00:00.000Z'
WHERE NOT EXISTS (SELECT 1 FROM `admin_users` WHERE `email` = 'info@d2a.pro' OR `username` = 'admin');
