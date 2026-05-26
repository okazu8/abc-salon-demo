from django.contrib import admin
from .models import SubscriptionContract, SubscriptionContractHistory


@admin.register(SubscriptionContract)
class SubscriptionContractAdmin(admin.ModelAdmin):
    list_display = ('subscription_contract_id', 'customer', 'subscription_plan',
                    'contract_status_code', 'current_period_end_at', 'updated_at')
    list_filter = ('contract_status_code', 'subscription_plan')
    search_fields = ('customer__name',)
    readonly_fields = ('updated_at',)


@admin.register(SubscriptionContractHistory)
class SubscriptionContractHistoryAdmin(admin.ModelAdmin):
    list_display = ('history_id', 'customer', 'contract', 'event_type',
                    'contract_status_code', 'period_started_at', 'period_end_at', 'created_at')
    list_filter = ('event_type', 'contract_status_code', 'subscription_plan')
    search_fields = ('customer__name',)
    readonly_fields = ('created_at',)
