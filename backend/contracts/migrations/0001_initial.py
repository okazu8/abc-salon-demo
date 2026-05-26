from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('customers', '0003_customersubscription'),
        ('masters', '0005_storestaffaccount'),
    ]

    operations = [
        migrations.CreateModel(
            name='SubscriptionContract',
            fields=[
                ('subscription_contract_id', models.BigAutoField(primary_key=True, serialize=False)),
                ('contract_status_code', models.CharField(
                    default='active', help_text='active / paused / cancelled',
                    max_length=20, verbose_name='契約状態'
                )),
                ('current_period_started_at', models.DateTimeField(verbose_name='現在期間開始日')),
                ('current_period_end_at', models.DateTimeField(verbose_name='現在期間終了日')),
                ('updated_at', models.DateTimeField(auto_now=True, verbose_name='更新日時')),
                ('customer', models.OneToOneField(
                    db_column='customer_id',
                    on_delete=django.db.models.deletion.PROTECT,
                    related_name='subscription_contract',
                    to='customers.customer',
                    verbose_name='顧客',
                )),
                ('subscription_plan', models.ForeignKey(
                    db_column='subscription_plan_id',
                    on_delete=django.db.models.deletion.PROTECT,
                    to='masters.subscriptionplanmaster',
                    verbose_name='プラン',
                )),
            ],
            options={
                'verbose_name': 'サブスク契約',
                'db_table': 'subscription_contract',
            },
        ),
        migrations.CreateModel(
            name='SubscriptionContractHistory',
            fields=[
                ('history_id', models.BigAutoField(primary_key=True, serialize=False)),
                ('event_type', models.CharField(
                    choices=[
                        ('started',    '契約開始'),
                        ('renewed',    '自動更新'),
                        ('upgraded',   'プラン変更（アップグレード）'),
                        ('downgraded', 'プラン変更（ダウングレード）'),
                        ('paused',     '一時停止'),
                        ('resumed',    '再開'),
                        ('cancelled',  '解約'),
                    ],
                    max_length=20,
                    verbose_name='イベント種別',
                )),
                ('contract_status_code', models.CharField(max_length=20, verbose_name='イベント後の契約状態')),
                ('period_started_at', models.DateTimeField(verbose_name='期間開始日')),
                ('period_end_at', models.DateTimeField(verbose_name='期間終了日')),
                ('note', models.TextField(blank=True, verbose_name='備考')),
                ('created_at', models.DateTimeField(auto_now_add=True, verbose_name='記録日時')),
                ('contract', models.ForeignKey(
                    db_column='subscription_contract_id',
                    on_delete=django.db.models.deletion.PROTECT,
                    related_name='histories',
                    to='contracts.subscriptioncontract',
                    verbose_name='契約',
                )),
                ('customer', models.ForeignKey(
                    db_column='customer_id',
                    on_delete=django.db.models.deletion.PROTECT,
                    to='customers.customer',
                    verbose_name='顧客',
                )),
                ('subscription_plan', models.ForeignKey(
                    db_column='subscription_plan_id',
                    on_delete=django.db.models.deletion.PROTECT,
                    to='masters.subscriptionplanmaster',
                    verbose_name='プラン',
                )),
            ],
            options={
                'verbose_name': 'サブスク契約履歴',
                'db_table': 'subscription_contract_history',
                'ordering': ['-created_at'],
            },
        ),
    ]
