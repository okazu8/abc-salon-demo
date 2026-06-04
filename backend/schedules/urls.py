from django.urls import path
from . import views

urlpatterns = [
    path('login/', views.login, name='manager-login'),
    path('me/', views.me, name='manager-me'),
    path('dashboard/', views.dashboard, name='manager-dashboard'),
    path('schedules/', views.upsert_schedule, name='manager-schedule-upsert'),
    path('business-hours/', views.get_business_hours, name='manager-business-hours-get'),
    path('business-hours/update/', views.update_business_hours, name='manager-business-hours-update'),
    path('business-calendar/', views.get_business_calendar, name='manager-business-calendar-get'),
    path('business-calendar/save/', views.save_business_calendar, name='manager-business-calendar-save'),
    path('staff-working-hours/', views.get_staff_working_hours, name='manager-staff-working-hours'),
    path('staff-working-hours/update/', views.update_staff_working_hours, name='manager-staff-working-hours-update'),
]
