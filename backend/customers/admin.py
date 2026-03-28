from django.contrib import admin
from .models import Customer, CustomerAuth


class CustomerAuthInline(admin.StackedInline):
    model = CustomerAuth
    extra = 0
    readonly_fields = ('last_login_at',)


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = (
        'customer_id', 'last_name', 'first_name',
        'phone_number', 'email', 'customer_status_code',
        'visit_count', 'last_visited_at'
    )
    list_filter = ('customer_status_code', 'gender_code')
    search_fields = ('last_name', 'first_name', 'phone_number', 'email')
    readonly_fields = ('created_at', 'updated_at')
    inlines = [CustomerAuthInline]


@admin.register(CustomerAuth)
class CustomerAuthAdmin(admin.ModelAdmin):
    list_display = ('auth_id', 'customer', 'login_email', 'account_status_code', 'last_login_at')
    list_filter = ('account_status_code',)
    search_fields = ('login_email',)
    readonly_fields = ('last_login_at',)
