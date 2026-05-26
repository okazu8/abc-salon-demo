from django.db import models
from customers.models import Customer
from masters.models import SubscriptionPlanMaster


class SubscriptionContract(models.Model):
    """サブスクリプション契約マスタ（現在状態のみ・1顧客1レコード）"""
    subscription_contract_id = models.BigAutoField(primary_key=True)
    customer = models.OneToOneField(
        Customer,
        on_delete=models.PROTECT,
        db_column='customer_id',
        related_name='subscription_contract',
        verbose_name='顧客'
    )
    subscription_plan = models.ForeignKey(
        SubscriptionPlanMaster,
        on_delete=models.PROTECT,
        db_column='subscription_plan_id',
        verbose_name='プラン'
    )
    contract_status_code = models.CharField(
        max_length=20,
        default='active',
        verbose_name='契約状態',
        help_text='active / paused / cancelled',
    )
    current_period_started_at = models.DateTimeField(verbose_name='現在期間開始日')
    current_period_end_at = models.DateTimeField(verbose_name='現在期間終了日')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新日時')

    class Meta:
        db_table = 'subscription_contract'
        verbose_name = 'サブスク契約'

    def __str__(self):
        return f'{self.customer} - {self.subscription_plan} [{self.contract_status_code}]'


class SubscriptionContractHistory(models.Model):
    """サブスクリプション契約履歴（ログ・変更の都度追記）"""

    EVENT_CHOICES = [
        ('started',   '契約開始'),
        ('renewed',   '自動更新'),
        ('upgraded',  'プラン変更（アップグレード）'),
        ('downgraded','プラン変更（ダウングレード）'),
        ('paused',    '一時停止'),
        ('resumed',   '再開'),
        ('cancelled', '解約'),
    ]

    history_id = models.BigAutoField(primary_key=True)
    contract = models.ForeignKey(
        SubscriptionContract,
        on_delete=models.PROTECT,
        db_column='subscription_contract_id',
        related_name='histories',
        verbose_name='契約',
    )
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        db_column='customer_id',
        verbose_name='顧客',
    )
    subscription_plan = models.ForeignKey(
        SubscriptionPlanMaster,
        on_delete=models.PROTECT,
        db_column='subscription_plan_id',
        verbose_name='プラン',
    )
    event_type = models.CharField(
        max_length=20,
        choices=EVENT_CHOICES,
        verbose_name='イベント種別',
    )
    contract_status_code = models.CharField(max_length=20, verbose_name='イベント後の契約状態')
    period_started_at = models.DateTimeField(verbose_name='期間開始日')
    period_end_at = models.DateTimeField(verbose_name='期間終了日')
    note = models.TextField(blank=True, verbose_name='備考')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='記録日時')

    class Meta:
        db_table = 'subscription_contract_history'
        verbose_name = 'サブスク契約履歴'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.customer} [{self.event_type}] {self.created_at:%Y-%m-%d}'
