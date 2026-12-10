-- 13 plan mẫu (+ 6 plan từ mock của mobile ở cuối file): đủ 2 loại, nhiều khu vực và danh mục.
-- Giờ tính theo now() lúc seed chạy lần đầu, nên các buổi có lịch luôn ở tương lai.
-- 13:00 UTC = 20:00 giờ Việt Nam.
-- Hai plan cuối để thử bộ lọc: một plan đã qua giờ và một plan đã huỷ, cả hai KHÔNG hiện trong danh sách.
INSERT INTO plans (id, host_id, kind, title, description, category, area, address, start_at, capacity, status, created_at, updated_at) VALUES
    ('b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'SCHEDULED',
     'Cà phê tối thứ 7', 'Ngồi cà phê nói chuyện linh tinh, ai mới tới thành phố cũng được.',
     'coffee', 'Quận 1', '123 Lê Lợi, Q1', date_trunc('day', now()) + interval '2 days 13 hours', 3, 'OPEN',
     now() - interval '20 hours', now() - interval '20 hours'),

    ('b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002', 'OPEN',
     'Cuối tuần ai rảnh đi chơi không?', 'Chưa biết đi đâu, ai có ý tưởng thì rủ mình nhé.',
     'other', 'Quận 3', NULL, NULL, 2, 'OPEN',
     now() - interval '18 hours', now() - interval '18 hours'),

    ('b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000003', 'SCHEDULED',
     'Xem phim tối thứ 6', 'Xem suất 20h, mua vé trước nên báo sớm nha.',
     'movie', 'Quận 1', 'Vincom Đồng Khởi, 72 Lê Thánh Tôn, Q1', date_trunc('day', now()) + interval '1 day 13 hours', 2, 'FULL',
     now() - interval '30 hours', now() - interval '4 hours'),

    ('b0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000001', 'OPEN',
     'Đi dạo phố đi bộ Nguyễn Huệ', 'Tối nào rảnh thì đi dạo, chụp ảnh, ăn vặt.',
     'walk', 'Quận 1', NULL, NULL, 4, 'OPEN',
     now() - interval '16 hours', now() - interval '16 hours'),

    ('b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000004', 'SCHEDULED',
     'Ăn ốc Vĩnh Khánh', 'Đi ăn ốc, chia tiền đều.',
     'food', 'Quận 4', '534 Vĩnh Khánh, Q4', date_trunc('day', now()) + interval '3 days 12 hours', 4, 'OPEN',
     now() - interval '14 hours', now() - interval '14 hours'),

    ('b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000002', 'SCHEDULED',
     'Đá banh mini sáng Chủ nhật', 'Thiếu người đá sân 7, trình độ nào cũng được.',
     'sport', 'Bình Thạnh', 'Sân bóng Thanh Đa, Bình Thạnh', date_trunc('day', now()) + interval '4 days', 8, 'OPEN',
     now() - interval '12 hours', now() - interval '12 hours'),

    ('b0000000-0000-4000-8000-000000000007', 'a0000000-0000-4000-8000-000000000003', 'SCHEDULED',
     'Cà phê sách cuối tuần', 'Mang sách theo, đọc rồi kể nhau nghe.',
     'coffee', 'Thủ Đức', '1 Võ Văn Ngân, Thủ Đức', date_trunc('day', now()) + interval '5 days 2 hours', 2, 'OPEN',
     now() - interval '10 hours', now() - interval '10 hours'),

    ('b0000000-0000-4000-8000-000000000008', 'a0000000-0000-4000-8000-000000000004', 'OPEN',
     'Tìm bạn chơi board game', 'Có sẵn Catan và Ma Sói, tìm thêm người chơi.',
     'game', 'Phú Nhuận', NULL, NULL, 3, 'OPEN',
     now() - interval '8 hours', now() - interval '8 hours'),

    ('b0000000-0000-4000-8000-000000000009', 'a0000000-0000-4000-8000-000000000001', 'SCHEDULED',
     'Nghe nhạc acoustic', NULL,
     'music', 'Quận 3', '6E1 Ngô Thời Nhiệm, Q3', date_trunc('day', now()) + interval '6 days 13 hours', 3, 'OPEN',
     now() - interval '6 hours', now() - interval '6 hours'),

    ('b0000000-0000-4000-8000-000000000010', 'a0000000-0000-4000-8000-000000000002', 'OPEN',
     'Học nhóm tiếng Anh', 'Luyện nói tiếng Anh mỗi tuần một buổi.',
     'study', 'Gò Vấp', NULL, NULL, 5, 'OPEN',
     now() - interval '4 hours', now() - interval '4 hours'),

    ('b0000000-0000-4000-8000-000000000011', 'a0000000-0000-4000-8000-000000000003', 'OPEN',
     'Đi Vũng Tàu cuối tháng', 'Đi xe máy, ở 1 đêm, ai đi chung cho vui.',
     'travel', 'Quận 7', NULL, NULL, 3, 'OPEN',
     now() - interval '2 hours', now() - interval '2 hours'),

    -- Đã qua giờ: không hiện trong danh sách (R-06).
    ('b0000000-0000-4000-8000-000000000012', 'a0000000-0000-4000-8000-000000000001', 'SCHEDULED',
     'Trà sữa chiều qua', NULL,
     'drink', 'Quận 1', '45 Nguyễn Huệ, Q1', now() - interval '1 day', 2, 'OPEN',
     now() - interval '3 days', now() - interval '3 days'),

    -- Đã huỷ: không hiện trong danh sách (R-07).
    ('b0000000-0000-4000-8000-000000000013', 'a0000000-0000-4000-8000-000000000002', 'SCHEDULED',
     'Lẩu nướng tối Chủ nhật', NULL,
     'food', 'Quận 5', '200 Trần Hưng Đạo, Q5', date_trunc('day', now()) + interval '4 days 12 hours', 4, 'CANCELLED',
     now() - interval '2 days', now() - interval '1 day')
ON CONFLICT DO NOTHING;

-- 6 plan lấy từ dữ liệu giả cũ của mobile (mockPlans p-1 … p-6), giữ tiêu đề, khu vực, địa chỉ, số chỗ, trạng thái.
-- Mock dùng "now() + vài giờ"; ở đây đổi sang ngày mai trở đi để demo không bị qua giờ sau khi seed.
-- memberCount của mock được tạo bằng join_requests APPROVED trong 02_join_requests.sql.
INSERT INTO plans (id, host_id, kind, title, description, category, area, address, start_at, capacity, status, created_at, updated_at) VALUES
    ('b0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000005', 'SCHEDULED',
     'Cà phê cuối tuần ở Thảo Điền', NULL,
     'coffee', 'Thủ Đức', '12 Ngô Quang Huy, Thảo Điền', date_trunc('day', now()) + interval '1 day 3 hours', 4, 'OPEN',
     now() - interval '9 hours', now() - interval '9 hours'),

    ('b0000000-0000-4000-8000-000000000015', 'a0000000-0000-4000-8000-000000000006', 'OPEN',
     'Cuối tuần ai rảnh đi đâu đó không?', NULL,
     'other', 'Quận 3', NULL, NULL, 2, 'OPEN',
     now() - interval '7 hours', now() - interval '7 hours'),

    ('b0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000007', 'SCHEDULED',
     'Xem phim suất tối', NULL,
     'movie', 'Quận 1', 'CGV Vincom Đồng Khởi', date_trunc('day', now()) + interval '1 day 13 hours', 3, 'FULL',
     now() - interval '26 hours', now() - interval '3 hours'),

    ('b0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000008', 'SCHEDULED',
     'Ăn lẩu hải sản', NULL,
     'food', 'Quận 4', '45 Vĩnh Khánh', date_trunc('day', now()) + interval '2 days 12 hours', 6, 'OPEN',
     now() - interval '15 hours', now() - interval '15 hours'),

    ('b0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000009', 'SCHEDULED',
     'Đi dạo phố đi bộ Nguyễn Huệ', NULL,
     'walk', 'Quận 1', 'Phố đi bộ Nguyễn Huệ', date_trunc('day', now()) + interval '3 days 13 hours', 5, 'OPEN',
     now() - interval '5 hours', now() - interval '5 hours'),

    ('b0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000010', 'OPEN',
     'Tìm người đá cầu sáng Chủ nhật', NULL,
     'sport', 'Bình Thạnh', NULL, NULL, 3, 'OPEN',
     now() - interval '3 hours', now() - interval '3 hours')
ON CONFLICT DO NOTHING;
