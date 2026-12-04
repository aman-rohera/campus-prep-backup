import json

from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from apps.workspace.models import Bookmark, PreparationTask


def _require_auth(request):
    u = request.user
    if not u.is_authenticated or not u.is_active or u.is_banned:
        return None
    return u


@never_cache
@require_GET
def workspace_overview(request):
    user = _require_auth(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)
    tasks = PreparationTask.objects.filter(user=user).order_by("is_completed", "due_date", "-created_at")
    bookmarks = Bookmark.objects.filter(user=user).order_by("-created_at")
    return JsonResponse({
        "tasks": [
            {
                "id": str(t.id),
                "title": t.title,
                "isCompleted": t.is_completed,
                "targetDate": t.due_date.isoformat() if t.due_date else None,
                "companyName": None,
            }
            for t in tasks
        ],
        "bookmarks": [
            {
                "id": str(b.id),
                "contentType": b.content_type,
                "objectId": str(b.object_id),
                "title": b.title,
                "subtitle": b.subtitle,
                "link": b.link,
                "createdAt": b.created_at.isoformat(),
                "userId": str(user.pk),
            }
            for b in bookmarks
        ],
    })


@never_cache
@require_POST
@csrf_protect
def workspace_create_task(request):
    user = _require_auth(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)
    try:
        body = json.loads(request.body)
        task = PreparationTask.objects.create(
            user=user,
            title=body["title"].strip(),
            due_date=body.get("targetDate") or None,
        )
        return JsonResponse({
            "id": str(task.id),
            "title": task.title,
            "isCompleted": task.is_completed,
            "targetDate": task.due_date.isoformat() if task.due_date else None,
            "companyName": None,
        }, status=201)
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=400)


@never_cache
@require_http_methods(["PATCH", "DELETE"])
@csrf_protect
def workspace_task_detail(request, task_id):
    user = _require_auth(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)
    task = get_object_or_404(PreparationTask, pk=task_id, user=user)
    if request.method == "DELETE":
        task.delete()
        return JsonResponse({"deleted": True})
    task.is_completed = not task.is_completed
    task.save(update_fields=["is_completed"])
    return JsonResponse({"id": str(task.id), "isCompleted": task.is_completed})


@never_cache
@require_POST
@csrf_protect
def workspace_toggle_bookmark(request):
    user = _require_auth(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)
    try:
        body = json.loads(request.body)
        ct = body["contentType"]
        obj_id = int(body["objectId"])
        existing = Bookmark.objects.filter(user=user, content_type=ct, object_id=obj_id).first()
        if existing:
            existing.delete()
            return JsonResponse({"bookmarked": False})
        Bookmark.objects.create(
            user=user,
            content_type=ct,
            object_id=obj_id,
            title=body.get("title", ""),
            subtitle=body.get("subtitle", ""),
            link=body.get("link", ""),
        )
        return JsonResponse({"bookmarked": True})
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=400)
