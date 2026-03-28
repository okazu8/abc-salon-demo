import json
import uuid
import hashlib
import logging
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST
from django.core.mail import send_mail, BadHeaderError
from django.utils import timezone
from datetime import timedelta
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken
from .models import Customer, CustomerAuth, CustomerOTP, CustomerEmailVerification

logger = logging.getLogger(__name__)

VERIFICATION_EXPIRY_MINUTES = 30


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


def me(request):
    """GET /api/auth/me/ - JWT検証 + 顧客DB存在確認"""
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return JsonResponse({'error': '認証情報がありません'}, status=401)

    token_str = auth_header.split(' ', 1)[1]
    try:
        from rest_framework_simplejwt.tokens import AccessToken
        token = AccessToken(token_str)
        customer_id = token.get('customer_id')
    except (TokenError, InvalidToken):
        return JsonResponse({'error': 'トークンが無効または期限切れです'}, status=401)

    try:
        customer = Customer.objects.select_related('auth').get(customer_id=customer_id)
    except Customer.DoesNotExist:
        return JsonResponse({'error': 'アカウントが見つかりません。再度ログインしてください。'}, status=401)

    if customer.auth.account_status_code != 'active':
        return JsonResponse({'error': 'このアカウントは無効化されています'}, status=403)

    return JsonResponse({
        'customer_id': customer.customer_id,
        'name': f'{customer.last_name} {customer.first_name}',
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

    if not all([last_name, first_name, login_email, password]):
        return JsonResponse({'error': '全ての項目を入力してください'}, status=400)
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
    customer = Customer.objects.create(last_name=last_name, first_name=first_name)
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
                return JsonResponse({
                    'message': '本登録が完了しました。ログインしてください。',
                    'name': f'{verification.customer.last_name} {verification.customer.first_name}',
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

    return JsonResponse({
        'message': '本登録が完了しました。ログインしてください。',
        'name': f'{verification.customer.last_name} {verification.customer.first_name}',
    })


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
