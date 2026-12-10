-- docs/02 §2 plans. "Đã qua giờ" không lưu, API tính khi đọc (R-06).
CREATE TABLE IF NOT EXISTS plans (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    host_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kind        text        NOT NULL,
    title       text        NOT NULL,
    description text,
    category    text        NOT NULL,
    area        text        NOT NULL,
    address     text,
    start_at    timestamptz,
    capacity    int         NOT NULL,                -- số người NGOÀI host
    status      text        NOT NULL DEFAULT 'OPEN',
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT plans_kind_check        CHECK (kind IN ('SCHEDULED', 'OPEN')),
    CONSTRAINT plans_status_check      CHECK (status IN ('OPEN', 'FULL', 'CANCELLED')),
    CONSTRAINT plans_category_check    CHECK (category IN (
        'coffee', 'food', 'drink', 'movie', 'walk', 'sport',
        'music', 'game', 'travel', 'study', 'other'
    )),
    CONSTRAINT plans_title_length       CHECK (char_length(title) BETWEEN 1 AND 100),
    CONSTRAINT plans_description_length CHECK (description IS NULL OR char_length(description) <= 1000),
    CONSTRAINT plans_area_length        CHECK (char_length(area) BETWEEN 1 AND 100),
    CONSTRAINT plans_capacity_range     CHECK (capacity BETWEEN 1 AND 20),
    -- SCHEDULED bắt buộc có địa chỉ và giờ bắt đầu; OPEN thì không.
    CONSTRAINT plans_scheduled_fields   CHECK (kind = 'OPEN' OR (address IS NOT NULL AND start_at IS NOT NULL))
);

-- Danh sách Khám phá: lọc plan đang mở, sắp xếp COALESCE(start_at, created_at), id (docs/03).
CREATE INDEX IF NOT EXISTS plans_feed_idx
    ON plans ((COALESCE(start_at, created_at)), id)
    WHERE status IN ('OPEN', 'FULL');

-- "Buổi của tôi": các plan tôi tạo.
CREATE INDEX IF NOT EXISTS plans_host_id_idx ON plans (host_id);
