import json

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_http_methods

from apps.common.api_views import _public_author, _require_auth
from apps.common.enums import PUBLIC_VISIBLE_STATUSES, PublicationStatus
from apps.companies.models import Company
from apps.reviews.models import CompanyReview


@never_cache
@require_http_methods(["GET", "POST"])
@csrf_protect
def reviews_collection(request):
    if request.method == "GET":
        qs = CompanyReview.objects.filter(status__in=PUBLIC_VISIBLE_STATUSES).select_related("author", "company")
        company_id = request.GET.get("companyId")
        if company_id:
            qs = qs.filter(company_id=company_id)
        return JsonResponse({
            "reviews": [
                {
                    "id": str(rev.id),
                    "companyId": str(rev.company_id),
                    "companyName": rev.company.name,
                    "ratingOverall": rev.rating_overall,
                    "ratingWlb": rev.rating_wlb,
                    "ratingCulture": rev.rating_culture,
                    "ratingGrowth": rev.rating_growth,
                    "employmentStatus": rev.employment_status,
                    "jobRoleFamily": rev.job_role_family,
                    "tenureBand": rev.tenure_band,
                    "pros": rev.pros,
                    "cons": rev.cons,
                    "author": _public_author(rev.author, reveal_identity=rev.reveal_identity),
                    "status": rev.status,
                }
                for rev in qs[:50]
            ]
        })

    user = _require_auth(request)
    if not user or not user.is_alumni_qualified:
        return JsonResponse({"error": "Approved Alumni Contributor qualification required"}, status=403)
    try:
        body = json.loads(request.body)
        company = get_object_or_404(Company, pk=body["companyId"])
        rev = CompanyReview.objects.create(
            company=company,
            author=user,
            rating_overall=int(body["ratingOverall"]),
            rating_wlb=int(body["ratingWlb"]),
            rating_culture=int(body["ratingCulture"]),
            rating_growth=int(body["ratingGrowth"]),
            employment_status=body.get("employmentStatus", "CURRENT_EMPLOYEE"),
            job_role_family=body.get("jobRoleFamily", "SOFTWARE_ENGINEER"),
            tenure_band=body.get("tenureBand", "1-2 years"),
            pros=body["pros"].strip(),
            cons=(body.get("cons") or "").strip(),
            status=PublicationStatus.PENDING,
        )
        return JsonResponse({"id": str(rev.id), "status": rev.status}, status=201)
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=400)
