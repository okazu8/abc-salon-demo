from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('schedules', '0004_add_business_calendar'),
    ]

    operations = [
        migrations.CreateModel(
            name='StoreSettings',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('key', models.CharField(max_length=64, unique=True)),
                ('value', models.TextField()),
            ],
            options={'db_table': 'store_settings'},
        ),
    ]
