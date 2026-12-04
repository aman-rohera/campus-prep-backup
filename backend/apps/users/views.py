import json

from django.contrib.auth import login, logout
from django.core.exceptions import PermissionDenied, ValidationError
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_GET, require_http_methods, require_POST
from google.auth.exceptions import GoogleAuthError, TransportError

from .google_auth import authenticate_google
from .models import User
from .services import admin_correct_user_name, update_user_name_once


def _serialize_private_profile(user):
    roles = [
        (user.is_superuser or user.is_administrator, "ADMINISTRATOR"),
        (user.is_staff or user.is_moderator, "MODERATOR"),
        (user.is_alumni_qualified, "ALUMNI_CONTRIBUTOR"),
        (user.is_verified_contributor, "VERIFIED_CONTRIBUTOR"),
    ]
    return dict(
        id=str(user.pk),
        email=user.email,
        stablePseudonym=user.username,
        firstName=user.first_name or "",
        lastName=user.last_name or "",
        fullName=f"{user.first_name} {user.last_name}".strip(),
        studentId=user.student_id,
        batchYear=user.batch_year,
        affiliationLabel="Dhirubhai Ambani University (DAU)" if user.is_verified_contributor else "Unverified",
        role=next((role for enabled, role in roles if enabled), "REGISTERED_USER"),
        is_verified_contributor=user.is_verified_contributor,
        isAlumniQualified=user.is_alumni_qualified,
        isModerator=bool(user.is_moderator or user.is_staff),
        isAdministrator=bool(user.is_administrator or user.is_superuser),
        nameUpdatedAt=user.name_updated_at.isoformat() if user.name_updated_at else None,
        canEditName=user.name_updated_at is None,
    )


def session_response(request):
    user = request.user
    profile = None
    if user.is_authenticated and user.google_sub:
        if user.is_banned or not user.is_active:
            logout(request)
        else:
            profile = _serialize_private_profile(user)
    return JsonResponse({"user": profile, "csrfToken": get_token(request)})


@never_cache
@require_GET
def current_user(request):
    return session_response(request)


@never_cache
@require_POST
@csrf_protect
def google_login(request):
    try:
        body = json.loads(request.body)
        credential = body.get("credential") if isinstance(body, dict) else None
        if not isinstance(credential, str) or not credential or len(credential) > 16384:
            raise ValueError
        user = authenticate_google(credential)
    except (TransportError, RuntimeError):
        return JsonResponse({"error": "Sign-in unavailable"}, status=503)
    except (ValueError, GoogleAuthError, PermissionDenied):
        return JsonResponse({"error": "DAU sign-in denied"}, status=403)
    login(request, user)
    return session_response(request)


@never_cache
@require_POST
@csrf_protect
def sign_out(request):
    logout(request)
    return session_response(request)


@never_cache
@require_http_methods(["GET", "PATCH"])
@csrf_protect
def profile_detail(request):
    user = request.user
    if not user.is_authenticated or not user.google_sub or user.is_banned or not user.is_active:
        return JsonResponse({"error": "Authentication required"}, status=401)
    if request.method == "GET":
        return JsonResponse({"user": _serialize_private_profile(user)})
    try:
        body = json.loads(request.body)
        if not isinstance(body, dict):
            raise ValidationError("Invalid JSON payload.")
        first_name = body.get("firstName", body.get("first_name"))
        last_name = body.get("lastName", body.get("last_name"))
        updated_user = update_user_name_once(user, first_name, last_name)
    except (json.JSONDecodeError, ValidationError) as exc:
        msg = exc.messages[0] if hasattr(exc, "messages") and exc.messages else str(exc)
        return JsonResponse({"error": msg}, status=400)
    except PermissionDenied as exc:
        return JsonResponse({"error": str(exc)}, status=403)
    return JsonResponse({"user": _serialize_private_profile(updated_user)})


@never_cache
@require_http_methods(["PATCH"])
@csrf_protect
def admin_correct_name(request, user_id):
    if not request.user.is_authenticated:
        return JsonResponse({"error": "Authentication required"}, status=401)
    if not (request.user.is_administrator or request.user.is_superuser):
        return JsonResponse({"error": "Administrator privileges required"}, status=403)
    target_user = get_object_or_404(User, pk=user_id)
    try:
        body = json.loads(request.body)
        if not isinstance(body, dict):
            raise ValidationError("Invalid JSON payload.")
        first_name = body.get("firstName", body.get("first_name"))
        last_name = body.get("lastName", body.get("last_name"))
        reason = body.get("reason", "")
        updated_user = admin_correct_user_name(request.user, target_user, first_name, last_name, reason)
    except (json.JSONDecodeError, ValidationError) as exc:
        msg = exc.messages[0] if hasattr(exc, "messages") and exc.messages else str(exc)
        return JsonResponse({"error": msg}, status=400)
    except PermissionDenied as exc:
        return JsonResponse({"error": str(exc)}, status=403)
    return JsonResponse({"user": _serialize_private_profile(updated_user)})
