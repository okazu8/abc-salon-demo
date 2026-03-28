from django.contrib import admin
from masters.models import PlanMaster, OptionMaster

# PlanMaster と OptionMaster はメニューに相当するため masters から参照登録
# すでに masters/admin.py に登録済みのため、ここでは proxy で別名表示する

class PlanMasterMenuProxy(PlanMaster):
    class Meta:
        proxy = True
        verbose_name = 'メニュー（プラン）'
        verbose_name_plural = 'メニュー（プラン）'


class OptionMasterMenuProxy(OptionMaster):
    class Meta:
        proxy = True
        verbose_name = 'メニュー（オプション）'
        verbose_name_plural = 'メニュー（オプション）'


@admin.register(PlanMasterMenuProxy)
class PlanMenuAdmin(admin.ModelAdmin):
    list_display = ('plan_id', 'plan_name', 'treatment_type_code', 'duration_minute', 'normal_price', 'first_visit_price', 'subscriber_price')
    list_filter = ('treatment_type_code',)
    search_fields = ('plan_name',)


@admin.register(OptionMasterMenuProxy)
class OptionMenuAdmin(admin.ModelAdmin):
    list_display = ('option_id', 'option_name', 'option_price')
    search_fields = ('option_name',)
