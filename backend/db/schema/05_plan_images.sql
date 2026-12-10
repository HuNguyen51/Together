-- docs/02 §2 plan_images: 0–10 ảnh mỗi plan (F-16). position = 0 là thumbnail.
-- file_key là đường dẫn TƯƠNG ĐỐI trong kho ảnh (ví dụ plans/<userId>/<uuid>.jpg);
-- API ghép thành URL khi trả về, nên đổi IP LAN / domain không phải sửa DB.
CREATE TABLE IF NOT EXISTS plan_images (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    plan_id    uuid        NOT NULL REFERENCES plans (id) ON DELETE CASCADE,
    position   int         NOT NULL,
    file_key   text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),

    -- CHECK 0–9 cùng UNIQUE (plan_id, position) ⇒ tối đa 10 ảnh mỗi plan.
    CONSTRAINT plan_images_position_range CHECK (position BETWEEN 0 AND 9),
    CONSTRAINT plan_images_plan_position  UNIQUE (plan_id, position)
);
