-- pgcrypto: dùng crypt() + gen_salt('bf') để seed sẵn mật khẩu băm bcrypt ngay trong SQL.
-- gen_random_uuid() có sẵn trong PostgreSQL 13+, không cần extension.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
