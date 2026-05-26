from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('masters', '0005_storestaffaccount'),
    ]

    operations = [
        migrations.AddField(
            model_name='subscriptionplanmaster',
            name='treatment_type_code',
            field=models.CharField(default='body', max_length=20, verbose_name='施術種別'),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='subscriptionplanmaster',
            name='description',
            field=models.TextField(default='', verbose_name='プラン説明'),
            preserve_default=False,
        ),
    ]
