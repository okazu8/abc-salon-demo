import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('schedules', '0005_add_store_settings'),
        ('masters', '0004_planmaster_is_recommended'),
    ]

    operations = [
        migrations.CreateModel(
            name='StaffWorkingHours',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('day_of_week', models.IntegerField(
                    choices=[(0,'月曜日'),(1,'火曜日'),(2,'水曜日'),(3,'木曜日'),(4,'金曜日'),(5,'土曜日'),(6,'日曜日')],
                    verbose_name='曜日',
                )),
                ('is_working', models.BooleanField(default=True, verbose_name='稼働')),
                ('start_time', models.TimeField(blank=True, null=True, verbose_name='開始時刻')),
                ('end_time', models.TimeField(blank=True, null=True, verbose_name='終了時刻')),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('staff', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='working_hours',
                    to='masters.staffmaster',
                    verbose_name='スタッフ',
                )),
            ],
            options={'db_table': 'staff_working_hours', 'verbose_name': 'スタッフ別曜日稼働時間', 'ordering': ['staff', 'day_of_week']},
        ),
        migrations.AddConstraint(
            model_name='StaffWorkingHours',
            constraint=models.UniqueConstraint(fields=['staff', 'day_of_week'], name='uniq_staff_working_hours'),
        ),
    ]
