-- 4 tài khoản mẫu, cùng mật khẩu 123456 (docs/02 §6 + tài khoản `demo` của mock trên mobile).
-- crypt(..., gen_salt('bf')) tạo hash bcrypt ($2a$), Go đọc được bằng golang.org/x/crypto/bcrypt.
-- ID cố định + ON CONFLICT DO NOTHING: chạy lại không tạo trùng.
INSERT INTO users (id, username, password_hash, display_name, bio, created_at) VALUES
    ('a0000000-0000-4000-8000-000000000001', 'an',   crypt('123456', gen_salt('bf', 10)), 'An Nguyễn',       'Mê cà phê và đi bộ buổi tối.',       now() - interval '30 days'),
    ('a0000000-0000-4000-8000-000000000002', 'binh', crypt('123456', gen_salt('bf', 10)), 'Bình Trần',       'Cuối tuần hay đá banh, ăn uống.',    now() - interval '25 days'),
    ('a0000000-0000-4000-8000-000000000003', 'chi',  crypt('123456', gen_salt('bf', 10)), 'Chi Lê',          'Thích phim và cà phê sách.',         now() - interval '20 days'),
    ('a0000000-0000-4000-8000-000000000004', 'demo', crypt('123456', gen_salt('bf', 10)), 'Người dùng Demo', NULL,                                 now() - interval '10 days')
ON CONFLICT DO NOTHING;

-- 6 chủ buổi lấy từ dữ liệu giả cũ của mobile (services/mockData.ts, đã bỏ ở bước 3), cùng mật khẩu 123456.
INSERT INTO users (id, username, password_hash, display_name, avatar_url, created_at) VALUES
    ('a0000000-0000-4000-8000-000000000005', 'minhanh',   crypt('123456', gen_salt('bf', 10)), 'Minh Anh',   'https://picsum.photos/seed/together-host-1/200/200', now() - interval '18 days'),
    ('a0000000-0000-4000-8000-000000000006', 'giabao',    crypt('123456', gen_salt('bf', 10)), 'Gia Bảo',    NULL,                                                 now() - interval '17 days'),
    ('a0000000-0000-4000-8000-000000000007', 'thuytrang', crypt('123456', gen_salt('bf', 10)), 'Thuỳ Trang', 'https://picsum.photos/seed/together-host-3/200/200', now() - interval '16 days'),
    ('a0000000-0000-4000-8000-000000000008', 'quochuy',   crypt('123456', gen_salt('bf', 10)), 'Quốc Huy',   'https://picsum.photos/seed/together-host-4/200/200', now() - interval '15 days'),
    ('a0000000-0000-4000-8000-000000000009', 'lanchi',    crypt('123456', gen_salt('bf', 10)), 'Lan Chi',    NULL,                                                 now() - interval '14 days'),
    ('a0000000-0000-4000-8000-000000000010', 'ducthinh',  crypt('123456', gen_salt('bf', 10)), 'Đức Thịnh',  'https://picsum.photos/seed/together-host-6/200/200', now() - interval '13 days')
ON CONFLICT DO NOTHING;
