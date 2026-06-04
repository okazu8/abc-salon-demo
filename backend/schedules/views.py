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
from .models import ManagerAccount, ShiftRequest, ShiftSchedule, StoreBusinessHours, MonthlyBusinessCalendar, StoreSettings, StaffWorkingHours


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


# ── 店舗設定ヘルパー ────────────────────────────────────────

def _get_setting(key: str, default: str = '') -> str:
    try:
        return StoreSettings.objects.get(key=key).value
    except StoreSettings.DoesNotExist:
        return default


def _set_setting(key: str, value: str) -> None:
    StoreSettings.objects.update_or_create(key=key, defaults={'value': value})


# ── 曜日別営業時間マスタ ────────────────────────────────────

_DEFAULT_HOURS = [
    (0, True,  '10:00', '22:00'),
    (1, True,  '10:00', '22:00'),
    (2, True,  '10:00', '22:00'),
    (3, True,  '10:00', '22:00'),
    (4, True,  '10:00', '22:00'),
    (5, True,  '10:00', '22:00'),
    (6, False, None,    None),
]


def _ensure_default_business_hours():
    if not StoreBusinessHours.objects.exists():
        for day, is_open, open_t, close_t in _DEFAULT_HOURS:
            StoreBusinessHours.objects.get_or_create(
                day_of_week=day,
                defaults={'is_open': is_open, 'open_time': open_t, 'close_time': close_t},
            )


def _serialize_business_hours(h: StoreBusinessHours):
    return {
        'day_of_week': h.day_of_week,
        'day_label': h.get_day_of_week_display(),
        'is_open': h.is_open,
        'open_time': h.open_time.strftime('%H:%M') if h.open_time else None,
        'close_time': h.close_time.strftime('%H:%M') if h.close_time else None,
    }


def _serialize_calendar_day(c: MonthlyBusinessCalendar):
    return {
        'date': c.calendar_date.isoformat(),
        'day_of_week': c.calendar_date.weekday(),
        'is_open': c.is_open,
        'open_time': c.open_time.strftime('%H:%M') if c.open_time else None,
        'close_time': c.close_time.strftime('%H:%M') if c.close_time else None,
        'is_holiday': c.is_holiday,
        'holiday_name': c.holiday_name,
        'confirmed': c.confirmed,
        'saved': True,
    }


@require_GET
def get_business_hours(request):
    manager, error = _manager_from_request(request)
    if error:
        return error
    _ensure_default_business_hours()
    hours = StoreBusinessHours.objects.all()
    holidays_closed = _get_setting('holidays_closed', 'true') == 'true'
    return JsonResponse({
        'business_hours': [_serialize_business_hours(h) for h in hours],
        'holidays_closed': holidays_closed,
    })


@csrf_exempt
def update_business_hours(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    manager, error = _manager_from_request(request)
    if error:
        return error
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    for item in body.get('business_hours', []):
        day = item.get('day_of_week')
        if day is None:
            continue
        StoreBusinessHours.objects.update_or_create(
            day_of_week=day,
            defaults={
                'is_open': item.get('is_open', True),
                'open_time': item.get('open_time') or None,
                'close_time': item.get('close_time') or None,
            },
        )

    if 'holidays_closed' in body:
        _set_setting('holidays_closed', 'true' if body['holidays_closed'] else 'false')

    hours = StoreBusinessHours.objects.all()
    holidays_closed = _get_setting('holidays_closed', 'true') == 'true'
    return JsonResponse({
        'business_hours': [_serialize_business_hours(h) for h in hours],
        'holidays_closed': holidays_closed,
    })


# ── 月別営業カレンダー ────────────────────────────────────

@require_GET
def get_business_calendar(request):
    manager, error = _manager_from_request(request)
    if error:
        return error

    month_str = request.GET.get('month')
    start, end = _month_range(month_str)
    _ensure_default_business_hours()

    existing = {
        c.calendar_date: c
        for c in MonthlyBusinessCalendar.objects.filter(calendar_date__range=(start, end))
    }
    hours_by_dow = {h.day_of_week: h for h in StoreBusinessHours.objects.all()}

    days = []
    current = start
    while current <= end:
        if current in existing:
            days.append(_serialize_calendar_day(existing[current]))
        else:
            bh = hours_by_dow.get(current.weekday())
            days.append({
                'date': current.isoformat(),
                'day_of_week': current.weekday(),
                'is_open': bh.is_open if bh else False,
                'open_time': bh.open_time.strftime('%H:%M') if bh and bh.open_time else None,
                'close_time': bh.close_time.strftime('%H:%M') if bh and bh.close_time else None,
                'is_holiday': False,
                'holiday_name': '',
                'confirmed': False,
                'saved': False,
            })
        current += timedelta(days=1)

    return JsonResponse({'month': start.strftime('%Y-%m'), 'days': days})


@csrf_exempt
def save_business_calendar(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    manager, error = _manager_from_request(request)
    if error:
        return error
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    days = body.get('days', [])
    confirmed = bool(body.get('confirmed', False))
    saved = 0
    for d in days:
        calendar_date = d.get('date')
        if not calendar_date:
            continue
        MonthlyBusinessCalendar.objects.update_or_create(
            calendar_date=calendar_date,
            defaults={
                'is_open': d.get('is_open', False),
                'open_time': d.get('open_time') or None,
                'close_time': d.get('close_time') or None,
                'is_holiday': d.get('is_holiday', False),
                'holiday_name': d.get('holiday_name', ''),
                'confirmed': confirmed,
            },
        )
        saved += 1

    return JsonResponse({'saved': saved, 'confirmed': confirmed})


# ── スタッフ別曜日稼働時間 ─────────────────────────────────

def _ensure_default_staff_working_hours():
    _ensure_default_business_hours()
    store_hours = {h.day_of_week: h for h in StoreBusinessHours.objects.all()}
    staffs = StaffMaster.objects.filter(active_flag=True)
    for staff in staffs:
        existing = set(StaffWorkingHours.objects.filter(staff=staff).values_list('day_of_week', flat=True))
        for dow in range(7):
            if dow not in existing:
                bh = store_hours.get(dow)
                StaffWorkingHours.objects.create(
                    staff=staff,
                    day_of_week=dow,
                    is_working=bh.is_open if bh else (dow < 5),
                    start_time=bh.open_time if bh and bh.is_open else None,
                    end_time=bh.close_time if bh and bh.is_open else None,
                )


@require_GET
def get_staff_working_hours(request):
    manager, error = _manager_from_request(request)
    if error:
        return error

    _ensure_default_staff_working_hours()

    result = {}
    for h in StaffWorkingHours.objects.filter(staff__active_flag=True).order_by('staff_id', 'day_of_week'):
        sid = str(h.staff_id)
        if sid not in result:
            result[sid] = {}
        result[sid][h.day_of_week] = {
            'is_working': h.is_working,
            'start_time': h.start_time.strftime('%H:%M') if h.start_time else None,
            'end_time': h.end_time.strftime('%H:%M') if h.end_time else None,
        }

    return JsonResponse({'staff_working_hours': result})


@csrf_exempt
def update_staff_working_hours(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    manager, error = _manager_from_request(request)
    if error:
        return error
    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

    staff_id = body.get('staff_id')
    working_hours = body.get('working_hours', {})

    try:
        staff = StaffMaster.objects.get(staff_id=staff_id, active_flag=True)
    except StaffMaster.DoesNotExist:
        return JsonResponse({'error': 'スタッフが見つかりません'}, status=404)

    for dow_str, wh in working_hours.items():
        StaffWorkingHours.objects.update_or_create(
            staff=staff,
            day_of_week=int(dow_str),
            defaults={
                'is_working': bool(wh.get('is_working', True)),
                'start_time': wh.get('start_time') or None,
                'end_time': wh.get('end_time') or None,
            },
        )

    updated = {
        str(h.day_of_week): {
            'is_working': h.is_working,
            'start_time': h.start_time.strftime('%H:%M') if h.start_time else None,
            'end_time': h.end_time.strftime('%H:%M') if h.end_time else None,
        }
        for h in StaffWorkingHours.objects.filter(staff=staff)
    }
    return JsonResponse({'staff_id': staff_id, 'working_hours': updated})
