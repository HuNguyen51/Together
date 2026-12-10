-- docs/02 §2 join_requests
CREATE TABLE IF NOT EXISTS join_requests (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id    uuid        NOT NULL REFERENCES plans (id) ON DELETE CASCADE,
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    message    text,
    status     text        NOT NULL DEFAULT 'PENDING',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT join_requests_status_check    CHECK (status IN ('PENDING', 'APPROVED', 'DECLINED', 'WITHDRAWN', 'LEFT')),
    CONSTRAINT join_requests_message_length  CHECK (message IS NULL OR char_length(message) <= 300)
);

-- R-02: mỗi người chỉ có MỘT yêu cầu còn hiệu lực (PENDING hoặc APPROVED) trên mỗi plan.
CREATE UNIQUE INDEX IF NOT EXISTS join_requests_one_active_idx
    ON join_requests (plan_id, user_id)
    WHERE status IN ('PENDING', 'APPROVED');

-- Đếm thành viên / liệt kê yêu cầu của một plan.
CREATE INDEX IF NOT EXISTS join_requests_plan_status_idx ON join_requests (plan_id, status);

-- "Buổi của tôi": các plan tôi tham gia / đang chờ.
CREATE INDEX IF NOT EXISTS join_requests_user_id_idx ON join_requests (user_id);
