import json

from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken

from .models import PlanMaster, StaffMaster, StoreStaffAccount, SubscriptionPlanMaster


# ---------- ユーティリティ ----------

def _ensure_demo_staff():
    """デモ用スタッフアカウントが無ければ作成して返す"""
    account = StoreStaffAccount.objects.filter(store_code='store001').first()
    if account:
        return account
    return StoreStaffAccount.objects.create(
        store_code='store001',
        display_name='ABCサロン（デモ）',
        password_hash=StoreStaffAccount.make_password_hash('staff1234'),
    )


def _staff_from_request(request):
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return None, JsonResponse({'error': '認証情報がありません'}, status=401)
    token_str = auth_header.split(' ', 1)[1]
    try:
        token = AccessToken(token_str)
        account_id = token.get('staff_account_id')
    except (TokenError, InvalidToken):
        return None, JsonResponse({'error': 'トークンが無効または期限切れです'}, status=401)
    try:
        account = StoreStaffAccount.objects.get(store_staff_account_id=account_id, active_flag=True)
    except StoreStaffAccount.DoesNotExist:
        return None, JsonResponse({'error': 'アカウントが見つかりません'}, status=401)
    return account, None


# ---------- スタッフログイン ----------

@csrf_exempt
@require_POST
def staff_login(request):
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    store_code = body.get('store_code', '').strip()
    password = body.get('password', '')

    if not store_code or not password:
        return JsonResponse({'error': '店舗コードとパスワードを入力してください'}, status=400)

    # デモアカウントを自動生成
    if store_code == 'store001':
        _ensure_demo_staff()

    account = StoreStaffAccount.objects.filter(store_code=store_code).first()
    if account is None or not account.active_flag:
        return JsonResponse({'error': '店舗コードまたはパスワードが正しくありません'}, status=401)

    if account.password_hash != StoreStaffAccount.make_password_hash(password):
        return JsonResponse({'error': '店舗コードまたはパスワードが正しくありません'}, status=401)

    account.last_login_at = timezone.now()
    account.save(update_fields=['last_login_at'])

    refresh = RefreshToken()
    refresh['staff_account_id'] = account.store_staff_account_id
    refresh['store_code'] = account.store_code
    refresh['display_name'] = account.display_name
    refresh['role'] = 'staff'

    return JsonResponse({
        'refresh': str(refresh),
        'token': str(refresh.access_token),
        'store_code': account.store_code,
        'display_name': account.display_name,
    })


@require_GET
def staff_me(request):
    account, error = _staff_from_request(request)
    if error:
        return error
    return JsonResponse({
        'store_code': account.store_code,
        'display_name': account.display_name,
    })


# ---------- プランマスタ ----------

def plan_list_by_type(request):
    """treatment_type_codeごとにグループ化したアクティブなプラン一覧を返す"""
    plans = (
        PlanMaster.objects
        .filter(is_active=True)
        .order_by('treatment_type_code', 'duration_minute')
    )

    treatment_labels = dict(PlanMaster.TREATMENT_TYPE_CHOICES)

    grouped = {}
    for plan in plans:
        code = plan.treatment_type_code
        if code not in grouped:
            grouped[code] = {
                'treatment_type_code': code,
                'treatment_type_label': treatment_labels.get(code, code),
                'plans': [],
            }
        grouped[code]['plans'].append({
            'plan_id': plan.plan_id,
            'plan_name': plan.plan_name,
            'duration_minute': plan.duration_minute,
            'normal_price': int(plan.normal_price),
            'first_visit_price': int(plan.first_visit_price),
            'subscriber_price': int(plan.subscriber_price),
            'is_recommended': plan.is_recommended,
        })

    return JsonResponse({'groups': list(grouped.values())})


@require_GET
def staff_list(request):
    staffs = (
        StaffMaster.objects
        .filter(active_flag=True)
        .order_by('staff_id')
    )

    employment_labels = dict(StaffMaster.EMPLOYMENT_TYPE_CHOICES)

    return JsonResponse({
        'staffs': [
            {
                'staff_id': staff.staff_id,
                'name': f'{staff.last_name} {staff.first_name}',
                'employment_type_code': staff.employment_type_code,
                'employment_type_label': employment_labels.get(staff.employment_type_code, staff.employment_type_code),
                'nomination_fee': int(staff.nomination_fee),
            }
            for staff in staffs
        ]
    })


@require_GET
def subscription_plan_list(request):
    plans = (
        SubscriptionPlanMaster.objects
        .all()
        .order_by('monthly_fee', 'monthly_time_limit_minute')
    )

    return JsonResponse({
        'plans': [
            {
                'subscription_plan_id': plan.subscription_plan_id,
                'subscription_plan_name': plan.subscription_plan_name,
                'monthly_fee': int(plan.monthly_fee),
                'monthly_time_limit_minute': plan.monthly_time_limit_minute,
            }
            for plan in plans
        ]
    })
