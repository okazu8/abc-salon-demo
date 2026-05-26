from django.urls import path
from . import views

urlpatterns = [
    path('login/', views.login, name='manager-login'),
    path('me/', views.me, name='manager-me'),
    path('dashboard/', views.dashboard, name='manager-dashboard'),
    path('schedules/', views.upsert_schedule, name='manager-schedule-upsert'),
]
