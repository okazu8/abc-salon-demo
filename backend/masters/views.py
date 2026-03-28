from django.http import JsonResponse
from .models import PlanMaster


def plan_list_by_type(request):
    """treatment_type_codeごとにグループ化したアクティブなプラン一覧を返す"""
    plans = (
        PlanMaster.objects
        .filter(is_active=True)
        .order_by('treatment_type_code', 'duration_minute')
    )

    treatment_labels = dict(PlanMaster.TREATMENT_TYPE_CHOICES)

    grouped = {}
    for plan in plans:
        code = plan.treatment_type_code
        if code not in grouped:
            grouped[code] = {
                'treatment_type_code': code,
                'treatment_type_label': treatment_labels.get(code, code),
                'plans': [],
            }
        grouped[code]['plans'].append({
            'plan_id': plan.plan_id,
            'plan_name': plan.plan_name,
            'duration_minute': plan.duration_minute,
            'normal_price': int(plan.normal_price),
            'first_visit_price': int(plan.first_visit_price),
            'subscriber_price': int(plan.subscriber_price),
            'is_recommended': plan.is_recommended,
        })

    return JsonResponse({'groups': list(grouped.values())})
