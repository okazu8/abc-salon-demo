from django.db import models
from reservations.models import Reservation
from masters.models import StaffMaster


class TreatmentRecord(models.Model):
    """施術記録"""
    treatment_record_id = models.BigAutoField(primary_key=True)
    reservation = models.OneToOneField(
        Reservation,
        on_delete=models.PROTECT,
        db_column='reservation_id',
        related_name='treatment_record',
        verbose_name='予約'
    )
    performed_start_at = models.DateTimeField(verbose_name='施術開始')
    performed_end_at = models.DateTimeField(verbose_name='施術終了')
    actual_staff = models.ForeignKey(
        StaffMaster,
        on_delete=models.PROTECT,
        db_column='actual_staff_id',
        verbose_name='担当スタッフ'
    )
    payment_status_code = models.CharField(max_length=20, verbose_name='支払状態')
    treatment_status_code = models.CharField(max_length=20, verbose_name='施術状態')

    class Meta:
        db_table = 'treatment_record'
        verbose_name = '施術記録'

    def __str__(self):
        return f'{self.reservation_id} - {self.performed_start_at}'


class Payment(models.Model):
    """支払"""
    payment_id = models.BigAutoField(primary_key=True)
    reservation = models.ForeignKey(
        Reservation,
        on_delete=models.PROTECT,
        db_column='reservation_id',
        related_name='payments',
        verbose_name='予約'
    )
    billed_amount = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='請求額')
    paid_amount = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='支払額')
    payment_method_code = models.CharField(max_length=20, verbose_name='支払方法')
    payment_status_code = models.CharField(max_length=20, verbose_name='支払状態')

    class Meta:
        db_table = 'payment'
        verbose_name = '支払'

    def __str__(self):
        return f'{self.reservation_id} - ¥{self.paid_amount}'
