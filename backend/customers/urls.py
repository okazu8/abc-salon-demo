from django.urls import path
from . import views

urlpatterns = [
    path('signup/', views.signup, name='auth-signup'),
    path('login/', views.login, name='auth-login'),
    path('me/', views.me, name='auth-me'),
    path('visit-history/', views.visit_history, name='auth-visit-history'),
    path('upcoming-reservation/', views.upcoming_reservation, name='auth-upcoming-reservation'),
    path('reservations/upcoming/', views.upcoming_reservations, name='auth-upcoming-reservations'),
    path('reservations/<int:reservation_id>/cancel/', views.cancel_own_reservation, name='auth-cancel-own-reservation'),
    path('subscription/current/', views.current_subscription, name='auth-subscription-current'),
    path('subscription/purchase/', views.purchase_subscription, name='auth-subscription-purchase'),
    path('verify-email/', views.verify_email, name='auth-verify-email'),
    path('resend-verification/', views.resend_verification, name='auth-resend-verification'),
    path('profile/', views.update_profile, name='auth-profile'),
]
