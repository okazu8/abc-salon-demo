from django.urls import path
from . import views

urlpatterns = [
    path('plans/', views.plan_list_by_type, name='plan-list-by-type'),
    path('subscription-plans/', views.subscription_plan_list, name='subscription-plan-list'),
    path('staffs/', views.staff_list, name='staff-list'),
    path('staff/login/', views.staff_login, name='staff-login'),
    path('staff/me/', views.staff_me, name='staff-me'),
]
