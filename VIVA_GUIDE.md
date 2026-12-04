# VIVA_GUIDE.md — CampusPrep (IT643)

## 1. Five Primary Business Rules & Code Locations
1. **Institutional Verification Barrier:** `backend/apps/users/google_auth.py:23` (`hd == settings.INSTITUTION_DOMAIN` and `email_verified is True`).
2. **Recruitment Contribution Eligibility:** `backend/apps/experiences/eligibility.py:1-42` (`check_recruitment_contribution_eligibility`) called by `backend/apps/common/api_views.py:276`.
3. **Selection Round Sequence Continuity:** `backend/apps/drives/models.py:184` (`SelectionRound` `1..N` + `unique_together = ('selection_process', 'round_number')`) and `admin_round_detail` atomic swap/renumbering.
4. **Moderation Visibility Guard:** `PUBLIC_VISIBLE_STATUSES` (`APPROVED`, `REPORTED`) in `backend/apps/common/enums.py`, plus `admin_moderate_item` anti-self-approval check (`owner_id == admin_user.pk` → `403`).
5. **Identity Whitelist Isolation:** `_public_author` in `backend/apps/common/api_views.py:21` exposes only `stablePseudonym` (`User.username`) and `affiliationLabel` unless `reveal_identity=True` with confirmed `first_name` and `last_name`.

## 2. Three Design Decisions & Trade-offs
1. **Role-Specific `SelectionProcess`:** Moved from `CampusDrive` to `JobRole` (`drives/models.py:177`) so different roles in one drive can have distinct rounds and eligibility. *Trade-off:* One extra join per role, but zero mixed-role hacks.
2. **Centralized Eligibility Service:** `check_recruitment_contribution_eligibility` (`experiences/eligibility.py:1`) prevents frontend-only bypasses. *Trade-off:* All callers must pass `participation_confirmed`.
3. **Atomic One-Time Name Correction:** `update_user_name_once` (`users/services.py:34`) uses `filter(pk=..., name_updated_at__isnull=True).update(...)` inside `transaction.atomic()` to prevent race conditions.

## 3. Architecture Boundary & Test Doubles
- `google_auth.py:20` isolates `verify_oauth2_token` from core user provisioning.
- Tests patch `verify_oauth2_token` (`test_google_auth.py`, `test_user_profile.py:68`) so domain rules run deterministically without live Google network calls.

## 4. Regression Bug: `website_url` & Company Dropdown
- `Company` uses `website` (not `website_url`). Fixed in `api_views.py` and covered by `backend/tests/test_admin_company_management.py:10` and `backend/tests/test_recruitment_workflow_e2e.py:11`.

## 5. Likely Viva Questions
- **Q:** *How do you prevent a Placement Cell Admin from banning a Super Admin?* **A:** `admin_toggle_ban_v2` checks `target.is_superuser and not admin_user.is_superuser` → `403`, and `target.pk == admin_user.pk` → `403`.
- **Q:** *Why is `ModerationDashboard.test.tsx` considered weak?* **A:** It only asserts initial render text (`URGENT RISK`) and does not test `Approve`/`Reject` state transitions.
