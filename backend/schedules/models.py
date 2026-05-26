import hashlib
from django.db import models
from masters.models import StaffMaster


class ManagerAccount(models.Model):
    """マネージャーアカウント"""
    manager_account_id = models.BigAutoField(primary_key=True)
    store_id = models.CharField(max_length=50, verbose_name='店舗ID')
    login_id = models.CharField(max_length=50, verbose_name='ログインID')
    display_name = models.CharField(max_length=100, verbose_name='表示名')
    password_hash = models.CharField(max_length=255, verbose_name='パスワードハッシュ')
    active_flag = models.BooleanField(default=True, verbose_name='有効フラグ')
    last_login_at = models.DateTimeField(null=True, blank=True, verbose_name='最終ログイン')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'manager_account'
        verbose_name = 'マネージャーアカウント'
        constraints = [
            models.UniqueConstraint(fields=['store_id', 'login_id'], name='uniq_manager_store_user'),
        ]

    def __str__(self):
        return f'{self.display_name} ({self.store_id} / {self.login_id})'

    @staticmethod
    def make_password_hash(password: str) -> str:
        return hashlib.sha256(password.encode()).hexdigest()


class ShiftRequest(models.Model):
    """社員が申請したシフト"""
    REQUEST_STATUS_CHOICES = [
        ('submitted', '申請中'),
        ('approved', '承認済み'),
        ('rejected', '却下'),
    ]

    request_id = models.BigAutoField(primary_key=True)
    staff = models.ForeignKey(StaffMaster, on_delete=models.CASCADE, related_name='shift_requests', verbose_name='スタッフ')
    requested_date = models.DateField(verbose_name='申請日')
    start_time = models.TimeField(verbose_name='開始時刻')
    end_time = models.TimeField(verbose_name='終了時刻')
    request_status_code = models.CharField(max_length=20, choices=REQUEST_STATUS_CHOICES, default='submitted', verbose_name='申請ステータス')
    note = models.TextField(blank=True, verbose_name='申請メモ')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'shift_request'
        verbose_name = 'シフト申請'
        ordering = ['requested_date', 'start_time', 'staff_id']

    def __str__(self):
        return f'{self.staff} - {self.requested_date}'


class ShiftSchedule(models.Model):
    """マネージャーが確定するシフト"""
    SCHEDULE_STATUS_CHOICES = [
        ('confirmed', '確定'),
        ('draft', '下書き'),
    ]

    schedule_id = models.BigAutoField(primary_key=True)
    staff = models.ForeignKey(StaffMaster, on_delete=models.CASCADE, related_name='shift_schedules', verbose_name='スタッフ')
    request = models.ForeignKey(
        ShiftRequest,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='confirmed_schedules',
        verbose_name='元申請',
    )
    confirmed_by = models.ForeignKey(
        ManagerAccount,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='confirmed_schedules',
        verbose_name='確定者',
    )
    shift_date = models.DateField(verbose_name='シフト日')
    start_time = models.TimeField(verbose_name='開始時刻')
    end_time = models.TimeField(verbose_name='終了時刻')
    break_start_time = models.TimeField(null=True, blank=True, verbose_name='休憩開始')
    break_end_time = models.TimeField(null=True, blank=True, verbose_name='休憩終了')
    schedule_status_code = models.CharField(max_length=20, choices=SCHEDULE_STATUS_CHOICES, default='confirmed', verbose_name='シフトステータス')
    note = models.TextField(blank=True, verbose_name='備考')
    confirmed_at = models.DateTimeField(null=True, blank=True, verbose_name='確定日時')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'shift_schedule'
        verbose_name = 'シフト確定'
        ordering = ['shift_date', 'start_time', 'staff_id']
        constraints = [
            models.UniqueConstraint(fields=['staff', 'shift_date'], name='uniq_shift_schedule_staff_date'),
        ]

    def __str__(self):
        return f'{self.staff} - {self.shift_date}'
