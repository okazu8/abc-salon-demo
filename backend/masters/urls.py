from django.urls import path
from . import views

urlpatterns = [
    path('plans/', views.plan_list_by_type, name='plan-list-by-type'),
]
