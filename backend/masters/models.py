from django.db import models


class SubscriptionPlanMaster(models.Model):
    """サブスクリプションプランマスタ"""
    subscription_plan_id = models.BigAutoField(primary_key=True)
    subscription_plan_name = models.CharField(max_length=100, verbose_name='プラン名')
    monthly_fee = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='月額料金')
    monthly_time_limit_minute = models.IntegerField(verbose_name='月間利用制限（分）')

    class Meta:
        db_table = 'subscription_plan_master'
        verbose_name = 'サブスクプランマスタ'

    def __str__(self):
        return self.subscription_plan_name


class StaffMaster(models.Model):
    """スタッフマスタ"""
    staff_id = models.BigAutoField(primary_key=True)
    last_name = models.CharField(max_length=50, verbose_name='姓')
    first_name = models.CharField(max_length=50, verbose_name='名')
    EMPLOYMENT_TYPE_CHOICES = [
        ('full_time', '正社員'),
        ('part_time', 'パート'),
        ('contract', '契約社員'),
        ('temporary', '派遣'),
        ('other', 'その他'),
    ]
    employment_type_code = models.CharField(max_length=20, choices=EMPLOYMENT_TYPE_CHOICES, verbose_name='雇用形態')

    nomination_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0, verbose_name='指名料')
    active_flag = models.BooleanField(default=True, verbose_name='有効フラグ')

    class Meta:
        db_table = 'staff_master'
        verbose_name = 'スタッフマスタ'

    def __str__(self):
        return f'{self.last_name} {self.first_name}'


class PlanMaster(models.Model):
    """プランマスタ"""
    plan_id = models.BigAutoField(primary_key=True)
    TREATMENT_TYPE_CHOICES = [
        ('aroma', 'アロマ(脱衣)'),
        ('lymph', 'リンパ'),
        ('facial', 'フェイシャル'),
        ('head', 'ヘッド'),
        ('other', 'その他'),
    ]
    treatment_type_code = models.CharField(max_length=20, choices=TREATMENT_TYPE_CHOICES, verbose_name='施術種別')
    # TODO: 15分単位で表示
    DURATION_MINUTE_CHOICES = [
        (min, f'{min}分') for min in range(30, 181, 15)
    ]
    duration_minute = models.IntegerField(choices=DURATION_MINUTE_CHOICES, verbose_name='施術時間（分）')
    plan_name = models.CharField(max_length=100, verbose_name='プラン名')
    normal_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='通常価格')
    first_visit_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='初回価格')
    subscriber_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='会員価格')
    is_active = models.BooleanField(default=True, verbose_name='有効')
    is_recommended = models.BooleanField(default=False, verbose_name='おすすめ')

    class Meta:
        db_table = 'plan_master'
        verbose_name = 'プランマスタ'

    def __str__(self):
        return self.plan_name


class OptionMaster(models.Model):
    """オプションマスタ"""
    option_id = models.BigAutoField(primary_key=True)
    option_name = models.CharField(max_length=100, verbose_name='オプション名')
    option_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='オプション料金')

    class Meta:
        db_table = 'option_master'
        verbose_name = 'オプションマスタ'

    def __str__(self):
        return self.option_name
