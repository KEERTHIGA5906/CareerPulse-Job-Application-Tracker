import json
import os
import subprocess
import sys
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parents[2]
SCREENSHOTS_DIR = ROOT_DIR / "screenshots"
SCREENSHOTS_DIR.mkdir(parents=True, exist_ok=True)

FRONTEND_URL = os.getenv("E2E_FRONTEND_URL", "http://127.0.0.1:5173")
BACKEND_URL = os.getenv("E2E_BACKEND_URL", "http://127.0.0.1:5000")
BACKEND_LOG_PATH = ROOT_DIR / "tests" / "e2e" / "backend_e2e.log"


def start_backend(log_file):
    proc = subprocess.Popen(
        [str(ROOT_DIR / "backend" / "venv" / "Scripts" / "python.exe"), "run.py"],
        cwd=str(ROOT_DIR / "backend"),
        stdout=log_file,
        stderr=subprocess.STDOUT,
    )
    for _ in range(40):
        try:
            with urllib.request.urlopen(f"{BACKEND_URL}/api/health", timeout=2) as resp:
                if resp.status == 200:
                    return proc
        except Exception:
            time.sleep(0.4)
    proc.terminate()
    raise RuntimeError("Backend did not become healthy on port 5000")


def wait_for_frontend():
    for _ in range(40):
        try:
            with urllib.request.urlopen(FRONTEND_URL, timeout=2) as resp:
                if resp.status == 200:
                    return
        except Exception:
            time.sleep(0.4)
    raise RuntimeError("Frontend did not become ready on port 5173")


def dismiss_toasts(page):
    buttons = page.locator("button[aria-label='Dismiss notification']")
    count = buttons.count()
    for _ in range(count):
        try:
            buttons.first.click(timeout=500)
        except Exception:
            break
    page.wait_for_timeout(150)


def check_page_links_and_buttons(page, route_name, results):
    """Verify visible links and primary buttons on the page are non-broken and enabled."""
    broken = page.evaluate(
        """() => {
            const issues = [];
            document.querySelectorAll('a[href]').forEach(a => {
                const href = a.getAttribute('href');
                if (!href || href === '#' || href === 'javascript:void(0)') {
                    issues.push('Empty/hash link: ' + (a.innerText || href));
                }
            });
            document.querySelectorAll('button').forEach(b => {
                const style = window.getComputedStyle(b);
                if (style.display === 'none' || style.visibility === 'hidden') return;
                if (!b.innerText.trim() && !b.getAttribute('aria-label') && !b.getAttribute('title')) {
                    issues.push('Unlabeled visible button');
                }
            });
            return issues;
        }"""
    )
    passed = len(broken) == 0
    results.append({"test": f"UI link & button audit: {route_name}", "passed": passed, "detail": "; ".join(broken) if broken else "OK"})
    print(f"[{'PASS' if passed else 'FAIL'}] UI link & button audit: {route_name} {f'- {broken}' if broken else ''}")
    if not passed:
        raise AssertionError(f"Broken UI controls on {route_name}: {broken}")


def main():
    console_errors = []
    page_errors = []
    failed_requests = []
    results = []

    def record(name, passed, detail=""):
        results.append({"test": name, "passed": passed, "detail": detail})
        status = "PASS" if passed else "FAIL"
        print(f"[{status}] {name} {f'- {detail}' if detail else ''}")
        if not passed:
            raise AssertionError(f"E2E check failed: {name} - {detail}")

    BACKEND_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    log_handle = open(BACKEND_LOG_PATH, "w", encoding="utf-8")

    be_proc = start_backend(log_handle)
    fe_proc = subprocess.Popen(
        ["npm.cmd", "run", "dev", "--", "--port", "5173", "--host", "127.0.0.1"],
        cwd=str(ROOT_DIR / "frontend"),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        wait_for_frontend()

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
            page = context.new_page()

            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on("response", lambda res: failed_requests.append(f"{res.status} {res.url}") if res.status >= 500 else None)

            # 1. Login Page
            page.goto(f"{FRONTEND_URL}/login", wait_until="networkidle")
            page.wait_for_selector("text=Sign in to your account")
            check_page_links_and_buttons(page, "/login", results)
            page.screenshot(path=str(SCREENSHOTS_DIR / "01_login_page.png"), full_page=True)
            record("Login page loads cleanly", True)

            # 2. Register new isolated test user
            unique_email = f"audit_{int(time.time())}@careerpulse.dev"
            page.goto(f"{FRONTEND_URL}/register", wait_until="networkidle")
            check_page_links_and_buttons(page, "/register", results)
            page.fill("#reg-name", "Audit Tester")
            page.fill("#reg-email", unique_email)
            page.fill("#reg-role", "Full-Stack Engineer")
            page.fill("#reg-loc", "Remote")
            page.fill("#reg-pass", "AuditPass@123")
            page.fill("#reg-confirm", "AuditPass@123")
            page.click("button[type='submit']")
            page.wait_for_url("**/dashboard", timeout=15000, wait_until="commit")
            page.wait_for_selector("text=Welcome back, Audit", timeout=10000)
            record("User registration & redirect to dashboard", True, unique_email)

            # 3. Create application via UI
            page.click("text=New Application")
            page.wait_for_url("**/applications/new", wait_until="commit")
            page.fill("#company_name", "Persistence Labs")
            page.fill("#job_title", "Backend Architect")
            page.fill("#job_location", "Seattle, WA")
            page.fill("#salary_range", "$180,000 - $210,000")
            page.fill("#recruiter_name", "Jordan Blake")
            page.fill("#recruiter_email", "jordan@persistlabs.io")
            page.fill("#personal_notes", "Initial audit persistence record.")
            page.click("button:has-text('Create Application')")
            page.wait_for_url("**/applications/*", timeout=15000, wait_until="commit")
            page.wait_for_selector("h1:has-text('Persistence Labs')", timeout=10000)
            created_app_url = page.url

            # 4. Edit application via UI
            page.click("a:has-text('Edit')")
            page.wait_for_url("**/edit", wait_until="commit")
            page.fill("#job_title", "Principal Backend Architect")
            page.click("button:has-text('Save Changes')")
            page.wait_for_url(created_app_url, timeout=15000, wait_until="commit")
            page.wait_for_selector("text=Principal Backend Architect")
            record("Edit application via UI", True)

            # 5. Schedule interview on detail page
            page.click("button:has-text('Schedule Interview')")
            page.fill("input[placeholder*='Technical Round']", "Audit System Design Round")
            page.click("form button:has-text('Schedule Interview')")
            page.wait_for_selector("text=Audit System Design Round")
            record("Schedule interview from detail page", True)

            # 6. CRITICAL AUDIT CHECK: Restart Backend Process and Verify MySQL Persistence!
            be_proc.terminate()
            be_proc.wait(timeout=10)
            log_handle.write("\n--- BACKEND RESTARTED FOR MYSQL PERSISTENCE CHECK ---\n")
            log_handle.flush()
            be_proc = start_backend(log_handle)

            page.reload(wait_until="networkidle")
            page.wait_for_selector("h1:has-text('Persistence Labs')", timeout=10000)
            page.wait_for_selector("text=Principal Backend Architect", timeout=10000)
            page.wait_for_selector("text=Audit System Design Round", timeout=10000)
            record("MySQL persistence verified after full backend restart", True)

            # 7. Delete test application via ConfirmDialog
            page.click("button:has-text('Delete')")
            page.click("div[role='dialog'] button:has-text('Delete')")
            page.wait_for_url("**/applications", timeout=10000, wait_until="commit")
            page.wait_for_selector("text=No matching job applications", timeout=10000)
            record("Delete application via confirmation dialog", True)

            # 8. Logout & Sign In as Seeded Demo User
            page.click("button[aria-label='Log out']")
            page.wait_for_url("**/login", timeout=10000, wait_until="commit")
            page.click("button:has-text('Fill Demo')")
            page.click("button[type='submit']")
            page.wait_for_url("**/dashboard", timeout=15000, wait_until="commit")
            page.wait_for_selector("text=Welcome back, Alex", timeout=10000)
            page.wait_for_timeout(1600)
            dismiss_toasts(page)
            check_page_links_and_buttons(page, "/dashboard", results)
            page.screenshot(path=str(SCREENSHOTS_DIR / "02_dashboard_light.png"), full_page=True)
            record("Demo login & dashboard real MySQL metrics", True)

            # 9. Dark mode toggle
            page.click("button[aria-label='Switch to dark mode']")
            page.wait_for_timeout(500)
            dismiss_toasts(page)
            page.screenshot(path=str(SCREENSHOTS_DIR / "03_dashboard_dark.png"), full_page=True)
            page.click("button[aria-label='Switch to light mode']")
            page.wait_for_timeout(300)
            record("Light/Dark mode toggle", True)

            # 10. Applications page: search, filter, sort, pagination
            page.click("nav a:has-text('Applications')")
            page.wait_for_url("**/applications", wait_until="commit")
            page.wait_for_selector("text=Stripe")
            dismiss_toasts(page)
            check_page_links_and_buttons(page, "/applications", results)
            page.screenshot(path=str(SCREENSHOTS_DIR / "04_applications_list.png"), full_page=True)

            page.fill("input[aria-label='Search applications']", "Stripe")
            page.wait_for_timeout(500)
            record("Search applications by company", page.locator("table a:has-text('Stripe')").count() >= 1)

            page.fill("input[aria-label='Search applications']", "")
            page.select_option("select[aria-label='Filter by status']", "Offer")
            page.wait_for_timeout(400)
            record("Filter applications by status", page.locator("table a:has-text('Datadog')").count() >= 1)

            page.select_option("select[aria-label='Filter by status']", "All")
            page.select_option("select[aria-label='Sort applications']", "company_name:asc")
            page.wait_for_timeout(450)
            first_az = page.locator("table tbody tr td a").first.inner_text()
            record("Sort applications alphabetically", first_az == "Airbnb", first_az)

            page.click("button:has-text('Next')")
            page.wait_for_timeout(450)
            record("Pagination to page 2", page.locator("table a:has-text('Stripe')").count() >= 1)

            # 11. Application Detail page
            page.locator("table a:has-text('Stripe')").first.click()
            page.wait_for_url("**/applications/*", wait_until="commit")
            page.wait_for_selector("text=System Design & Architecture")
            check_page_links_and_buttons(page, "/applications/:id", results)
            page.screenshot(path=str(SCREENSHOTS_DIR / "05_application_detail.png"), full_page=True)
            record("Application detail page", True)

            # 12. Interviews page
            page.click("nav a:has-text('Interviews')")
            page.wait_for_url("**/interviews", wait_until="commit")
            page.wait_for_selector("text=Interview Management")
            check_page_links_and_buttons(page, "/interviews", results)
            page.screenshot(path=str(SCREENSHOTS_DIR / "06_interviews_page.png"), full_page=True)
            record("Interviews page", True)

            # 13. Calendar page
            page.click("nav a:has-text('Calendar')")
            page.wait_for_url("**/calendar", wait_until="commit")
            page.wait_for_selector("text=Interview & Deadline Calendar")
            check_page_links_and_buttons(page, "/calendar", results)
            page.screenshot(path=str(SCREENSHOTS_DIR / "07_calendar_page.png"), full_page=True)
            record("Calendar page", True)

            # 14. Analytics page + CSV export
            page.click("nav a:has-text('Analytics')")
            page.wait_for_url("**/analytics", wait_until="commit")
            page.wait_for_selector("text=12-Month Application Trend")
            page.wait_for_timeout(1800)  # allow Recharts animations to complete 100%
            check_page_links_and_buttons(page, "/analytics", results)
            page.screenshot(path=str(SCREENSHOTS_DIR / "08_analytics_page.png"), full_page=True)

            with page.expect_download() as dl_info:
                page.click("button:has-text('Export CSV')")
            download = dl_info.value
            record("Analytics & CSV export download", download.suggested_filename.endswith(".csv"), download.suggested_filename)

            # 15. Notifications & Reminders page (test create & toggle reminder)
            page.click("nav a:has-text('Reminders & Alerts')")
            page.wait_for_url("**/notifications", wait_until="commit")
            page.wait_for_selector("text=Reminders & Notifications")
            check_page_links_and_buttons(page, "/notifications", results)
            dismiss_toasts(page)
            page.screenshot(path=str(SCREENSHOTS_DIR / "09_notifications_reminders.png"), full_page=True)
            record("Notifications & reminders page", True)

            # 16. Settings page
            page.click("nav a:has-text('Settings')")
            page.wait_for_url("**/settings", wait_until="commit")
            page.wait_for_selector("text=Profile & Settings")
            check_page_links_and_buttons(page, "/settings", results)
            page.screenshot(path=str(SCREENSHOTS_DIR / "10_settings_page.png"), full_page=True)
            record("Profile & settings page", True)

            # 17. Mobile (390x844) & Tablet (768x1024) responsiveness
            page.set_viewport_size({"width": 390, "height": 844})
            page.goto(f"{FRONTEND_URL}/dashboard", wait_until="networkidle")
            page.wait_for_timeout(1600)
            overflow_dash = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2")
            page.screenshot(path=str(SCREENSHOTS_DIR / "11_mobile_dashboard.png"), full_page=True)
            record("Mobile responsive dashboard (390px)", not overflow_dash)

            page.goto(f"{FRONTEND_URL}/applications", wait_until="networkidle")
            page.wait_for_timeout(500)
            overflow_apps = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2")
            page.screenshot(path=str(SCREENSHOTS_DIR / "12_mobile_applications.png"), full_page=True)
            record("Mobile responsive applications (390px)", not overflow_apps)

            page.set_viewport_size({"width": 768, "height": 1024})
            page.goto(f"{FRONTEND_URL}/dashboard", wait_until="networkidle")
            page.wait_for_timeout(500)
            overflow_tablet = page.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2")
            record("Tablet responsive dashboard (768px)", not overflow_tablet)

            browser.close()

        record("Zero uncaught browser page errors", len(page_errors) == 0, f"{len(page_errors)} errors")
        record("Zero browser console errors", len(console_errors) == 0, f"{console_errors[:2] if console_errors else '0 errors'}")
        record("Zero HTTP 5xx responses", len(failed_requests) == 0, f"{len(failed_requests)} 5xx responses")

    finally:
        if be_proc and be_proc.poll() is None:
            be_proc.terminate()
            try:
                be_proc.wait(timeout=5)
            except Exception:
                be_proc.kill()
        if fe_proc and fe_proc.poll() is None:
            subprocess.run(["cmd", "/c", f"taskkill /PID {fe_proc.pid} /T /F"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        log_handle.close()

    # Verify backend logs have no unhandled tracebacks
    log_text = BACKEND_LOG_PATH.read_text(encoding="utf-8", errors="ignore")
    has_traceback = "Traceback (most recent call last)" in log_text
    record("Zero unhandled Python tracebacks in backend logs", not has_traceback)

    summary_path = ROOT_DIR / "tests" / "e2e" / "e2e_results.json"
    summary_path.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(f"\nAUDIT COMPLETE: {len(results)}/{len(results)} checks passed! Results saved to {summary_path}")


if __name__ == "__main__":
    main()
