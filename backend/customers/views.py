import json
import uuid
import hashlib
import logging
import re
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST
from django.core.mail import send_mail, BadHeaderError
from django.utils import timezone
from datetime import timedelta
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken
from .models import Customer, CustomerAuth, CustomerOTP, CustomerEmailVerification, CustomerSubscription
from masters.models import SubscriptionPlanMaster
from reservations.models import Reservation

logger = logging.getLogger(__name__)

VERIFICATION_EXPIRY_MINUTES = 30


def _is_valid_phone_number(value: str) -> bool:
    """電話番号として妥当か（数字・ハイフン・先頭+のみ許可、7〜20桁）"""
    if not value:
        return False
    if not re.fullmatch(r'\+?[0-9\-]+', value):
        return False
    digits = re.sub(r'\D', '', value)
    return 7 <= len(digits) <= 20


def _create_and_send_verification(customer: Customer, login_email: str) -> None:
    """メール確認トークンを生成・保存し、確認メールを送信する"""
    # 既存の未使用トークンを無効化
    CustomerEmailVerification.objects.filter(customer=customer, is_used=False).update(is_used=True)

    token = uuid.uuid4()
    expires_at = timezone.now() + timedelta(minutes=VERIFICATION_EXPIRY_MINUTES)
    CustomerEmailVerification.objects.create(customer=customer, token=token, expires_at=expires_at)

    frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:5500')
    verify_link = f'{frontend_url}/email-verified.html?token={token}'

    send_mail(
        subject='【ABC SALON】メールアドレスのご確認',
        message=(
            f'{customer.last_name} {customer.first_name} 様\n\n'
            f'ABC SALONにご登録いただきありがとうございます。\n\n'
            f'以下のリンクをクリックして、メールアドレスの確認を完了してください。\n'
            f'（リンクの有効期限は{VERIFICATION_EXPIRY_MINUTES}分です）\n\n'
            f'{verify_link}\n\n'
            f'このメールに心当たりのない場合は無視してください。'
        ),
        from_email=None,
        recipient_list=[login_email],
        fail_silently=False,
    )


def make_password_hash(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def get_tokens_for_customer(customer: Customer) -> dict:
    refresh = RefreshToken()
    refresh['customer_id'] = customer.customer_id
    refresh['name'] = f'{customer.last_name} {customer.first_name}'
    return {
        'refresh': str(refresh),
        'token': str(refresh.access_token),
    }


def _customer_from_request(request):
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return None, JsonResponse({'error': '認証情報がありません'}, status=401)

    token_str = auth_header.split(' ', 1)[1]
    try:
        token = AccessToken(token_str)
        customer_id = token.get('customer_id')
    except (TokenError, InvalidToken):
        return None, JsonResponse({'error': 'トークンが無効または期限切れです'}, status=401)

    try:
        customer = Customer.objects.select_related('auth').get(customer_id=customer_id)
    except Customer.DoesNotExist:
        return None, JsonResponse({'error': 'アカウントが見つかりません。再度ログインしてください。'}, status=401)

    if customer.auth.account_status_code != 'active':
        return None, JsonResponse({'error': 'このアカウントは無効化されています'}, status=403)

    return customer, None


def me(request):
    """GET /api/auth/me/ - JWT検証 + 顧客DB存在確認"""
    customer, error = _customer_from_request(request)
    if error:
        return error

    latest_completed = (
        Reservation.objects
        .select_related('plan')
        .filter(customer=customer, reservation_status_code='completed')
        .order_by('-reservation_datetime_start')
        .first()
    )

    last_visit_at = customer.last_visited_at
    last_visit_plan_name = ''
    if latest_completed:
        last_visit_at = latest_completed.reservation_datetime_start
        last_visit_plan_name = latest_completed.plan.plan_name

    return JsonResponse({
        'customer_id': customer.customer_id,
        'name': f'{customer.last_name} {customer.first_name}',
        'email': customer.auth.login_email,
        'phone_number': customer.phone_number,
        'gender_code': customer.gender_code,
        'birth_date': customer.birth_date.isoformat() if customer.birth_date else None,
        'postal_code': customer.postal_code,
        'address1': customer.address1,
        'address2': customer.address2,
        'last_visit_at': last_visit_at.isoformat() if last_visit_at else None,
        'last_visit_plan_name': last_visit_plan_name,
        'visit_count': customer.visit_count,
    })


@require_GET
def visit_history(request):
    """GET /api/auth/visit-history/ - 顧客の実来店履歴（完了予約）"""
    customer, error = _customer_from_request(request)
    if error:
        return error

    reservations = (
        Reservation.objects
        .select_related('plan', 'assigned_staff', 'nominated_staff')
        .filter(customer=customer, reservation_status_code='completed')
        .order_by('-reservation_datetime_start')
    )

    items = []
    for r in reservations:
        staff_name = ''
        if r.assigned_staff:
            staff_name = f'{r.assigned_staff.last_name} {r.assigned_staff.first_name}'
        elif r.nominated_staff:
            staff_name = f'{r.nominated_staff.last_name} {r.nominated_staff.first_name}'

        items.append({
            'reservation_id': r.reservation_id,
            'visited_at': r.reservation_datetime_start.isoformat(),
            'plan_name': r.plan.plan_name,
            'duration_minute': r.plan.duration_minute,
            'staff_name': staff_name,
            'visit_type_code': r.visit_type_code,
        })

    return JsonResponse({
        'count': len(items),
        'items': items,
    })


@require_GET
def upcoming_reservation(request):
    """GET /api/auth/upcoming-reservation/ - 直近の未来予約（confirmed/pending）"""
    customer, error = _customer_from_request(request)
    if error:
        return error

    from django.utils import timezone as tz
    now = tz.now()

    resv = (
        Reservation.objects
        .select_related('plan', 'assigned_staff', 'nominated_staff')
        .filter(
            customer=customer,
            reservation_status_code__in=['confirmed', 'pending'],
            reservation_datetime_start__gt=now,
        )
        .order_by('reservation_datetime_start')
        .first()
    )

    if not resv:
        return JsonResponse({'has_upcoming': False})

    staff_name = ''
    if resv.assigned_staff:
        staff_name = f'{resv.assigned_staff.last_name} {resv.assigned_staff.first_name}'
    elif resv.nominated_staff:
        staff_name = f'{resv.nominated_staff.last_name} {resv.nominated_staff.first_name}'

    return JsonResponse({
        'has_upcoming': True,
        'reservation': {
            'reservation_id': resv.reservation_id,
            'start_at': resv.reservation_datetime_start.isoformat(),
            'end_at': resv.reservation_datetime_end.isoformat(),
            'plan_name': resv.plan.plan_name,
            'duration_minute': resv.plan.duration_minute,
            'staff_name': staff_name,
            'status_code': resv.reservation_status_code,
        }
    })


@require_GET
def upcoming_reservations(request):
    """GET /api/auth/reservations/upcoming/ - 未来予約一覧（confirmed/pending）"""
    customer, error = _customer_from_request(request)
    if error:
        return error

    now = timezone.now()
    reservations = (
        Reservation.objects
        .select_related('plan', 'assigned_staff', 'nominated_staff')
        .filter(
            customer=customer,
            reservation_status_code__in=['confirmed', 'pending'],
            reservation_datetime_start__gt=now,
        )
        .order_by('reservation_datetime_start')
    )

    items = []
    for r in reservations:
        staff_name = ''
        if r.assigned_staff:
            staff_name = f'{r.assigned_staff.last_name} {r.assigned_staff.first_name}'
        elif r.nominated_staff:
            staff_name = f'{r.nominated_staff.last_name} {r.nominated_staff.first_name}'

        items.append({
            'reservation_id': r.reservation_id,
            'start_at': r.reservation_datetime_start.isoformat(),
            'end_at': r.reservation_datetime_end.isoformat(),
            'plan_name': r.plan.plan_name,
            'duration_minute': r.plan.duration_minute,
            'staff_name': staff_name,
            'status_code': r.reservation_status_code,
        })

    return JsonResponse({
        'count': len(items),
        'items': items,
    })


@csrf_exempt
@require_POST
def cancel_own_reservation(request, reservation_id: int):
    """POST /api/auth/reservations/<id>/cancel/ - 顧客自身の未来予約をキャンセル"""
    customer, error = _customer_from_request(request)
    if error:
        return error

    try:
        reservation = Reservation.objects.select_related('plan').get(
            reservation_id=reservation_id,
            customer=customer,
        )
    except Reservation.DoesNotExist:
        return JsonResponse({'error': '予約が見つかりません'}, status=404)

    if reservation.reservation_status_code == 'cancelled':
        return JsonResponse({'error': 'この予約はすでにキャンセル済みです'}, status=400)

    if reservation.reservation_status_code == 'completed':
        return JsonResponse({'error': '来店済みの予約はキャンセルできません'}, status=400)

    if reservation.reservation_datetime_start <= timezone.now():
        return JsonResponse({'error': '開始時刻を過ぎた予約はキャンセルできません'}, status=400)

    reservation.reservation_status_code = 'cancelled'
    reservation.save(update_fields=['reservation_status_code'])

    return JsonResponse({
        'ok': True,
        'message': '予約をキャンセルしました。',
        'reservation_id': reservation.reservation_id,
    })


@require_GET
def current_subscription(request):
    """GET /api/auth/subscription/current/ - 現在のサブスク契約状態"""
    customer, error = _customer_from_request(request)
    if error:
        return error

    contract = (
        CustomerSubscription.objects
        .select_related('subscription_plan')
        .filter(customer=customer, status_code='active')
        .order_by('-activated_at')
        .first()
    )

    if not contract:
        return JsonResponse({'has_subscription': False})

    return JsonResponse({
        'has_subscription': True,
        'subscription': {
            'subscription_id': contract.subscription_id,
            'subscription_plan_id': contract.subscription_plan.subscription_plan_id,
            'subscription_plan_name': contract.subscription_plan.subscription_plan_name,
            'monthly_fee': int(contract.subscription_plan.monthly_fee),
            'monthly_time_limit_minute': contract.subscription_plan.monthly_time_limit_minute,
            'remaining_minutes': contract.remaining_minutes,
            'activated_at': contract.activated_at.isoformat(),
            'expires_at': contract.expires_at.isoformat(),
            'status_code': contract.status_code,
        },
    })


@csrf_exempt
@require_POST
def purchase_subscription(request):
    """POST /api/auth/subscription/purchase/ - サブスク購入（決済スキップ）"""
    customer, error = _customer_from_request(request)
    if error:
        return error

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    plan_id = body.get('subscription_plan_id')
    if not plan_id:
        return JsonResponse({'error': 'プランIDが指定されていません'}, status=400)

    try:
        plan = SubscriptionPlanMaster.objects.get(subscription_plan_id=plan_id)
    except SubscriptionPlanMaster.DoesNotExist:
        return JsonResponse({'error': '指定されたプランが見つかりません'}, status=404)

    now = timezone.now()

    # 既存の有効契約は無効化（単一契約前提）
    CustomerSubscription.objects.filter(customer=customer, status_code='active').update(
        status_code='inactive',
        updated_at=now,
    )

    contract = CustomerSubscription.objects.create(
        customer=customer,
        subscription_plan=plan,
        remaining_minutes=plan.monthly_time_limit_minute,
        activated_at=now,
        expires_at=now + timedelta(days=30),
        status_code='active',
    )

    return JsonResponse({
        'ok': True,
        'message': 'サブスクプランを登録しました（決済処理はスキップ）。',
        'subscription': {
            'subscription_id': contract.subscription_id,
            'subscription_plan_id': plan.subscription_plan_id,
            'subscription_plan_name': plan.subscription_plan_name,
            'monthly_fee': int(plan.monthly_fee),
            'monthly_time_limit_minute': plan.monthly_time_limit_minute,
            'remaining_minutes': contract.remaining_minutes,
            'activated_at': contract.activated_at.isoformat(),
            'expires_at': contract.expires_at.isoformat(),
            'status_code': contract.status_code,
        },
    })


@csrf_exempt
@require_POST
def signup(request):
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    last_name = body.get('last_name', '').strip()
    first_name = body.get('first_name', '').strip()
    login_email = body.get('login_email', '').strip()
    password = body.get('password', '')
    phone_number = body.get('phone_number', '').strip()

    if not all([last_name, first_name, login_email, password, phone_number]):
        return JsonResponse({'error': '全ての項目を入力してください'}, status=400)
    if not _is_valid_phone_number(phone_number):
        return JsonResponse({'error': '電話番号の形式が正しくありません'}, status=400)
    if len(password) < 8:
        return JsonResponse({'error': 'パスワードは8文字以上で入力してください'}, status=400)

    # 既存アカウントのチェック
    existing_auth = CustomerAuth.objects.filter(login_email=login_email).first()
    if existing_auth:
        if existing_auth.account_status_code == 'pending':
            # 未確認アカウント → 確認メールを再送して同じ画面へ
            try:
                _create_and_send_verification(existing_auth.customer, login_email)
            except (BadHeaderError, Exception) as exc:
                logger.error('確認メール再送失敗: %s', exc)
                return JsonResponse({'error': 'メール送信に失敗しました。しばらくしてから再度お試しください。'}, status=503)
            return JsonResponse({'status': 'verify_email', 'email': login_email, 'resent': True})
        return JsonResponse({'error': 'このメールアドレスはすでに登録されています'}, status=409)

    # 新規登録（メール確認待ち状態）
    customer = Customer.objects.create(
        last_name=last_name,
        first_name=first_name,
        email=login_email,  # 認証メールを連絡先メールとして設定
        phone_number=phone_number,
    )
    CustomerAuth.objects.create(
        customer=customer,
        login_email=login_email,
        password_hash=make_password_hash(password),
        account_status_code='pending',
    )

    try:
        _create_and_send_verification(customer, login_email)
    except (BadHeaderError, Exception) as exc:
        logger.error('確認メール送信失敗: %s', exc)
        customer.delete()  # ロールバック
        return JsonResponse({'error': 'メール送信に失敗しました。サーバーのメール設定を確認してください。'}, status=503)

    return JsonResponse({'status': 'verify_email', 'email': login_email}, status=201)


@csrf_exempt
@require_POST
def login(request):
    """メール・パスワード検証 → JWT発行"""
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    login_email = body.get('login_email', '').strip()
    password = body.get('password', '')

    if not login_email or not password:
        return JsonResponse({'error': 'メールアドレスとパスワードを入力してください'}, status=400)

    try:
        auth = CustomerAuth.objects.select_related('customer').get(login_email=login_email)
    except CustomerAuth.DoesNotExist:
        return JsonResponse({'error': 'メールアドレスまたはパスワードが正しくありません'}, status=401)

    if auth.password_hash != make_password_hash(password):
        return JsonResponse({'error': 'メールアドレスまたはパスワードが正しくありません'}, status=401)

    if auth.account_status_code == 'pending':
        return JsonResponse(
            {'error': 'メールアドレスの確認が完了していません。受信メールの確認リンクをクリックしてください。'},
            status=403,
        )
    if auth.account_status_code != 'active':
        return JsonResponse({'error': 'このアカウントは無効化されています'}, status=403)

    # 最終ログイン日時を更新
    auth.last_login_at = timezone.now()
    auth.save(update_fields=['last_login_at'])

    tokens = get_tokens_for_customer(auth.customer)
    tokens['name'] = f'{auth.customer.last_name} {auth.customer.first_name}'
    return JsonResponse(tokens)


@require_GET
def verify_email(request):
    """GET /api/auth/verify-email/?token=UUID - メールアドレス確認・本登録完了"""
    token_str = request.GET.get('token', '')
    if not token_str:
        return JsonResponse({'error': 'トークンが指定されていません'}, status=400)

    try:
        token_uuid = uuid.UUID(token_str)
    except ValueError:
        return JsonResponse({'error': '無効なトークンです'}, status=400)

    try:
        verification = (
            CustomerEmailVerification.objects
            .select_related('customer__auth')
            .get(token=token_uuid)
        )
    except CustomerEmailVerification.DoesNotExist:
        return JsonResponse({'error': '無効な確認リンクです'}, status=400)

    if verification.is_used:
        # メールクライアントの先読みスキャンで消費済みの場合、
        # アカウントがすでに active なら成功として扱う
        try:
            auth = verification.customer.auth
            if auth.account_status_code == 'active':
                customer = verification.customer
                tokens = get_tokens_for_customer(customer)
                return JsonResponse({
                    'message': '本登録が完了しました。',
                    'name': f'{customer.last_name} {customer.first_name}',
                    'token': tokens['token'],
                    'refresh': tokens['refresh'],
                })
        except Exception:
            pass
        return JsonResponse({'error': 'このリンクはすでに使用されています'}, status=400)

    if timezone.now() > verification.expires_at:
        return JsonResponse(
            {'error': f'確認リンクの有効期限が切れています（有効期限：{VERIFICATION_EXPIRY_MINUTES}分）。お手数ですが再度ご登録ください。'},
            status=400,
        )

    # アカウントを有効化
    auth = verification.customer.auth
    auth.account_status_code = 'active'
    auth.activated_at = timezone.now()
    auth.save(update_fields=['account_status_code', 'activated_at'])

    verification.is_used = True
    verification.save(update_fields=['is_used'])

    customer = verification.customer
    tokens = get_tokens_for_customer(customer)
    return JsonResponse({
        'message': '本登録が完了しました。',
        'name': f'{customer.last_name} {customer.first_name}',
        'token': tokens['token'],
        'refresh': tokens['refresh'],
    })


@csrf_exempt
@require_POST
def update_profile(request):
    """POST /api/auth/profile/ - 会員情報の初期設定（メール確認直後）"""
    customer, error = _customer_from_request(request)
    if error:
        return error

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    phone_number = body.get('phone_number', '').strip()
    gender_code = body.get('gender_code', '').strip()
    birth_date = body.get('birth_date', '').strip()
    postal_code = body.get('postal_code', '').strip()
    address1 = body.get('address1', '').strip()

    update_fields = []
    if phone_number:
        if not _is_valid_phone_number(phone_number):
            return JsonResponse({'error': '電話番号の形式が正しくありません'}, status=400)
        customer.phone_number = phone_number
        update_fields.append('phone_number')
    if gender_code:
        customer.gender_code = gender_code
        update_fields.append('gender_code')
    if birth_date:
        from datetime import date
        try:
            customer.birth_date = date.fromisoformat(birth_date)
            update_fields.append('birth_date')
        except ValueError:
            return JsonResponse({'error': '生年月日の形式が正しくありません'}, status=400)
    if postal_code:
        customer.postal_code = postal_code
        update_fields.append('postal_code')
    if address1:
        customer.address1 = address1
        update_fields.append('address1')

    if update_fields:
        customer.save(update_fields=update_fields)

    return JsonResponse({'message': 'プロフィールを設定しました'})


@csrf_exempt
@require_POST
def resend_verification(request):
    """POST /api/auth/resend-verification/ - 確認メールを再送信"""
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    login_email = body.get('login_email', '').strip()
    if not login_email:
        return JsonResponse({'error': 'メールアドレスを入力してください'}, status=400)

    try:
        auth = CustomerAuth.objects.select_related('customer').get(login_email=login_email)
    except CustomerAuth.DoesNotExist:
        # セキュリティ上、存在しない場合でも同じレスポンスを返す
        return JsonResponse({'message': '確認メールを再送しました（登録済みの場合）'})

    if auth.account_status_code != 'pending':
        return JsonResponse({'error': 'このアカウントはすでに有効化されています'}, status=400)

    try:
        _create_and_send_verification(auth.customer, login_email)
    except (BadHeaderError, Exception) as exc:
        logger.error('確認メール再送失敗: %s', exc)
        return JsonResponse({'error': 'メール送信に失敗しました。しばらくしてから再度お試しください。'}, status=503)

    return JsonResponse({'message': '確認メールを再送しました'})
