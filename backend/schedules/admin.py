from django.contrib import admin
from .models import ManagerAccount, ShiftRequest, ShiftSchedule


@admin.register(ManagerAccount)
class ManagerAccountAdmin(admin.ModelAdmin):
    list_display = ('manager_account_id', 'store_id', 'login_id', 'display_name', 'active_flag', 'last_login_at')
    search_fields = ('store_id', 'login_id', 'display_name')
    list_filter = ('active_flag',)


@admin.register(ShiftRequest)
class ShiftRequestAdmin(admin.ModelAdmin):
    list_display = ('request_id', 'staff', 'requested_date', 'start_time', 'end_time', 'request_status_code')
    search_fields = ('staff__last_name', 'staff__first_name', 'note')
    list_filter = ('request_status_code', 'requested_date')


@admin.register(ShiftSchedule)
class ShiftScheduleAdmin(admin.ModelAdmin):
    list_display = ('schedule_id', 'staff', 'shift_date', 'start_time', 'end_time', 'schedule_status_code', 'confirmed_by')
    search_fields = ('staff__last_name', 'staff__first_name', 'note')
    list_filter = ('schedule_status_code', 'shift_date')
