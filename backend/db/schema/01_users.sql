-- docs/02 §2 users
CREATE TABLE IF NOT EXISTS users (
    id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    username      text        NOT NULL,
    password_hash text        NOT NULL,
    display_name  text        NOT NULL,
    bio           text,
    avatar_url    text,
    created_at    timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT users_username_key        UNIQUE (username),
    -- Lưu chữ thường, 2–30 ký tự [a-z0-9_]
    CONSTRAINT users_username_format     CHECK (username ~ '^[a-z0-9_]{2,30}$'),
    CONSTRAINT users_display_name_length CHECK (char_length(display_name) BETWEEN 1 AND 50),
    CONSTRAINT users_bio_length          CHECK (bio IS NULL OR char_length(bio) <= 300)
);
