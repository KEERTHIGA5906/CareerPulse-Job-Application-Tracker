from datetime import date, datetime, timedelta


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"


def test_registration_login_and_me(client):
    # Register
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Jane Doe",
            "email": "jane.doe@example.com",
            "password": "StrongPassword1",
        },
    )
    assert reg.status_code == 201
    reg_data = reg.get_json()
    assert "token" in reg_data
    assert "password_hash" not in reg_data["user"]

    # Duplicate email fails
    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Jane Duplicate",
            "email": "jane.doe@example.com",
            "password": "StrongPassword1",
        },
    )
    assert dup.status_code == 409

    # Login
    login = client.post(
        "/api/auth/login",
        json={"email": "jane.doe@example.com", "password": "StrongPassword1"},
    )
    assert login.status_code == 200
    token = login.get_json()["token"]

    # Me
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.get_json()["user"]["email"] == "jane.doe@example.com"


def test_unauthorized_access_blocked(client):
    for path in ("/api/applications", "/api/dashboard", "/api/interviews", "/api/analytics", "/api/profile"):
        res = client.get(path)
        assert res.status_code == 401


def test_invalid_inputs_rejected(client, auth_headers):
    bad_reg = client.post(
        "/api/auth/register",
        json={"full_name": "A", "email": "not-an-email", "password": "123"},
    )
    assert bad_reg.status_code == 400

    bad_app = client.post(
        "/api/applications",
        headers=auth_headers,
        json={"company_name": "", "job_title": "Engineer", "status": "InvalidStatus"},
    )
    assert bad_app.status_code == 400


def test_application_crud_filter_sort_and_isolation(client, auth_headers):
    # Create two applications
    res1 = client.post(
        "/api/applications",
        headers=auth_headers,
        json={
            "company_name": "Alpha Corp",
            "job_title": "Backend Engineer",
            "job_location": "New York, NY",
            "employment_type": "Full-time",
            "work_mode": "Hybrid",
            "salary_range": "$150k - $180k",
            "application_date": date.today().isoformat(),
            "application_deadline": (date.today() + timedelta(days=5)).isoformat(),
            "status": "Applied",
            "recruiter_email": "hr@alphacorp.com",
        },
    )
    assert res1.status_code == 201
    app1_id = res1.get_json()["application"]["id"]

    res2 = client.post(
        "/api/applications",
        headers=auth_headers,
        json={
            "company_name": "Zeta Labs",
            "job_title": "Frontend Developer",
            "job_location": "Remote",
            "employment_type": "Internship",
            "work_mode": "Remote",
            "application_date": (date.today() - timedelta(days=3)).isoformat(),
            "status": "Offer",
        },
    )
    assert res2.status_code == 201

    # Search & Filter
    search_res = client.get("/api/applications?search=Alpha", headers=auth_headers)
    assert search_res.status_code == 200
    assert search_res.get_json()["pagination"]["total"] == 1

    filter_res = client.get("/api/applications?employment_type=Internship&work_mode=Remote", headers=auth_headers)
    assert filter_res.status_code == 200
    assert filter_res.get_json()["applications"][0]["company_name"] == "Zeta Labs"

    # Sort alphabetically
    sort_res = client.get("/api/applications?sort_by=company_name&sort_dir=asc", headers=auth_headers)
    names = [a["company_name"] for a in sort_res.get_json()["applications"]]
    assert names == ["Alpha Corp", "Zeta Labs"]

    # Update status via PATCH
    patch_res = client.patch(
        f"/api/applications/{app1_id}/status",
        headers=auth_headers,
        json={"status": "Interview", "note": "Passed OA"},
    )
    assert patch_res.status_code == 200
    assert patch_res.get_json()["application"]["status"] == "Interview"

    # Update full application via PUT
    put_res = client.put(
        f"/api/applications/{app1_id}",
        headers=auth_headers,
        json={"personal_notes": "Review distributed systems"},
    )
    assert put_res.status_code == 200
    assert put_res.get_json()["application"]["personal_notes"] == "Review distributed systems"

    # User isolation check: second user cannot access app1_id
    other_reg = client.post(
        "/api/auth/register",
        json={"full_name": "Other User", "email": "other@example.com", "password": "Password123!"},
    )
    other_headers = {"Authorization": f"Bearer {other_reg.get_json()['token']}"}
    isolated = client.get(f"/api/applications/{app1_id}", headers=other_headers)
    assert isolated.status_code == 404

    # Delete
    del_res = client.delete(f"/api/applications/{app1_id}", headers=auth_headers)
    assert del_res.status_code == 200
    assert client.get(f"/api/applications/{app1_id}", headers=auth_headers).status_code == 404


def test_interviews_reminders_notifications_dashboard_and_csv(client, auth_headers):
    app_res = client.post(
        "/api/applications",
        headers=auth_headers,
        json={
            "company_name": "Stripe",
            "job_title": "Full-Stack Engineer",
            "status": "Applied",
            "application_date": date.today().isoformat(),
            "application_deadline": (date.today() + timedelta(days=1)).isoformat(),
        },
    )
    app_id = app_res.get_json()["application"]["id"]

    # Schedule interview in 10 hours -> auto-moves Applied -> Interview
    sched_time = (datetime.now() + timedelta(hours=10)).strftime("%Y-%m-%dT%H:%M")
    iv_res = client.post(
        "/api/interviews",
        headers=auth_headers,
        json={
            "application_id": app_id,
            "round_name": "Technical Round 1",
            "round_number": 1,
            "interview_type": "Technical",
            "scheduled_at": sched_time,
            "duration_minutes": 60,
            "interviewer_name": "Samir Rao",
        },
    )
    assert iv_res.status_code == 201
    iv_id = iv_res.get_json()["interview"]["id"]

    app_detail = client.get(f"/api/applications/{app_id}", headers=auth_headers).get_json()["application"]
    assert app_detail["status"] == "Interview"

    # Update interview status
    iv_patch = client.patch(
        f"/api/interviews/{iv_id}/status",
        headers=auth_headers,
        json={"status": "Completed"},
    )
    assert iv_patch.status_code == 200
    assert iv_patch.get_json()["interview"]["status"] == "Completed"

    # Reminder create & toggle
    rem_res = client.post(
        "/api/reminders",
        headers=auth_headers,
        json={
            "application_id": app_id,
            "title": "Send thank-you email",
            "due_at": (datetime.now() - timedelta(hours=2)).strftime("%Y-%m-%dT%H:%M"),
            "reminder_type": "Follow-up",
        },
    )
    assert rem_res.status_code == 201
    rem_id = rem_res.get_json()["reminder"]["id"]
    assert rem_res.get_json()["reminder"]["is_overdue"] is True

    toggle_res = client.patch(f"/api/reminders/{rem_id}/toggle", headers=auth_headers)
    assert toggle_res.status_code == 200
    assert toggle_res.get_json()["reminder"]["is_completed"] is True

    # Dashboard & Analytics
    dash = client.get("/api/dashboard", headers=auth_headers)
    assert dash.status_code == 200
    assert dash.get_json()["summary"]["total_applications"] == 1

    analytics = client.get("/api/analytics", headers=auth_headers)
    assert analytics.status_code == 200
    assert analytics.get_json()["by_company"][0]["company"] == "Stripe"

    # Notifications sync
    notifs = client.get("/api/notifications", headers=auth_headers)
    assert notifs.status_code == 200
    assert len(notifs.get_json()["notifications"]) >= 1

    # CSV Export
    csv_res = client.get("/api/analytics/export", headers=auth_headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.content_type
    assert b"Stripe" in csv_res.data


def test_profile_update_and_password_change(client, auth_headers):
    upd = client.put(
        "/api/profile",
        headers=auth_headers,
        json={"full_name": "Updated Candidate", "theme_preference": "dark", "deadline_reminder_days": 5},
    )
    assert upd.status_code == 200
    assert upd.get_json()["user"]["theme_preference"] == "dark"

    pw = client.put(
        "/api/profile/password",
        headers=auth_headers,
        json={"current_password": "Password123!", "new_password": "NewPassword456!"},
    )
    assert pw.status_code == 200

    relogin = client.post(
        "/api/auth/login",
        json={"email": "candidate@example.com", "password": "NewPassword456!"},
    )
    assert relogin.status_code == 200
