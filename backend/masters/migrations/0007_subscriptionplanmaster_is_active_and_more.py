from django.db import migrations, models
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ('masters', '0006_subscriptionplanmaster_treatment_type_code_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='subscriptionplanmaster',
            name='is_active',
            field=models.BooleanField(default=True, verbose_name='有効'),
        ),
        migrations.AddField(
            model_name='subscriptionplanmaster',
            name='created_at',
            field=models.DateTimeField(auto_now_add=True, default=django.utils.timezone.now),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='subscriptionplanmaster',
            name='updated_at',
            field=models.DateTimeField(auto_now=True),
        ),
    ]
