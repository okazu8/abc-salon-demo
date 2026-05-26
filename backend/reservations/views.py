import json
import re
from datetime import datetime, timedelta, timezone as dt_timezone
from urllib.parse import urlencode

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_http_methods
from django.utils import timezone
from django.utils.timezone import make_aware, get_current_timezone
from django.db.models import Q
from django.core.mail import EmailMessage
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken

from customers.models import Customer
from masters.models import StoreStaffAccount, StaffMaster, PlanMaster
from treatments.models import TreatmentRecord, Payment
from .models import Reservation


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
		return None, JsonResponse({'error': 'アカウントが見つかりません'}, status=401)

	return customer, None


def _parse_slot_to_start_at(slot_text: str):
	# 例: 2026-05-03 11:00 / 2026-05-03T11:00
	m_iso = re.search(r'(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})', slot_text or '')
	if m_iso:
		year = int(m_iso.group(1))
		month = int(m_iso.group(2))
		day = int(m_iso.group(3))
		hour = int(m_iso.group(4))
		minute = int(m_iso.group(5))

		tz = get_current_timezone()
		try:
			return make_aware(datetime(year, month, day, hour, minute), tz)
		except ValueError:
			return None

	# 例: 4/18（金） 12:00
	m = re.search(r'(\d{1,2})\/(\d{1,2}).*?(\d{1,2}):(\d{2})', slot_text or '')
	if not m:
		return None

	month = int(m.group(1))
	day = int(m.group(2))
	hour = int(m.group(3))
	minute = int(m.group(4))

	tz = get_current_timezone()
	now = timezone.localtime(timezone.now(), tz)
	year = now.year

	try:
		start_local = make_aware(datetime(year, month, day, hour, minute), tz)
	except ValueError:
		return None

	# 過去日付なら翌年として扱う
	if start_local < now:
		try:
			start_local = make_aware(datetime(year + 1, month, day, hour, minute), tz)
		except ValueError:
			return None

	return start_local


def _parse_duration_minute(menu_text: str) -> int:
	m = re.search(r'(\d+)\s*分', menu_text or '')
	if not m:
		return 60
	return int(m.group(1))


def _select_plan(menu_text: str, duration_minute: int):
	plans = PlanMaster.objects.filter(is_active=True)
	if not plans.exists():
		return None

	is_aroma = 'アロマ' in (menu_text or '')
	if is_aroma:
		candidate_qs = plans.filter(treatment_type_code='aroma')
		if not candidate_qs.exists():
			candidate_qs = plans
	else:
		candidate_qs = plans.exclude(treatment_type_code='aroma')
		if not candidate_qs.exists():
			candidate_qs = plans

	plan = min(candidate_qs, key=lambda p: abs((p.duration_minute or 0) - duration_minute))
	return plan


def _escape_ics_text(value: str) -> str:
	text = (value or '').replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,')
	return text.replace('\n', '\\n')


def _build_ics(uid: str, start_dt, end_dt, summary: str, description: str, location: str) -> str:
	stamp = timezone.now().astimezone(dt_timezone.utc).strftime('%Y%m%dT%H%M%SZ')
	start_utc = start_dt.astimezone(dt_timezone.utc).strftime('%Y%m%dT%H%M%SZ')
	end_utc = end_dt.astimezone(dt_timezone.utc).strftime('%Y%m%dT%H%M%SZ')

	lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		'PRODID:-//ABC SALON//Reservation//JP',
		'CALSCALE:GREGORIAN',
		'BEGIN:VEVENT',
		f'UID:{uid}',
		f'DTSTAMP:{stamp}',
		f'DTSTART:{start_utc}',
		f'DTEND:{end_utc}',
		f'SUMMARY:{_escape_ics_text(summary)}',
		f'DESCRIPTION:{_escape_ics_text(description)}',
		f'LOCATION:{_escape_ics_text(location)}',
		'END:VEVENT',
		'END:VCALENDAR',
	]
	return '\r\n'.join(lines) + '\r\n'


@csrf_exempt
@require_http_methods(['POST'])
def customer_book_reservation(request):
	customer, error = _customer_from_request(request)
	if error:
		return error

	try:
		body = json.loads(request.body)
	except json.JSONDecodeError:
		return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

	menu_text = (body.get('menu') or '').strip()
	nomination_text = (body.get('nomination') or '').strip()
	nominated_staff_id = body.get('nominated_staff_id')
	slot_text = (body.get('slot') or '').strip()
	phone = (body.get('phone') or '').strip()
	address = (body.get('address') or '').strip()

	if not menu_text or not slot_text:
		return JsonResponse({'error': '予約に必要な項目が不足しています'}, status=400)

	start_at = _parse_slot_to_start_at(slot_text)
	if not start_at:
		return JsonResponse({'error': '予約日時の形式が正しくありません'}, status=400)

	duration = _parse_duration_minute(menu_text)
	plan = _select_plan(menu_text, duration)
	if not plan:
		return JsonResponse({'error': '有効なプランが見つかりません'}, status=500)

	end_at = start_at + timedelta(minutes=plan.duration_minute)

	nominated_staff = None
	if nominated_staff_id not in (None, '', 'none'):
		try:
			nominated_staff = StaffMaster.objects.get(staff_id=nominated_staff_id, active_flag=True)
		except StaffMaster.DoesNotExist:
			return JsonResponse({'error': '選択されたセラピストが見つかりません'}, status=400)

	if nominated_staff and not nomination_text:
		nomination_text = f'{nominated_staff.last_name} {nominated_staff.first_name}（指名）'

	reservation = Reservation.objects.create(
		customer=customer,
		reservation_datetime_start=start_at,
		reservation_datetime_end=end_at,
		plan=plan,
		nominated_staff=nominated_staff,
		assigned_staff=nominated_staff,
		reservation_status_code='confirmed',
		visit_type_code='normal',
	)

	# 顧客情報のうち、今回入力があれば更新
	update_fields = []
	if phone and customer.phone_number != phone:
		customer.phone_number = phone
		update_fields.append('phone_number')
	if address and customer.address1 != address:
		customer.address1 = address
		update_fields.append('address1')
	if update_fields:
		customer.save(update_fields=update_fields)

	local_start = timezone.localtime(start_at)
	local_end = timezone.localtime(end_at)
	title = f'【ABC SALON】ご予約: {menu_text}'
	desc = (
		f'ご予約内容\n'
		f'予約番号: {reservation.reservation_id}\n'
		f'メニュー: {menu_text}\n'
		f'指名: {nomination_text or "指名なし"}\n'
		f'日時: {local_start.strftime("%Y/%m/%d %H:%M")} - {local_end.strftime("%H:%M")}\n'
	)
	location = 'ABC SALON（店舗）'

	uid = f'abc-salon-reservation-{reservation.reservation_id}@abc-salon.local'
	ics_text = _build_ics(uid, start_at, end_at, title, desc, location)

	google_params = urlencode({
		'action': 'TEMPLATE',
		'text': title,
		'dates': f'{start_at.astimezone(dt_timezone.utc).strftime("%Y%m%dT%H%M%SZ")}/{end_at.astimezone(dt_timezone.utc).strftime("%Y%m%dT%H%M%SZ")}',
		'details': desc,
		'location': location,
	})
	google_calendar_url = f'https://calendar.google.com/calendar/render?{google_params}'

	# 確認メール送信
	try:
		to_email = customer.auth.login_email
		email = EmailMessage(
			subject='【ABC SALON】ご予約確認',
			body=(
				f'{customer.last_name} {customer.first_name} 様\n\n'
				'ご予約ありがとうございます。\n\n'
				f'予約番号: {reservation.reservation_id}\n'
				f'メニュー: {menu_text}\n'
				f'指名: {nomination_text or "指名なし"}\n'
				f'日時: {local_start.strftime("%Y/%m/%d %H:%M")} - {local_end.strftime("%H:%M")}\n\n'
				'カレンダー登録（Google Calendar）:\n'
				f'{google_calendar_url}\n\n'
				'このメールに添付したカレンダーファイル（.ics）を開くと、Apple/Outlook等のカレンダーにも登録できます。'
			),
			to=[to_email],
		)
		email.attach('reservation.ics', ics_text, 'text/calendar; charset=utf-8')
		email.send(fail_silently=False)
	except Exception:
		# メール失敗でも予約自体は作成済みとする
		pass

	return JsonResponse({
		'ok': True,
		'reservation_id': reservation.reservation_id,
		'message': 'ご予約を受け付けました。確認メールを送信しました。',
		'google_calendar_url': google_calendar_url,
		'calendar_ics': ics_text,
	})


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
		return None, JsonResponse({'error': 'スタッフアカウントが見つかりません'}, status=401)

	return account, None


def _customer_name(c: Customer):
	return f'{c.last_name} {c.first_name}'


@require_GET
def staff_customer_list(request):
	_, error = _staff_from_request(request)
	if error:
		return error

	q = request.GET.get('q', '').strip()
	customers = Customer.objects.all().order_by('customer_id')
	if q:
		customers = customers.filter(
			Q(last_name__icontains=q) |
			Q(first_name__icontains=q) |
			Q(email__icontains=q)
		)

	data = []
	for c in customers[:100]:
		data.append({
			'customer_id': c.customer_id,
			'name': _customer_name(c),
			'email': c.email,
			'phone_number': c.phone_number,
			'last_visited_at': c.last_visited_at.isoformat() if c.last_visited_at else None,
			'visit_count': c.visit_count,
		})

	return JsonResponse({'items': data})


@require_GET
def staff_customer_overview(request, customer_id: int):
	_, error = _staff_from_request(request)
	if error:
		return error

	try:
		customer = Customer.objects.get(customer_id=customer_id)
	except Customer.DoesNotExist:
		return JsonResponse({'error': '顧客が見つかりません'}, status=404)

	reservations = (
		Reservation.objects
		.select_related('plan', 'assigned_staff', 'nominated_staff')
		.filter(customer=customer)
		.order_by('-reservation_datetime_start')
	)
	reservation_ids = [r.reservation_id for r in reservations]

	tr_map = {
		t.reservation_id: t
		for t in TreatmentRecord.objects.select_related('actual_staff').filter(reservation_id__in=reservation_ids)
	}
	pay_map = {
		p.reservation_id: p
		for p in Payment.objects.filter(reservation_id__in=reservation_ids).order_by('-payment_id')
	}

	history = []
	for r in reservations:
		t = tr_map.get(r.reservation_id)
		p = pay_map.get(r.reservation_id)
		history.append({
			'reservation_id': r.reservation_id,
			'status': r.reservation_status_code,
			'start_at': r.reservation_datetime_start.isoformat(),
			'end_at': r.reservation_datetime_end.isoformat(),
			'plan_id': r.plan_id,
			'plan_name': r.plan.plan_name,
			'visit_type_code': r.visit_type_code,
			'assigned_staff_id': r.assigned_staff_id,
			'assigned_staff_name': f'{r.assigned_staff.last_name} {r.assigned_staff.first_name}' if r.assigned_staff else '',
			'nominated_staff_id': r.nominated_staff_id,
			'nominated_staff_name': f'{r.nominated_staff.last_name} {r.nominated_staff.first_name}' if r.nominated_staff else '',
			'treatment': {
				'start_at': t.performed_start_at.isoformat() if t else None,
				'end_at': t.performed_end_at.isoformat() if t else None,
				'actual_staff_name': f'{t.actual_staff.last_name} {t.actual_staff.first_name}' if t and t.actual_staff else '',
				'payment_status_code': t.payment_status_code if t else '',
				'treatment_status_code': t.treatment_status_code if t else '',
			},
			'payment': {
				'billed_amount': float(p.billed_amount) if p else None,
				'paid_amount': float(p.paid_amount) if p else None,
				'payment_method_code': p.payment_method_code if p else '',
				'payment_status_code': p.payment_status_code if p else '',
			},
		})

	staffs = StaffMaster.objects.filter(active_flag=True).order_by('staff_id')
	plans = PlanMaster.objects.filter(is_active=True).order_by('plan_id')

	return JsonResponse({
		'customer': {
			'customer_id': customer.customer_id,
			'name': _customer_name(customer),
			'email': customer.email,
			'phone_number': customer.phone_number,
			'visit_count': customer.visit_count,
			'last_visited_at': customer.last_visited_at.isoformat() if customer.last_visited_at else None,
		},
		'reservations': history,
		'masters': {
			'staffs': [
				{
					'staff_id': s.staff_id,
					'name': f'{s.last_name} {s.first_name}',
				} for s in staffs
			],
			'plans': [
				{
					'plan_id': p.plan_id,
					'name': p.plan_name,
					'duration_minute': p.duration_minute,
				} for p in plans
			],
		},
	})


@require_GET
def staff_calendar(request):
	_, error = _staff_from_request(request)
	if error:
		return error

	try:
		year = int(request.GET.get('year', 0))
		month = int(request.GET.get('month', 0))
	except (TypeError, ValueError):
		return JsonResponse({'error': 'year, month は整数で指定してください'}, status=400)

	if not (year and 1 <= month <= 12):
		return JsonResponse({'error': 'year と month は必須です'}, status=400)

	tz = get_current_timezone()
	start = make_aware(datetime(year, month, 1), tz)
	end = make_aware(datetime(year + (1 if month == 12 else 0), (month % 12) + 1, 1), tz)

	reservations = (
		Reservation.objects
		.select_related('customer', 'plan', 'assigned_staff', 'nominated_staff')
		.filter(
			reservation_datetime_start__gte=start,
			reservation_datetime_start__lt=end,
		)
		.order_by('reservation_datetime_start')
	)
	reservation_ids = [r.reservation_id for r in reservations]
	treatment_record_ids = set(
		TreatmentRecord.objects
		.filter(reservation_id__in=reservation_ids)
		.values_list('reservation_id', flat=True)
	)
	now = timezone.localtime(timezone.now(), tz)

	dates = {}
	for r in reservations:
		local_dt = r.reservation_datetime_start.astimezone(tz)
		date_str = local_dt.strftime('%Y-%m-%d')
		time_str = local_dt.strftime('%H:%M')
		has_treatment_record = r.reservation_id in treatment_record_ids
		is_unprocessed = (
			r.reservation_status_code != 'cancelled' and
			local_dt < now and
			not has_treatment_record
		)
		if r.assigned_staff:
			staff_name = f'{r.assigned_staff.last_name} {r.assigned_staff.first_name}'
		elif r.nominated_staff:
			staff_name = f'{r.nominated_staff.last_name} {r.nominated_staff.first_name}（指名）'
		else:
			staff_name = '未定'
		dates.setdefault(date_str, []).append({
			'id': r.reservation_id,
			'date': date_str,
			'time': time_str,
			'name': f'{r.customer.last_name} {r.customer.first_name}',
			'phone': r.customer.phone_number or '',
			'course': r.plan.plan_name,
			'staff': staff_name,
			'status': r.reservation_status_code,
			'has_treatment_record': has_treatment_record,
			'is_unprocessed': is_unprocessed,
			'note': '',
		})

	return JsonResponse({'dates': dates})


@csrf_exempt
@require_http_methods(['PATCH'])
def staff_update_reservation(request, reservation_id: int):
	_, error = _staff_from_request(request)
	if error:
		return error

	try:
		reservation = Reservation.objects.get(reservation_id=reservation_id)
	except Reservation.DoesNotExist:
		return JsonResponse({'error': '予約が見つかりません'}, status=404)

	try:
		body = json.loads(request.body)
	except json.JSONDecodeError:
		return JsonResponse({'error': 'リクエスト形式が正しくありません'}, status=400)

	start_at = body.get('reservation_datetime_start')
	plan_id = body.get('plan_id')
	assigned_staff_id = body.get('assigned_staff_id')
	nominated_staff_id = body.get('nominated_staff_id')
	visit_type_code = body.get('visit_type_code')

	if start_at:
		try:
			start_dt = datetime.fromisoformat(start_at.replace('Z', '+00:00'))
		except ValueError:
			return JsonResponse({'error': '予約日時の形式が不正です'}, status=400)
		if timezone.is_naive(start_dt):
			start_dt = timezone.make_aware(start_dt)
		duration = reservation.reservation_datetime_end - reservation.reservation_datetime_start
		reservation.reservation_datetime_start = start_dt
		reservation.reservation_datetime_end = start_dt + duration

	if plan_id:
		try:
			plan = PlanMaster.objects.get(plan_id=plan_id, is_active=True)
		except PlanMaster.DoesNotExist:
			return JsonResponse({'error': 'プランが見つかりません'}, status=400)
		reservation.plan = plan

	if assigned_staff_id in ('', None):
		reservation.assigned_staff = None
	elif assigned_staff_id is not None:
		try:
			reservation.assigned_staff = StaffMaster.objects.get(staff_id=assigned_staff_id, active_flag=True)
		except StaffMaster.DoesNotExist:
			return JsonResponse({'error': '担当スタッフが見つかりません'}, status=400)

	if nominated_staff_id in ('', None):
		reservation.nominated_staff = None
	elif nominated_staff_id is not None:
		try:
			reservation.nominated_staff = StaffMaster.objects.get(staff_id=nominated_staff_id, active_flag=True)
		except StaffMaster.DoesNotExist:
			return JsonResponse({'error': '指名スタッフが見つかりません'}, status=400)

	if visit_type_code:
		reservation.visit_type_code = visit_type_code

	reservation.save()

	return JsonResponse({'ok': True})


@csrf_exempt
@require_http_methods(['POST'])
def staff_cancel_reservation(request, reservation_id: int):
	_, error = _staff_from_request(request)
	if error:
		return error

	try:
		reservation = Reservation.objects.get(reservation_id=reservation_id)
	except Reservation.DoesNotExist:
		return JsonResponse({'error': '予約が見つかりません'}, status=404)

	reservation.reservation_status_code = 'cancelled'
	reservation.save(update_fields=['reservation_status_code'])
	return JsonResponse({'ok': True})


@csrf_exempt
@require_http_methods(['POST'])
def staff_save_treatment_record(request, reservation_id: int):
	_, error = _staff_from_request(request)
	if error:
		return error

	try:
		reservation = Reservation.objects.select_related('assigned_staff', 'nominated_staff').get(reservation_id=reservation_id)
	except Reservation.DoesNotExist:
		return JsonResponse({'error': '予約が見つかりません'}, status=404)

	if reservation.reservation_status_code == 'cancelled':
		return JsonResponse({'error': 'キャンセル済み予約には施術記録を登録できません'}, status=400)

	actual_staff = reservation.assigned_staff or reservation.nominated_staff
	if not actual_staff:
		actual_staff = StaffMaster.objects.filter(active_flag=True).order_by('staff_id').first()
	if not actual_staff:
		return JsonResponse({'error': '有効なスタッフが見つかりません'}, status=400)

	performed_start_at = reservation.reservation_datetime_start
	performed_end_at = reservation.reservation_datetime_end

	treatment_record, created = TreatmentRecord.objects.get_or_create(
		reservation=reservation,
		defaults={
			'performed_start_at': performed_start_at,
			'performed_end_at': performed_end_at,
			'actual_staff': actual_staff,
			'payment_status_code': 'unpaid',
			'treatment_status_code': 'completed',
		},
	)

	if not created:
		treatment_record.performed_start_at = performed_start_at
		treatment_record.performed_end_at = performed_end_at
		treatment_record.actual_staff = actual_staff
		treatment_record.treatment_status_code = 'completed'
		treatment_record.save(update_fields=['performed_start_at', 'performed_end_at', 'actual_staff', 'treatment_status_code'])

	if reservation.reservation_status_code != 'completed':
		reservation.reservation_status_code = 'completed'
		reservation.save(update_fields=['reservation_status_code'])

	return JsonResponse({
		'ok': True,
		'reservation_id': reservation.reservation_id,
		'status': reservation.reservation_status_code,
		'has_treatment_record': True,
	})
