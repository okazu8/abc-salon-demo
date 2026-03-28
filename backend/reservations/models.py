from django.db import models
from customers.models import Customer
from masters.models import PlanMaster, StaffMaster, OptionMaster


class Reservation(models.Model):
    """予約"""
    reservation_id = models.BigAutoField(primary_key=True)
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        db_column='customer_id',
        verbose_name='顧客'
    )
    reservation_datetime_start = models.DateTimeField(verbose_name='予約開始')
    reservation_datetime_end = models.DateTimeField(verbose_name='予約終了')
    plan = models.ForeignKey(
        PlanMaster,
        on_delete=models.PROTECT,
        db_column='plan_id',
        verbose_name='プラン'
    )
    nominated_staff = models.ForeignKey(
        StaffMaster,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='nominated_reservations',
        db_column='nominated_staff_id',
        verbose_name='指名スタッフ'
    )
    assigned_staff = models.ForeignKey(
        StaffMaster,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_reservations',
        db_column='assigned_staff_id',
        verbose_name='担当スタッフ'
    )
    reservation_status_code = models.CharField(max_length=20, verbose_name='予約状態')
    visit_type_code = models.CharField(max_length=20, verbose_name='来店区分')

    class Meta:
        db_table = 'reservation'
        verbose_name = '予約'

    def __str__(self):
        return f'{self.reservation_datetime_start} - {self.customer}'


class ReservationOptionLine(models.Model):
    """予約オプション明細"""
    reservation_option_line_id = models.BigAutoField(primary_key=True)
    reservation = models.ForeignKey(
        Reservation,
        on_delete=models.CASCADE,
        db_column='reservation_id',
        related_name='option_lines',
        verbose_name='予約'
    )
    option = models.ForeignKey(
        OptionMaster,
        on_delete=models.PROTECT,
        db_column='option_id',
        verbose_name='オプション'
    )
    option_name_snapshot = models.CharField(max_length=100, verbose_name='オプション名（スナップショット）')
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, verbose_name='単価')

    class Meta:
        db_table = 'reservation_option_line'
        verbose_name = '予約オプション明細'

    def __str__(self):
        return f'{self.reservation_id} - {self.option_name_snapshot}'
