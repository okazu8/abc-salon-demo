import uuid
from django.db import models


class Customer(models.Model):
    """顧客"""
    customer_id = models.BigAutoField(primary_key=True)
    last_name = models.CharField(max_length=50, verbose_name='姓')
    first_name = models.CharField(max_length=50, verbose_name='名')
    gender_code = models.CharField(max_length=10, blank=True, verbose_name='性別コード')
    birth_date = models.DateField(null=True, blank=True, verbose_name='生年月日')
    occupation_text = models.CharField(max_length=100, blank=True, verbose_name='職業')
    postal_code = models.CharField(max_length=10, blank=True, verbose_name='郵便番号')
    address1 = models.CharField(max_length=200, blank=True, verbose_name='住所1')
    address2 = models.CharField(max_length=200, blank=True, verbose_name='住所2')
    phone_number = models.CharField(max_length=20, blank=True, verbose_name='電話番号')
    email = models.EmailField(blank=True, verbose_name='メール')
    customer_status_code = models.CharField(max_length=20, default='active', verbose_name='顧客ステータス')
    first_reserved_at = models.DateTimeField(null=True, blank=True, verbose_name='初回予約日時')
    first_visited_at = models.DateTimeField(null=True, blank=True, verbose_name='初回来店日時')
    last_visited_at = models.DateTimeField(null=True, blank=True, verbose_name='最終来店日時')
    visit_count = models.IntegerField(default=0, verbose_name='来店回数')
    no_show_count = models.IntegerField(default=0, verbose_name='無断キャンセル回数')
    cancel_count_same_day = models.IntegerField(default=0, verbose_name='当日キャンセル回数')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'customer'
        verbose_name = '顧客'

    def __str__(self):
        return f'{self.last_name} {self.first_name}'


class CustomerOTP(models.Model):
    """ログイン用ワンタイムパスワード"""
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name='otps',
        verbose_name='顧客'
    )
    code = models.CharField(max_length=6, verbose_name='OTPコード')
    expires_at = models.DateTimeField(verbose_name='有効期限')
    is_used = models.BooleanField(default=False, verbose_name='使用済み')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'customer_otp'
        verbose_name = 'OTP'

    def __str__(self):
        return f'{self.customer} - {self.code}'


class CustomerAuth(models.Model):
    """顧客認証情報"""
    auth_id = models.BigAutoField(primary_key=True)
    customer = models.OneToOneField(
        Customer,
        on_delete=models.CASCADE,
        db_column='customer_id',
        related_name='auth',
        verbose_name='顧客'
    )
    login_email = models.EmailField(unique=True, verbose_name='ログインメール')
    password_hash = models.CharField(max_length=255, verbose_name='パスワードハッシュ')
    account_status_code = models.CharField(max_length=20, default='active', verbose_name='アカウント状態')
    activated_at = models.DateTimeField(null=True, blank=True, verbose_name='有効化日時')
    last_login_at = models.DateTimeField(null=True, blank=True, verbose_name='最終ログイン')

    class Meta:
        db_table = 'customer_auth'
        verbose_name = '顧客認証'

    def __str__(self):
        return self.login_email


class CustomerEmailVerification(models.Model):
    """メールアドレス確認トークン（本登録用）"""
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name='email_verifications',
        verbose_name='顧客',
    )
    token = models.UUIDField(default=uuid.uuid4, unique=True, verbose_name='トークン')
    expires_at = models.DateTimeField(verbose_name='有効期限')
    is_used = models.BooleanField(default=False, verbose_name='使用済み')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'customer_email_verification'
        verbose_name = 'メール確認トークン'

    def __str__(self):
        return f'{self.customer} - {self.token}'


class CustomerSubscription(models.Model):
    """顧客サブスクリプション契約"""
    subscription_id = models.BigAutoField(primary_key=True)
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        db_column='customer_id',
        related_name='subscriptions',
        verbose_name='顧客',
    )
    subscription_plan = models.ForeignKey(
        'masters.SubscriptionPlanMaster',
        on_delete=models.PROTECT,
        db_column='subscription_plan_id',
        related_name='customer_subscriptions',
        verbose_name='サブスクプラン',
    )
    remaining_minutes = models.IntegerField(verbose_name='残り利用分')
    activated_at = models.DateTimeField(verbose_name='契約開始日時')
    expires_at = models.DateTimeField(verbose_name='契約終了日時')
    status_code = models.CharField(max_length=20, default='active', verbose_name='契約状態')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'customer_subscription'
        verbose_name = '顧客サブスク契約'

    def __str__(self):
        return f'{self.customer} - {self.subscription_plan}'
