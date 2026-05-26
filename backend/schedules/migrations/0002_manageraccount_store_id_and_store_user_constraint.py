from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('schedules', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='manageraccount',
            name='store_id',
            field=models.CharField(default='STORE-001', max_length=50, verbose_name='店舗ID'),
        ),
        migrations.AlterField(
            model_name='manageraccount',
            name='login_id',
            field=models.CharField(max_length=50, verbose_name='ログインID'),
        ),
        migrations.AddConstraint(
            model_name='manageraccount',
            constraint=models.UniqueConstraint(fields=('store_id', 'login_id'), name='uniq_manager_store_user'),
        ),
    ]
