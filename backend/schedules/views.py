import json
import hashlib
from datetime import date, datetime, timedelta

from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from rest_framework_simplejwt.tokens import RefreshToken, AccessToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken

from masters.models import StaffMaster
from .models import ManagerAccount, ShiftRequest, ShiftSchedule


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _month_range(month_str: str | None):
    if month_str:
        try:
            year, month = map(int, month_str.split('-'))
            start = date(year, month, 1)
        except ValueError:
            start = date.today().replace(day=1)
    else:
        start = date.today().replace(day=1)

    if start.month == 12:
        end = date(start.year + 1, 1, 1) - timedelta(days=1)
    else:
        end = date(start.year, start.month + 1, 1) - timedelta(days=1)
    return start, end


def _manager_from_request(request):
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return None, JsonResponse({'error': '認証情報がありません'}, status=401)

    token_str = auth_header.split(' ', 1)[1]
    try:
        token = AccessToken(token_str)
        manager_id = token.get('manager_id')
    except (TokenError, InvalidToken):
        return None, JsonResponse({'error': 'トークンが無効または期限切れです'}, status=401)

    try:
        manager = ManagerAccount.objects.get(manager_account_id=manager_id)
    except ManagerAccount.DoesNotExist:
        return None, JsonResponse({'error': 'アカウントが見つかりません'}, status=401)

    if not manager.active_flag:
        return None, JsonResponse({'error': 'このアカウントは無効化されています'}, status=403)

    return manager, None


def _serialize_staff(staff: StaffMaster):
    return {
        'staff_id': staff.staff_id,
        'name': f'{staff.last_name} {staff.first_name}',
        'employment_type_code': staff.employment_type_code,
        'active_flag': staff.active_flag,
    }


def _serialize_request(req: ShiftRequest):
    return {
        'request_id': req.request_id,
        'staff_id': req.staff_id,
        'staff_name': f'{req.staff.last_name} {req.staff.first_name}',
        'requested_date': req.requested_date.isoformat(),
        'start_time': req.start_time.strftime('%H:%M'),
        'end_time': req.end_time.strftime('%H:%M'),
        'request_status_code': req.request_status_code,
        'request_status_label': req.get_request_status_code_display(),
        'note': req.note,
    }


def _serialize_schedule(schedule: ShiftSchedule):
    return {
        'schedule_id': schedule.schedule_id,
        'staff_id': schedule.staff_id,
        'staff_name': f'{schedule.staff.last_name} {schedule.staff.first_name}',
        'requested_id': schedule.request_id,
        'shift_date': schedule.shift_date.isoformat(),
        'start_time': schedule.start_time.strftime('%H:%M'),
        'end_time': schedule.end_time.strftime('%H:%M'),
        'break_start_time': schedule.break_start_time.strftime('%H:%M') if schedule.break_start_time else '',
        'break_end_time': schedule.break_end_time.strftime('%H:%M') if schedule.break_end_time else '',
        'schedule_status_code': schedule.schedule_status_code,
        'schedule_status_label': schedule.get_schedule_status_code_display(),
        'note': schedule.note,
        'confirmed_at': schedule.confirmed_at.isoformat() if schedule.confirmed_at else '',
    }


def _ensure_demo_manager():
    manager = ManagerAccount.objects.filter(store_id='STORE-001', login_id='manager001').first()
    if manager:
        return manager
    return ManagerAccount.objects.create(
        store_id='STORE-001',
        login_id='manager001',
        display_name='店舗マネージャー',
        password_hash=_hash_password('manager1234'),
    )


def _ensure_demo_shift_data():
    if ShiftRequest.objects.exists() or ShiftSchedule.objects.exists():
        return

    staffs = list(StaffMaster.objects.filter(active_flag=True).order_by('staff_id')[:3])
    if not staffs:
        return

    today = date.today()
    requests = [
        (staffs[0], today + timedelta(days=1), '09:00', '18:00', '希望休なし。早番希望'),
        (staffs[1], today + timedelta(days=1), '12:00', '20:00', '午後から希望'),
        (staffs[2], today + timedelta(days=2), '10:00', '17:00', '家庭都合で17時まで'),
        (staffs[0], today + timedelta(days=4), '10:00', '19:00', '通常勤務可能'),
        (staffs[1], today + timedelta(days=5), '11:00', '18:00', '遅番も可'),
    ]

    created_requests = []
    for staff, requested_date, start, end, note in requests:
        created_requests.append(ShiftRequest.objects.create(
            staff=staff,
            requested_date=requested_date,
            start_time=start,
            end_time=end,
            note=note,
        ))

    manager = _ensure_demo_manager()
    for req in created_requests[:2]:
        ShiftSchedule.objects.update_or_create(
            staff=req.staff,
            shift_date=req.requested_date,
            defaults={
                'request': req,
                'confirmed_by': manager,
                'start_time': req.start_time,
                'end_time': req.end_time,
                'break_start_time': None,
                'break_end_time': None,
                'schedule_status_code': 'confirmed',
                'note': req.note,
                'confirmed_at': timezone.now(),
            },
        )


@csrf_exempt
@require_POST
def login(request):
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    store_id = body.get('store_id', '').strip()
    user_id = body.get('user_id', '').strip() or body.get('login_id', '').strip()
    password = body.get('password', '')

    if not store_id or not user_id or not password:
        return JsonResponse({'error': '店舗ID・ユーザーID・パスワードを入力してください'}, status=400)

    manager = ManagerAccount.objects.filter(store_id=store_id, login_id=user_id).first()
    if manager is None and store_id == 'STORE-001' and user_id == 'manager001' and password == 'manager1234':
        manager = _ensure_demo_manager()

    if manager is None:
        return JsonResponse({'error': '店舗ID、ユーザーID、またはパスワードが正しくありません'}, status=401)

    if not manager.active_flag:
        return JsonResponse({'error': 'このアカウントは無効化されています'}, status=403)

    if manager.password_hash != _hash_password(password):
        return JsonResponse({'error': '店舗ID、ユーザーID、またはパスワードが正しくありません'}, status=401)

    manager.last_login_at = timezone.now()
    manager.save(update_fields=['last_login_at'])

    refresh = RefreshToken()
    refresh['manager_id'] = manager.manager_account_id
    refresh['store_id'] = manager.store_id
    refresh['login_id'] = manager.login_id
    refresh['user_id'] = manager.login_id
    refresh['display_name'] = manager.display_name
    refresh['role'] = 'manager'

    return JsonResponse({
        'refresh': str(refresh),
        'token': str(refresh.access_token),
        'store_id': manager.store_id,
        'login_id': manager.login_id,
        'user_id': manager.login_id,
        'display_name': manager.display_name,
    })


@require_GET
def me(request):
    manager, error = _manager_from_request(request)
    if error:
        return error
    return JsonResponse({
        'manager_id': manager.manager_account_id,
        'store_id': manager.store_id,
        'login_id': manager.login_id,
        'user_id': manager.login_id,
        'display_name': manager.display_name,
    })


@require_GET
def dashboard(request):
    manager, error = _manager_from_request(request)
    if error:
        return error

    _ensure_demo_shift_data()

    month_str = request.GET.get('month')
    start, end = _month_range(month_str)

    staffs = list(StaffMaster.objects.filter(active_flag=True).order_by('staff_id'))
    requests_qs = (
        ShiftRequest.objects
        .select_related('staff')
        .filter(requested_date__range=(start, end))
        .order_by('requested_date', 'start_time', 'staff_id')
    )
    schedules_qs = (
        ShiftSchedule.objects
        .select_related('staff', 'request', 'confirmed_by')
        .filter(shift_date__range=(start, end))
        .order_by('shift_date', 'start_time', 'staff_id')
    )

    return JsonResponse({
        'manager': {
            'manager_id': manager.manager_account_id,
            'store_id': manager.store_id,
            'login_id': manager.login_id,
            'user_id': manager.login_id,
            'display_name': manager.display_name,
        },
        'month': start.strftime('%Y-%m'),
        'staffs': [_serialize_staff(staff) for staff in staffs],
        'requests': [_serialize_request(req) for req in requests_qs],
        'schedules': [_serialize_schedule(schedule) for schedule in schedules_qs],
    })


@csrf_exempt
@require_POST
def upsert_schedule(request):
    manager, error = _manager_from_request(request)
    if error:
        return error

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    staff_id = body.get('staff_id')
    shift_date = body.get('shift_date', '').strip()
    start_time = body.get('start_time', '').strip()
    end_time = body.get('end_time', '').strip()
    break_start_time = body.get('break_start_time', '').strip()
    break_end_time = body.get('break_end_time', '').strip()
    schedule_status_code = body.get('schedule_status_code', 'confirmed')
    note = body.get('note', '').strip()
    request_id = body.get('request_id')

    if not staff_id or not shift_date or not start_time or not end_time:
        return JsonResponse({'error': 'スタッフ・日付・開始時刻・終了時刻は必須です'}, status=400)

    try:
        staff = StaffMaster.objects.get(staff_id=staff_id, active_flag=True)
    except StaffMaster.DoesNotExist:
        return JsonResponse({'error': 'スタッフが見つかりません'}, status=404)

    request_obj = None
    if request_id:
        request_obj = ShiftRequest.objects.filter(request_id=request_id).select_related('staff').first()

    defaults = {
        'request': request_obj,
        'confirmed_by': manager,
        'start_time': start_time,
        'end_time': end_time,
        'break_start_time': break_start_time or None,
        'break_end_time': break_end_time or None,
        'schedule_status_code': schedule_status_code,
        'note': note,
        'confirmed_at': timezone.now(),
    }

    schedule, created = ShiftSchedule.objects.update_or_create(
        staff=staff,
        shift_date=shift_date,
        defaults=defaults,
    )

    return JsonResponse({
        'created': created,
        'schedule': _serialize_schedule(schedule),
    })
