from django.contrib import admin
from .models import SubscriptionPlanMaster, StaffMaster, PlanMaster, OptionMaster


@admin.register(SubscriptionPlanMaster)
class SubscriptionPlanMasterAdmin(admin.ModelAdmin):
    list_display = ('subscription_plan_id', 'subscription_plan_name', 'monthly_fee', 'monthly_time_limit_minute')
    search_fields = ('subscription_plan_name',)


@admin.register(StaffMaster)
class StaffMasterAdmin(admin.ModelAdmin):
    list_display = ('staff_id', 'last_name', 'first_name', 'employment_type_code', 'nomination_fee', 'active_flag')
    list_filter = ('active_flag', 'employment_type_code')
    search_fields = ('last_name', 'first_name')


@admin.register(PlanMaster)
class PlanMasterAdmin(admin.ModelAdmin):
    list_display = ('plan_id', 'plan_name', 'treatment_type_code', 'duration_minute', 'normal_price', 'first_visit_price', 'subscriber_price')
    list_filter = ('treatment_type_code',)
    search_fields = ('plan_name',)


@admin.register(OptionMaster)
class OptionMasterAdmin(admin.ModelAdmin):
    list_display = ('option_id', 'option_name', 'option_price')
    search_fields = ('option_name',)
