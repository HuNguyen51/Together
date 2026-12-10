-- docs/02 §2 messages. Phòng chat = plan, không cần bảng conversations.
CREATE TABLE IF NOT EXISTS messages (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id    uuid        NOT NULL REFERENCES plans (id) ON DELETE CASCADE,
    sender_id  uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    body       text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT messages_body_length CHECK (char_length(body) BETWEEN 1 AND 2000)
);

-- Tải tin nhắn mới hơn `after` theo thời gian (polling).
CREATE INDEX IF NOT EXISTS messages_plan_created_idx ON messages (plan_id, created_at);
