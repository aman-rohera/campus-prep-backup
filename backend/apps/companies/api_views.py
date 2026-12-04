import json

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import URLValidator
from django.db.models import Avg, Count, Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_http_methods

from apps.common.api_views import _public_author, _require_admin
from apps.common.enums import PUBLIC_VISIBLE_STATUSES
from apps.companies.models import Company
from apps.drives.models import CampusDrive
from apps.experiences.models import InterviewExperience
from apps.resources.models import PreparationResource
from apps.reviews.models import CompanyReview
from apps.users.models import AdminAuditLog


@never_cache
@require_GET
def list_companies(request):
    q = (request.GET.get("search") or "").strip()
    industry = (request.GET.get("industry") or "").strip()
    qs = Company.objects.annotate(
        drives_count=Count("campus_drives", filter=Q(campus_drives__status__in=PUBLIC_VISIBLE_STATUSES), distinct=True),
        avg_rating=Avg("company_reviews__overall_rating", filter=Q(company_reviews__status__in=PUBLIC_VISIBLE_STATUSES)),
    )
    if q:
        qs = qs.filter(Q(name__icontains=q) | Q(industry__icontains=q) | Q(overview__icontains=q))
    if industry and industry != "ALL":
        qs = qs.filter(industry=industry)
    return JsonResponse({
        "companies": [
            {
                "id": str(c.id),
                "name": c.name,
                "slug": c.slug,
                "industry": c.industry,
                "overview": c.overview,
                "websiteUrl": c.website,
                "logoUrl": c.logo_url,
                "headquarters": c.headquarters,
                "totalHistoricalDrives": c.drives_count,
                "alumniOverallRating": round(float(c.avg_rating), 2) if c.avg_rating else None,
            }
            for c in qs.order_by("name")
        ]
    })


@never_cache
@require_GET
def company_detail(request, slug):
    c = get_object_or_404(Company, slug=slug)
    drives = CampusDrive.objects.filter(company=c, status__in=PUBLIC_VISIBLE_STATUSES).prefetch_related(
        "job_roles__eligible_programmes",
        "job_roles__selection_process__selection_rounds",
    ).order_by("-recruitment_year", "drive_title")

    exps = InterviewExperience.objects.filter(
        status__in=PUBLIC_VISIBLE_STATUSES,
        job_role__campus_drive__company=c,
    ).select_related("author", "job_role__campus_drive").prefetch_related("round_details__selection_round")

    reviews = CompanyReview.objects.filter(company=c, status__in=PUBLIC_VISIBLE_STATUSES).select_related("author")
    resources = PreparationResource.objects.filter(
        status__in=PUBLIC_VISIBLE_STATUSES
    ).filter(Q(title__icontains=c.name) | Q(tags__icontains=c.name)).select_related("author")

    return JsonResponse({
        "company": {
            "id": str(c.id),
            "name": c.name,
            "slug": c.slug,
            "industry": c.industry,
            "overview": c.overview,
            "websiteUrl": c.website,
            "logoUrl": c.logo_url,
            "headquarters": c.headquarters,
            "totalHistoricalDrives": drives.count(),
        },
        "drives": [
            {
                "id": str(d.id),
                "recruitmentYear": d.recruitment_year,
                "driveTitle": d.drive_title,
                "lifecycleStatus": d.lifecycle_status,
                "eligibilitySummary": d.eligibility_summary,
                "jobRoles": [
                    {
                        "id": str(jr.id),
                        "title": jr.title,
                        "roleType": jr.role_type,
                        "totalCtc": str(jr.total_ctc) if jr.total_ctc is not None else None,
                        "baseSalary": str(jr.base_salary) if jr.base_salary is not None else None,
                        "monthlyStipend": str(jr.monthly_stipend) if jr.monthly_stipend is not None else None,
                        "jobLocation": jr.job_location,
                        "currency": jr.currency,
                        "eligibleProgrammes": [{"id": p.id, "code": p.code, "name": p.name} for p in jr.eligible_programmes.all()],
                        "eligibleGraduationYears": jr.eligible_graduation_years,
                        "selectionRounds": [
                            {
                                "id": str(r.id),
                                "roundNumber": r.round_number,
                                "roundType": r.round_type,
                                "title": r.name,
                                "roundName": r.name,
                                "difficulty": r.difficulty,
                                "description": r.description,
                            }
                            for r in jr.selection_process.selection_rounds.all().order_by("round_number")
                        ] if hasattr(jr, "selection_process") else [],
                    }
                    for jr in d.job_roles.all()
                ],
            }
            for d in drives
        ],
        "experiences": [
            {
                "id": str(e.id),
                "jobRoleId": str(e.job_role_id),
                "jobRoleTitle": e.job_role.title,
                "recruitmentYear": e.job_role.campus_drive.recruitment_year,
                "candidateOutcome": e.candidate_outcome,
                "overallFeedback": e.overall_feedback,
                "overallExperience": e.overall_feedback,
                "preparationAdvice": e.preparation_advice,
                "preparationTips": e.preparation_advice,
                "roundDetails": [],
                "author": _public_author(e.author, reveal_identity=e.reveal_identity),
            }
            for e in exps
        ],
        "reviews": [
            {
                "id": str(rev.id),
                "ratingOverall": rev.rating_overall,
                "ratingWlb": rev.rating_wlb,
                "ratingCulture": rev.rating_culture,
                "ratingGrowth": rev.rating_growth,
                "jobRoleFamily": rev.job_role_family,
                "tenureBand": rev.tenure_band,
                "pros": rev.pros,
                "cons": rev.cons,
                "author": _public_author(rev.author, reveal_identity=rev.reveal_identity),
            }
            for rev in reviews
        ],
        "resources": [
            {
                "id": str(r.id),
                "title": r.title,
                "url": r.url,
                "topic": r.resource_type,
                "description": r.content,
                "author": _public_author(r.author, reveal_identity=r.reveal_identity),
            }
            for r in resources
        ],
    })


def _validate_company_payload(body, *, instance=None):
    errors = {}
    name = (body.get("name") or "").strip() if isinstance(body, dict) else ""
    industry = (body.get("industry") or "").strip() if isinstance(body, dict) else ""
    website = (body.get("website") or body.get("websiteUrl") or "").strip() if isinstance(body, dict) else ""
    logo_url = (body.get("logoUrl") or body.get("logo_url") or "").strip() if isinstance(body, dict) else ""
    headquarters = (body.get("headquarters") or "").strip() if isinstance(body, dict) else ""
    overview = (body.get("overview") or "").strip() if isinstance(body, dict) else ""
    is_verified = bool(body.get("isVerified", True)) if isinstance(body, dict) else True

    if not name:
        errors["name"] = "Company name is required."
    else:
        dup_qs = Company.objects.filter(name__iexact=name)
        if instance:
            dup_qs = dup_qs.exclude(pk=instance.pk)
        if dup_qs.exists():
            errors["name"] = "A company with this name already exists."

    if not industry:
        errors["industry"] = "Industry is required."

    url_validator = URLValidator()
    if website:
        try:
            url_validator(website)
        except DjangoValidationError:
            errors["website"] = "Enter a valid URL (e.g. https://example.com)."
    if logo_url:
        try:
            url_validator(logo_url)
        except DjangoValidationError:
            errors["logoUrl"] = "Enter a valid logo URL."

    raw_slug = (body.get("slug") or "").strip().lower() if isinstance(body, dict) else ""
    slug = slugify(raw_slug or name)
    if slug:
        slug_qs = Company.objects.filter(slug=slug)
        if instance:
            slug_qs = slug_qs.exclude(pk=instance.pk)
        if slug_qs.exists():
            slug = f"{slug}-{Company.objects.count() + 1}"

    return errors, {
        "name": name,
        "slug": slug,
        "industry": industry,
        "website": website,
        "logo_url": logo_url,
        "headquarters": headquarters,
        "overview": overview,
        "is_verified": is_verified,
    }


def _serialize_admin_company(c):
    return {
        "id": str(c.id),
        "name": c.name,
        "slug": c.slug,
        "industry": c.industry,
        "website": c.website,
        "logoUrl": c.logo_url,
        "headquarters": c.headquarters,
        "overview": c.overview,
        "isVerified": c.is_verified,
        "drivesCount": getattr(c, "drives_count", c.campus_drives.count()),
        "createdAt": c.created_at.isoformat() if c.created_at else None,
    }


@never_cache
@require_http_methods(["GET", "POST"])
@csrf_protect
def admin_companies_collection(request):
    admin_user = _require_admin(request)
    if not admin_user:
        return JsonResponse({"error": "Administrator privileges required"}, status=403)

    if request.method == "GET":
        qs = Company.objects.annotate(drives_count=Count("campus_drives", distinct=True)).order_by("name")
        q = (request.GET.get("q") or "").strip()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(industry__icontains=q) | Q(headquarters__icontains=q))
        industry = (request.GET.get("industry") or "").strip()
        if industry and industry != "ALL":
            qs = qs.filter(industry=industry)
        verified = (request.GET.get("verified") or "").strip()
        if verified == "VERIFIED":
            qs = qs.filter(is_verified=True)
        elif verified == "UNVERIFIED":
            qs = qs.filter(is_verified=False)

        all_items = list(qs)
        page = max(1, int(request.GET.get("page", 1)))
        page_size = min(50, max(1, int(request.GET.get("pageSize", 15))))
        total = len(all_items)
        start = (page - 1) * page_size
        return JsonResponse({
            "total": total,
            "page": page,
            "pageSize": page_size,
            "totalPages": max(1, (total + page_size - 1) // page_size),
            "companies": [_serialize_admin_company(c) for c in all_items[start : start + page_size]],
        })

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON payload."}, status=400)

    errors, cleaned = _validate_company_payload(body)
    if errors:
        return JsonResponse({"error": "Validation failed.", "errors": errors}, status=400)

    comp = Company.objects.create(**cleaned)
    AdminAuditLog.objects.create(
        actor=admin_user,
        action="CREATE_COMPANY",
        target_type="Company",
        target_id=str(comp.pk),
        details={"name": comp.name, "slug": comp.slug},
    )
    return JsonResponse({"company": _serialize_admin_company(comp)}, status=201)


@never_cache
@require_http_methods(["GET", "PATCH", "DELETE"])
@csrf_protect
def admin_company_detail(request, company_id):
    admin_user = _require_admin(request)
    if not admin_user:
        return JsonResponse({"error": "Administrator privileges required"}, status=403)

    comp = get_object_or_404(Company, pk=company_id)
    if request.method == "GET":
        drives = comp.campus_drives.order_by("-recruitment_year")
        return JsonResponse({
            "company": _serialize_admin_company(comp),
            "drives": [
                {"id": str(d.id), "recruitmentYear": d.recruitment_year, "driveTitle": d.drive_title, "lifecycleStatus": d.lifecycle_status}
                for d in drives
            ],
        })

    if request.method == "DELETE":
        if comp.campus_drives.exists():
            return JsonResponse({"error": "Cannot delete company with existing Campus Drives."}, status=409)
        name = comp.name
        comp.delete()
        AdminAuditLog.objects.create(
            actor=admin_user,
            action="DELETE_COMPANY",
            target_type="Company",
            target_id=str(company_id),
            details={"name": name},
        )
        return JsonResponse({"deleted": True})

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON payload."}, status=400)

    errors, cleaned = _validate_company_payload(body, instance=comp)
    if errors:
        return JsonResponse({"error": "Validation failed.", "errors": errors}, status=400)

    for k, v in cleaned.items():
        setattr(comp, k, v)
    comp.save()
    AdminAuditLog.objects.create(
        actor=admin_user,
        action="UPDATE_COMPANY",
        target_type="Company",
        target_id=str(comp.pk),
        details={"name": comp.name, "slug": comp.slug},
    )
    return JsonResponse({"company": _serialize_admin_company(comp)})
