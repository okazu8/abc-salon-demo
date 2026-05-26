from django.contrib import admin
from .models import Reservation, ReservationOptionLine


class ReservationOptionLineInline(admin.TabularInline):
	model = ReservationOptionLine
	extra = 0
	fields = ('option', 'option_name_snapshot', 'unit_price')


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
	list_display = (
		'reservation_id',
		'customer',
		'reservation_datetime_start',
		'reservation_datetime_end',
		'plan',
		'assigned_staff',
		'nominated_staff',
		'reservation_status_code',
		'visit_type_code',
	)
	list_filter = (
		'reservation_status_code',
		'visit_type_code',
		'plan__treatment_type_code',
	)
	search_fields = (
		'reservation_id',
		'customer__last_name',
		'customer__first_name',
		'customer__phone_number',
		'plan__plan_name',
	)
	date_hierarchy = 'reservation_datetime_start'
	ordering = ('-reservation_datetime_start',)
	list_select_related = ('customer', 'plan', 'assigned_staff', 'nominated_staff')
	inlines = [ReservationOptionLineInline]


@admin.register(ReservationOptionLine)
class ReservationOptionLineAdmin(admin.ModelAdmin):
	list_display = (
		'reservation_option_line_id',
		'reservation',
		'option',
		'option_name_snapshot',
		'unit_price',
	)
	search_fields = (
		'reservation__reservation_id',
		'option_name_snapshot',
		'option__option_name',
	)
	list_select_related = ('reservation', 'option')
