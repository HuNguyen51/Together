-- Yêu cầu tham gia mẫu, khớp trạng thái plan ở 01_plans.sql:
--   plan 1 (an, 3 chỗ):   binh APPROVED, chi PENDING
--   plan 2 (binh, 2 chỗ): an PENDING
--   plan 3 (chi, 2 chỗ):  an + demo APPROVED → plan FULL (R-04)
--   plan 5 (demo, 4 chỗ): binh APPROVED, chi DECLINED
--   plan 6 (binh, 8 chỗ): demo PENDING
INSERT INTO join_requests (id, plan_id, user_id, message, status, created_at, updated_at) VALUES
    ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000002',
     'Cho mình đi với nhé!', 'APPROVED', now() - interval '19 hours', now() - interval '17 hours'),
    ('c0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000003',
     'Mình mới chuyển tới Q1, đi chung được không?', 'PENDING', now() - interval '5 hours', now() - interval '5 hours'),
    ('c0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001',
     'Mình rảnh chiều thứ 7.', 'PENDING', now() - interval '3 hours', now() - interval '3 hours'),
    ('c0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001',
     NULL, 'APPROVED', now() - interval '28 hours', now() - interval '26 hours'),
    ('c0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000004',
     'Cho mình một vé nha.', 'APPROVED', now() - interval '6 hours', now() - interval '4 hours'),
    ('c0000000-0000-4000-8000-000000000006', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000002',
     NULL, 'APPROVED', now() - interval '13 hours', now() - interval '12 hours'),
    ('c0000000-0000-4000-8000-000000000007', 'b0000000-0000-4000-8000-000000000005', 'a0000000-0000-4000-8000-000000000003',
     'Mình ăn chay được không?', 'DECLINED', now() - interval '13 hours', now() - interval '11 hours'),
    ('c0000000-0000-4000-8000-000000000008', 'b0000000-0000-4000-8000-000000000006', 'a0000000-0000-4000-8000-000000000004',
     'Mình đá hậu vệ.', 'PENDING', now() - interval '1 hour', now() - interval '1 hour')
ON CONFLICT DO NOTHING;

-- Thành viên cho 6 plan từ mock của mobile, để memberCount khớp mock:
--   Cà phê Thảo Điền 2/4 · Xem phim 3/3 (FULL) · Lẩu hải sản 3/6 · Dạo Nguyễn Huệ 1/5 · Đá cầu 1/3 · Gia Bảo 0/2
INSERT INTO join_requests (id, plan_id, user_id, message, status, created_at, updated_at) VALUES
    ('c0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000001', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000102', 'b0000000-0000-4000-8000-000000000014', 'a0000000-0000-4000-8000-000000000002', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000103', 'b0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000001', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000104', 'b0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000003', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000105', 'b0000000-0000-4000-8000-000000000016', 'a0000000-0000-4000-8000-000000000004', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000106', 'b0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000002', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000107', 'b0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000003', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000108', 'b0000000-0000-4000-8000-000000000017', 'a0000000-0000-4000-8000-000000000009', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000109', 'b0000000-0000-4000-8000-000000000018', 'a0000000-0000-4000-8000-000000000004', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour'),
    ('c0000000-0000-4000-8000-000000000110', 'b0000000-0000-4000-8000-000000000019', 'a0000000-0000-4000-8000-000000000002', NULL, 'APPROVED', now() - interval '2 hours', now() - interval '1 hour')
ON CONFLICT DO NOTHING;
