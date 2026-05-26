BEGIN TRANSACTION;

-- ==========================================
-- Simulation Seed (3 staff / 1 manager / 3 customers)
-- Target DB: sqlite (db.sqlite3)
-- ==========================================

-- ---- cleanup (idempotent) ----
DELETE FROM treatment_record WHERE treatment_record_id IN (9101, 9102, 9103);
DELETE FROM payment WHERE payment_id IN (9201, 9202, 9203);
DELETE FROM reservation_option_line WHERE reservation_option_line_id IN (9301, 9302, 9303);
DELETE FROM reservation WHERE reservation_id IN (9001, 9002, 9003, 9004, 9005, 9006, 9007, 9008, 9009);
DELETE FROM customer_subscription WHERE customer_id IN (7001, 7002, 7003);
DELETE FROM shift_schedule WHERE schedule_id IN (9401, 9402, 9403);
DELETE FROM shift_request WHERE request_id IN (9501, 9502, 9503);
DELETE FROM customer_auth WHERE auth_id IN (9601, 9602, 9603);
DELETE FROM customer_auth WHERE login_email IN ('hanako@example.com', 'misaki@example.com', 'ichiro@example.com');
DELETE FROM customer WHERE customer_id IN (7001, 7002, 7003);
DELETE FROM manager_account WHERE manager_account_id = 8001;
DELETE FROM manager_account WHERE store_id = 'STORE-001' AND login_id = 'manager001';
DELETE FROM store_staff_account WHERE store_staff_account_id = 8101;
DELETE FROM store_staff_account WHERE store_code = 'store001';
DELETE FROM subscription_plan_master WHERE subscription_plan_id IN (6101, 6102, 6103);
DELETE FROM plan_master WHERE plan_id IN (6001, 6002, 6003, 6004, 6005, 6006, 6007, 6008);
DELETE FROM staff_master WHERE staff_id IN (5001, 5002, 5003);

-- ---- staff (3) ----
INSERT INTO staff_master (
  staff_id, last_name, first_name, employment_type_code, nomination_fee, active_flag
) VALUES
  (5001, '青山', '美咲', 'full_time', 1000.00, 1),
  (5002, '中村', '結衣', 'part_time', 500.00, 1),
  (5003, '高橋', '遼', 'full_time', 1200.00, 1);

-- ---- manager account (高橋 遼をマネージャー想定) ----
INSERT INTO manager_account (
  manager_account_id, store_id, login_id, display_name, password_hash, active_flag,
  last_login_at, created_at, updated_at
) VALUES (
  8001, 'STORE-001', 'manager001', '高橋 遼（マネージャー）',
  '7b7686ab7dddaa1566a4922a9f8f964eb2d0b2fd193648e4fd7c0a81a708164b',
  1, NULL, '2026-04-23 00:00:00', '2026-04-23 00:00:00'
);

-- ---- staff portal login account ----
INSERT INTO store_staff_account (
  store_staff_account_id, store_code, display_name, password_hash, active_flag,
  last_login_at, created_at, updated_at
) VALUES (
  8101, 'store001', 'ABCサロン（シミュレーション）',
  '02defbfb8190f9d0719ef7a23da2049bd2e61442bc14021a6d8a4ae35ca334b7',
  1, NULL, '2026-04-23 00:00:00', '2026-04-23 00:00:00'
);

-- ---- customers (3) ----
INSERT INTO customer (
  customer_id, last_name, first_name, gender_code, birth_date, occupation_text,
  postal_code, address1, address2, phone_number, email, customer_status_code,
  first_reserved_at, first_visited_at, last_visited_at,
  visit_count, no_show_count, cancel_count_same_day,
  created_at, updated_at
) VALUES
  (
    7001, '山田', '花子', 'female', '1992-03-10', '会社員',
    '1500001', '東京都渋谷区神宮前1-1-1', '', '09011112222', 'hanako@example.com', 'active',
    '2026-04-20 00:00:00', '2026-04-20 01:00:00', '2026-04-22 01:30:00',
    2, 0, 0, '2026-04-19 23:50:00', '2026-04-22 01:35:00'
  ),
  (
    7002, '佐藤', '美咲', 'female', '1988-07-22', '自営業',
    '1600022', '東京都新宿区西新宿2-2-2', '', '09033334444', 'misaki@example.com', 'active',
    '2026-04-21 03:00:00', '2026-04-21 04:00:00', '2026-04-22 04:15:00',
    2, 0, 0, '2026-04-21 02:50:00', '2026-04-22 04:20:00'
  ),
  (
    7003, '鈴木', '一郎', 'male', '1995-11-05', '公務員',
    '1700005', '東京都豊島区南池袋3-3-3', '', '09055556666', 'ichiro@example.com', 'active',
    '2026-04-22 07:00:00', '2026-04-22 08:00:00', '2026-04-22 08:00:00',
    1, 0, 0, '2026-04-22 06:50:00', '2026-04-22 08:05:00'
  );

-- ---- customer auth (login simulation) ----
INSERT INTO customer_auth (
  auth_id, customer_id, login_email, password_hash, account_status_code, activated_at, last_login_at
) VALUES
  (9601, 7001, 'hanako@example.com', '6c383a46384876c569fa4738c69ec3049e98cda5bb9fb9fb04f22a64df97b270', 'active', '2026-04-20 00:00:00', NULL),
  (9602, 7002, 'misaki@example.com', '6c383a46384876c569fa4738c69ec3049e98cda5bb9fb9fb04f22a64df97b270', 'active', '2026-04-21 03:00:00', NULL),
  (9603, 7003, 'ichiro@example.com', '6c383a46384876c569fa4738c69ec3049e98cda5bb9fb9fb04f22a64df97b270', 'active', '2026-04-22 07:00:00', NULL);

-- ---- subscription plans ----
-- plan_master の価格帯（head < body < aroma）に合わせた月額設計
INSERT INTO subscription_plan_master (
  subscription_plan_id, subscription_plan_name, treatment_type_code, description, monthly_fee, monthly_time_limit_minute, is_active, created_at, updated_at
) VALUES
  (6101, 'ライト（ヘッド中心）', 'head', 'ヘッド施術を月6回までご利用いただけるプランです', 9000.00, 90, 1, datetime('now'), datetime('now')),
  (6102, 'スタンダード（着衣中心）', 'body', '着衣ボディ施術を月6回までご利用いただけるプランです', 17800.00, 180, 1, datetime('now'), datetime('now')),
  (6103, 'プレミアム（アロマ中心）', 'aroma', 'アロマ施術を月6回までご利用いただけるプランです', 27800.00, 300, 1, datetime('now'), datetime('now'));

-- ---- plans ----
INSERT INTO plan_master (
  plan_id, treatment_type_code, duration_minute, plan_name,
  normal_price, first_visit_price, subscriber_price, is_active, is_recommended
) VALUES
  -- ヘッド（最安）: 初回 < 会員 < 通常
  (6007, 'head', 30, 'ヘッドshort',   4000.00, 3000.00, 3500.00, 1, 1),
  (6008, 'head', 45, 'ヘッドpremire', 5000.00, 3800.00, 4300.00, 1, 0),
  -- 着衣（中価格帯）: 初回 < 会員 < 通常
  (6001, 'body', 45, '着衣short',  6000.00, 4500.00, 5000.00, 1, 0),
  (6002, 'body', 60, '着衣simple', 7500.00, 5500.00, 6500.00, 1, 1),
  (6003, 'body', 75, '着衣long',   8500.00, 6500.00, 7500.00, 1, 1),
  -- アロマ（最高価格帯）: 初回 < 会員 < 通常
  (6004, 'aroma', 60, 'アロマsimple',  8500.00, 6000.00, 7000.00, 1, 0),
  (6005, 'aroma', 75, 'アロマlong',    9000.00, 6500.00, 7500.00, 1, 1),
  (6006, 'aroma', 90, 'アロマpremire',10500.00, 7500.00, 8500.00, 1, 1);
-- ---- reservations ----
INSERT INTO reservation (
  reservation_id, customer_id, reservation_datetime_start, reservation_datetime_end,
  plan_id, nominated_staff_id, assigned_staff_id, reservation_status_code, visit_type_code
) VALUES
  (9001, 7001, '2026-04-24 01:00:00', '2026-04-24 02:00:00', 6001, 5001, 5001, 'completed', 'normal'),
  (9002, 7002, '2026-04-24 02:30:00', '2026-04-24 03:15:00', 6002, 5002, 5002, 'completed', 'normal'),
  (9003, 7003, '2026-04-24 04:00:00', '2026-04-24 05:00:00', 6003, 5003, 5001, 'completed', 'first'),
  -- 未完了の予約（今後）
  (9004, 7001, '2026-04-25 01:00:00', '2026-04-25 02:00:00', 6001, 5001, 5001, 'confirmed', 'normal'),
  (9005, 7002, '2026-04-25 04:30:00', '2026-04-25 05:15:00', 6002, 5002, 5002, 'confirmed', 'normal'),
  (9006, 7001, '2026-04-26 02:00:00', '2026-04-26 03:00:00', 6001, NULL,  5001, 'pending',   'normal'),
  (9007, 7003, '2026-04-28 05:00:00', '2026-04-28 06:00:00', 6001, 5003, 5003, 'confirmed', 'normal'),
  (9008, 7002, '2026-04-30 01:00:00', '2026-04-30 01:45:00', 6002, 5002, 5002, 'cancelled', 'normal'),
  (9009, 7001, '2026-05-01 01:00:00', '2026-05-01 02:00:00', 6001, 5001, 5001, 'confirmed', 'normal');

-- ---- shift requests ----
INSERT INTO shift_request (
  request_id, staff_id, requested_date, start_time, end_time, request_status_code, note, created_at, updated_at
) VALUES
  (9501, 5001, '2026-04-25', '10:00:00', '19:00:00', 'submitted', '通常勤務希望', '2026-04-23 01:00:00', '2026-04-23 01:00:00'),
  (9502, 5002, '2026-04-25', '11:00:00', '18:00:00', 'approved', '午後メインで希望', '2026-04-23 01:05:00', '2026-04-23 01:05:00'),
  (9503, 5003, '2026-04-25', '09:00:00', '17:00:00', 'approved', 'マネージャー勤務', '2026-04-23 01:10:00', '2026-04-23 01:10:00');

-- ---- shift schedules (manager確定) ----
INSERT INTO shift_schedule (
  schedule_id, staff_id, request_id, confirmed_by_id, shift_date,
  start_time, end_time, break_start_time, break_end_time,
  schedule_status_code, note, confirmed_at, created_at, updated_at
) VALUES
  (9401, 5001, 9501, 8001, '2026-04-25', '10:00:00', '19:00:00', '13:00:00', '14:00:00', 'confirmed', '希望通り確定', '2026-04-23 03:00:00', '2026-04-23 03:00:00', '2026-04-23 03:00:00'),
  (9402, 5002, 9502, 8001, '2026-04-25', '11:00:00', '18:00:00', '14:00:00', '14:30:00', 'confirmed', '希望通り確定', '2026-04-23 03:05:00', '2026-04-23 03:05:00', '2026-04-23 03:05:00'),
  (9403, 5003, 9503, 8001, '2026-04-25', '09:00:00', '17:00:00', '12:00:00', '13:00:00', 'confirmed', 'マネージャーシフト', '2026-04-23 03:10:00', '2026-04-23 03:10:00', '2026-04-23 03:10:00');

-- ---- treatment records ----
INSERT INTO treatment_record (
  treatment_record_id, reservation_id, performed_start_at, performed_end_at,
  actual_staff_id, payment_status_code, treatment_status_code
) VALUES
  (9103, 9001, '2026-04-24 01:05:00', '2026-04-24 01:58:00', 5001, 'paid', 'done'),
  (9101, 9002, '2026-04-24 02:35:00', '2026-04-24 03:15:00', 5002, 'paid', 'done'),
  (9102, 9003, '2026-04-24 04:05:00', '2026-04-24 04:58:00', 5001, 'paid', 'done');

-- ---- payments ----
INSERT INTO payment (
  payment_id, reservation_id, billed_amount, paid_amount, payment_method_code, payment_status_code
) VALUES
  (9203, 9001, 9000.00, 9000.00, 'cash', 'paid'),
  (9201, 9002, 6500.00, 6500.00, 'card', 'paid'),
  (9202, 9003, 7000.00, 7000.00, 'cash', 'paid');

COMMIT;
