from django.db import models
from customers.models import Customer
from masters.models import SubscriptionPlanMaster


class SubscriptionContract(models.Model):
    """サブスクリプション契約"""
    subscription_contract_id = models.BigAutoField(primary_key=True)
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        db_column='customer_id',
        verbose_name='顧客'
    )
    subscription_plan = models.ForeignKey(
        SubscriptionPlanMaster,
        on_delete=models.PROTECT,
        db_column='subscription_plan_id',
        verbose_name='プラン'
    )
    contract_status_code = models.CharField(max_length=20, verbose_name='契約状態')
    started_at = models.DateTimeField(verbose_name='開始日')

    class Meta:
        db_table = 'subscription_contract'
        verbose_name = 'サブスク契約'

    def __str__(self):
        return f'{self.customer} - {self.subscription_plan}'
