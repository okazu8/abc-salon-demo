from django.urls import path
from . import views

urlpatterns = [
    path('customer/book/', views.customer_book_reservation, name='customer-book-reservation'),
    path('staff/calendar/', views.staff_calendar, name='staff-calendar'),
    path('staff/customers/', views.staff_customer_list, name='staff-customer-list'),
    path('staff/customers/<int:customer_id>/overview/', views.staff_customer_overview, name='staff-customer-overview'),
    path('staff/reservations/<int:reservation_id>/', views.staff_update_reservation, name='staff-update-reservation'),
    path('staff/reservations/<int:reservation_id>/cancel/', views.staff_cancel_reservation, name='staff-cancel-reservation'),
    path('staff/reservations/<int:reservation_id>/treatment-record/', views.staff_save_treatment_record, name='staff-save-treatment-record'),
]
