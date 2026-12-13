#!/bin/bash
# تست سریع: ثبت‌نام → پروفایل با توکن → ورود
# استفاده: ./test-auth-flow.sh   (سرور باید روی پورت 5003 باشد)

set -e
BASE="${REACT_APP_API_URL:-http://localhost:5003}"
EMAIL="flowtest@test.com"
USER="flowuser"
PASS="Test123!"

echo "=== 1) ثبت‌نام ==="
REG=$(curl -s -X POST "$BASE/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$USER\",\"email\":\"$EMAIL\",\"password\":\"$PASS\",\"role\":\"user\"}")
echo "$REG" | head -c 300
echo ""
if ! echo "$REG" | grep -q '"success":true'; then
  echo "ثبت‌نام ناموفق (شاید کاربر قبلاً ساخته شده - ایمیل را عوض کن یا از مرحله 2 استفاده کن)"
  exit 1
fi
TOKEN=$(echo "$REG" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
echo "توکن دریافت شد (طول: ${#TOKEN})"
echo ""

echo "=== 2) پروفایل با توکن ==="
PROF=$(curl -s -X GET "$BASE/api/auth/profile" -H "Authorization: Bearer $TOKEN")
echo "$PROF"
echo "$PROF" | grep -q '"success":true' && echo "$PROF" | grep -q '"_id"' && echo "پروفایل: OK" || echo "پروفایل: خطا"
echo ""

echo "=== 3) ورود ==="
LOGIN=$(curl -s -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")
echo "$LOGIN" | head -c 350
echo ""
echo "$LOGIN" | grep -q '"token"' && echo "ورود: OK" || echo "ورود: خطا"

echo ""
echo "✅ اگر همه مرحله‌ها OK بودند، در مرورگر هم ثبت‌نام/ورود کن و SlamHeader باید «سلام، نام‌کاربر» و اطلاعات تیم را نشان دهد."
