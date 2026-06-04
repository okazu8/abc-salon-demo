from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('schedules', '0003_alter_manageraccount_store_id'),
    ]

    operations = [
        migrations.CreateModel(
            name='StoreBusinessHours',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('day_of_week', models.IntegerField(
                    choices=[(0,'月曜日'),(1,'火曜日'),(2,'水曜日'),(3,'木曜日'),(4,'金曜日'),(5,'土曜日'),(6,'日曜日')],
                    unique=True, verbose_name='曜日',
                )),
                ('is_open', models.BooleanField(default=True, verbose_name='営業日')),
                ('open_time', models.TimeField(blank=True, null=True, verbose_name='開始時刻')),
                ('close_time', models.TimeField(blank=True, null=True, verbose_name='終了時刻')),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'db_table': 'store_business_hours', 'verbose_name': '曜日別営業時間', 'ordering': ['day_of_week']},
        ),
        migrations.CreateModel(
            name='MonthlyBusinessCalendar',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('calendar_date', models.DateField(unique=True, verbose_name='日付')),
                ('is_open', models.BooleanField(default=True, verbose_name='営業日')),
                ('open_time', models.TimeField(blank=True, null=True, verbose_name='開始時刻')),
                ('close_time', models.TimeField(blank=True, null=True, verbose_name='終了時刻')),
                ('is_holiday', models.BooleanField(default=False, verbose_name='祝日')),
                ('holiday_name', models.CharField(blank=True, max_length=100, verbose_name='祝日名')),
                ('confirmed', models.BooleanField(default=False, verbose_name='確定済み')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={'db_table': 'monthly_business_calendar', 'verbose_name': '月別営業カレンダー', 'ordering': ['calendar_date']},
        ),
    ]
