import os
import sys
from datetime import date, datetime, timedelta

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
sys.path.insert(0, BACKEND_DIR)

from app import create_app
from app.extensions import db
from app.models.application import ApplicationStatusHistory, JobApplication
from app.models.interview import Interview
from app.models.notification import Notification
from app.models.reminder import Reminder
from app.models.user import User
from app.services.notification_sync import sync_user_notifications


def seed_demo_data(reset=False):
    app = create_app("development")
    with app.app_context():
        db.create_all()
        demo_email = "alex.morgan@careerpulse.dev"
        existing = User.query.filter_by(email=demo_email).first()

        if existing and not reset:
            print(f"Demo user {demo_email} already exists. Skipping seed (pass --reset to recreate).")
            return

        if existing and reset:
            db.session.delete(existing)
            db.session.commit()

        user = User(
            full_name="Alex Morgan",
            email=demo_email,
            phone="+1 (415) 890-3421",
            location="San Francisco, CA",
            target_role="Senior Full-Stack Engineer",
            bio="Full-stack engineer focused on React, TypeScript, Python/Flask, and distributed cloud systems.",
            avatar_color="#4F46E5",
            theme_preference="light",
            email_notifications=True,
            deadline_reminder_days=4,
        )
        user.set_password("DemoPass@123")
        db.session.add(user)
        db.session.flush()

        today = date.today()
        now = datetime.now().replace(minute=0, second=0, microsecond=0)

        sample_apps = [
            {
                "company_name": "Stripe",
                "job_title": "Software Engineer, Payments Infrastructure",
                "job_location": "San Francisco, CA",
                "employment_type": "Full-time",
                "work_mode": "Hybrid",
                "salary_range": "$175,000 - $210,000",
                "application_date": today - timedelta(days=18),
                "application_deadline": None,
                "application_source": "LinkedIn",
                "company_website": "https://stripe.com",
                "job_posting_url": "https://stripe.com/jobs/listing/payments-infra",
                "recruiter_name": "Hannah Kim",
                "recruiter_email": "hannah.kim@stripe.com",
                "recruiter_contact": "+1 (415) 555-0142",
                "status": "Interview",
                "priority": "High",
                "job_description": "Design resilient, high-throughput payment settlement pipelines and developer APIs.",
                "personal_notes": "Completed coding challenge in 42 mins. Focus on idempotency and distributed locking for next round.",
            },
            {
                "company_name": "Linear",
                "job_title": "Product Engineer",
                "job_location": "Remote (US)",
                "employment_type": "Full-time",
                "work_mode": "Remote",
                "salary_range": "$165,000 - $195,000",
                "application_date": today - timedelta(days=12),
                "application_deadline": None,
                "application_source": "Company Career Page",
                "company_website": "https://linear.app",
                "job_posting_url": "https://linear.app/careers/product-engineer",
                "recruiter_name": "Marcus Vance",
                "recruiter_email": "marcus@linear.app",
                "recruiter_contact": "+1 (628) 555-0199",
                "status": "Interview",
                "priority": "High",
                "job_description": "Build ultra-fast local-first React interfaces and sync engines.",
                "personal_notes": "Deep dive on keyboard navigation, optimistic UI, and IndexedDB caching.",
            },
            {
                "company_name": "Datadog",
                "job_title": "Full-Stack Software Engineer",
                "job_location": "New York, NY",
                "employment_type": "Full-time",
                "work_mode": "Hybrid",
                "salary_range": "$160,000 - $190,000",
                "application_date": today - timedelta(days=34),
                "application_deadline": None,
                "application_source": "Employee Referral",
                "company_website": "https://www.datadoghq.com",
                "job_posting_url": "https://careers.datadoghq.com/detail/fullstack",
                "recruiter_name": "Priya Nair",
                "recruiter_email": "priya.nair@datadoghq.com",
                "recruiter_contact": "+1 (212) 555-0177",
                "status": "Offer",
                "priority": "High",
                "job_description": "Develop real-time observability dashboards and query visualizations.",
                "personal_notes": "Received verbal offer! Evaluating total compensation package and team fit.",
            },
            {
                "company_name": "Vercel",
                "job_title": "Frontend Platform Engineer",
                "job_location": "Remote",
                "employment_type": "Full-time",
                "work_mode": "Remote",
                "salary_range": "$170,000 - $200,000",
                "application_date": today - timedelta(days=6),
                "application_deadline": today + timedelta(days=2),
                "application_source": "Wellfound",
                "company_website": "https://vercel.com",
                "job_posting_url": "https://vercel.com/careers",
                "recruiter_name": "Elena Rostova",
                "recruiter_email": "elena@vercel.com",
                "recruiter_contact": "+1 (415) 555-0164",
                "status": "Assessment",
                "priority": "High",
                "job_description": "Work on build tooling, edge middleware, and Next.js DX workflows.",
                "personal_notes": "Take-home architecture assessment due soon. Submit PR with benchmark metrics.",
            },
            {
                "company_name": "Notion",
                "job_title": "Backend Engineer, Core API",
                "job_location": "San Francisco, CA",
                "employment_type": "Full-time",
                "work_mode": "Hybrid",
                "salary_range": "$168,000 - $198,000",
                "application_date": today - timedelta(days=9),
                "application_deadline": today + timedelta(days=5),
                "application_source": "LinkedIn",
                "company_website": "https://www.notion.so",
                "job_posting_url": "https://www.notion.so/careers",
                "recruiter_name": "Daniel Cho",
                "recruiter_email": "dcho@makenotion.com",
                "recruiter_contact": "+1 (415) 555-0133",
                "status": "Applied",
                "priority": "Medium",
                "job_description": "Scale block storage APIs and real-time collaboration permissions.",
                "personal_notes": "Tailored resume highlighting Postgres/MySQL indexing work.",
            },
            {
                "company_name": "Figma",
                "job_title": "Software Engineer, Design Systems",
                "job_location": "San Francisco, CA",
                "employment_type": "Full-time",
                "work_mode": "Hybrid",
                "salary_range": "$172,000 - $205,000",
                "application_date": today - timedelta(days=2),
                "application_deadline": today + timedelta(days=1),
                "application_source": "Company Career Page",
                "company_website": "https://www.figma.com",
                "job_posting_url": "https://www.figma.com/careers",
                "recruiter_name": "Claire Bennett",
                "recruiter_email": "cbennett@figma.com",
                "recruiter_contact": None,
                "status": "Wishlist",
                "priority": "High",
                "job_description": "Build accessible UI primitives and developer handoff tooling.",
                "personal_notes": "Finalize portfolio case study before submitting application.",
            },
            {
                "company_name": "Atlassian",
                "job_title": "Full-Stack Developer",
                "job_location": "Austin, TX",
                "employment_type": "Full-time",
                "work_mode": "Remote",
                "salary_range": "$145,000 - $175,000",
                "application_date": today - timedelta(days=45),
                "application_deadline": None,
                "application_source": "Indeed",
                "company_website": "https://www.atlassian.com",
                "job_posting_url": "https://www.atlassian.com/company/careers",
                "recruiter_name": "Liam O'Connor",
                "recruiter_email": "loconnor@atlassian.com",
                "recruiter_contact": None,
                "status": "Rejected",
                "priority": "Medium",
                "job_description": "Jira Cloud workflow automation services and React frontend.",
                "personal_notes": "Reached final panel; feedback noted needing deeper Kafka stream experience.",
            },
            {
                "company_name": "Cloudflare",
                "job_title": "Systems & API Engineer",
                "job_location": "Austin, TX",
                "employment_type": "Full-time",
                "work_mode": "Hybrid",
                "salary_range": "$155,000 - $185,000",
                "application_date": today - timedelta(days=28),
                "application_deadline": None,
                "application_source": "LinkedIn",
                "company_website": "https://www.cloudflare.com",
                "job_posting_url": "https://www.cloudflare.com/careers",
                "recruiter_name": "Sofia Patel",
                "recruiter_email": "spatel@cloudflare.com",
                "recruiter_contact": None,
                "status": "Applied",
                "priority": "Medium",
                "job_description": "Control-plane APIs for edge Workers and zero-trust gateways.",
                "personal_notes": "Follow up with recruiter if no response by Friday.",
            },
            {
                "company_name": "Airbnb",
                "job_title": "Frontend Software Engineer",
                "job_location": "San Francisco, CA",
                "employment_type": "Full-time",
                "work_mode": "Remote",
                "salary_range": "$170,000 - $200,000",
                "application_date": today - timedelta(days=62),
                "application_deadline": None,
                "application_source": "Employee Referral",
                "company_website": "https://www.airbnb.com",
                "job_posting_url": "https://careers.airbnb.com",
                "recruiter_name": "Kevin Park",
                "recruiter_email": "kpark@airbnb.com",
                "recruiter_contact": None,
                "status": "Rejected",
                "priority": "Low",
                "job_description": "Search ranking UX and checkout conversion experiments.",
                "personal_notes": "Position filled internally.",
            },
            {
                "company_name": "Scale AI",
                "job_title": "Software Engineer, ML Tooling",
                "job_location": "San Francisco, CA",
                "employment_type": "Contract",
                "work_mode": "On-site",
                "salary_range": "$85 - $105 / hr",
                "application_date": today - timedelta(days=4),
                "application_deadline": today - timedelta(days=1),
                "application_source": "Wellfound",
                "company_website": "https://scale.com",
                "job_posting_url": "https://scale.com/careers",
                "recruiter_name": "Jordan Hayes",
                "recruiter_email": "jhayes@scale.com",
                "recruiter_contact": None,
                "status": "Applied",
                "priority": "Medium",
                "job_description": "Build evaluation pipelines and annotation review interfaces.",
                "personal_notes": "Check if deadline extension applies for portfolio addendum.",
            },
            {
                "company_name": "Supabase",
                "job_title": "Developer Experience Engineer",
                "job_location": "Remote",
                "employment_type": "Full-time",
                "work_mode": "Remote",
                "salary_range": "$150,000 - $180,000",
                "application_date": today - timedelta(days=75),
                "application_deadline": None,
                "application_source": "Company Career Page",
                "company_website": "https://supabase.com",
                "job_posting_url": "https://supabase.com/careers",
                "recruiter_name": "Nina Alvarez",
                "recruiter_email": "nina@supabase.io",
                "recruiter_contact": None,
                "status": "Withdrawn",
                "priority": "Low",
                "job_description": "Studio SQL editor enhancements and CLI ergonomics.",
                "personal_notes": "Withdrew to focus on Stripe and Datadog late-stage loops.",
            },
            {
                "company_name": "GitLab",
                "job_title": "Backend Engineer, Create",
                "job_location": "Remote",
                "employment_type": "Internship",
                "work_mode": "Remote",
                "salary_range": "$55 / hr",
                "application_date": today - timedelta(days=95),
                "application_deadline": None,
                "application_source": "GitHub Jobs",
                "company_website": "https://about.gitlab.com",
                "job_posting_url": "https://about.gitlab.com/jobs",
                "recruiter_name": "Owen Wright",
                "recruiter_email": "owright@gitlab.com",
                "recruiter_contact": None,
                "status": "Offer",
                "priority": "Medium",
                "job_description": "Code review workflow optimization and repository mirroring.",
                "personal_notes": "Completed earlier internship term with strong return recommendation.",
            },
        ]

        created_apps = []
        for idx, item in enumerate(sample_apps):
            app_obj = JobApplication(user_id=user.id, **item)
            db.session.add(app_obj)
            db.session.flush()
            created_apps.append(app_obj)

            db.session.add(
                ApplicationStatusHistory(
                    application_id=app_obj.id,
                    user_id=user.id,
                    old_status=None,
                    new_status="Applied" if item["status"] != "Wishlist" else "Wishlist",
                    note="Initial application submitted" if item["status"] != "Wishlist" else "Saved to wishlist",
                    changed_at=datetime.combine(item["application_date"], datetime.min.time()) + timedelta(hours=10),
                )
            )
            if item["status"] not in ("Wishlist", "Applied"):
                db.session.add(
                    ApplicationStatusHistory(
                        application_id=app_obj.id,
                        user_id=user.id,
                        old_status="Applied",
                        new_status=item["status"],
                        note=f"Progressed to {item['status']} stage",
                        changed_at=datetime.combine(item["application_date"], datetime.min.time()) + timedelta(days=3, hours=14),
                    )
                )

        # Interviews linked to Stripe (0), Linear (1), Datadog (2), Atlassian (6)
        interviews_data = [
            {
                "application_id": created_apps[0].id,
                "user_id": user.id,
                "round_name": "System Design & Architecture",
                "round_number": 2,
                "interview_type": "Technical",
                "scheduled_at": now + timedelta(hours=20),
                "duration_minutes": 60,
                "interviewer_name": "David Chen",
                "interviewer_email": "dchen@stripe.com",
                "interviewer_role": "Staff Infrastructure Engineer",
                "meeting_link_or_location": "https://meet.google.com/stripe-sys-design",
                "preparation_notes": "Review distributed rate limiters, idempotency keys, and ledger consistency models.",
                "status": "Scheduled",
            },
            {
                "application_id": created_apps[1].id,
                "user_id": user.id,
                "round_name": "Frontend Pairing Session",
                "round_number": 2,
                "interview_type": "Video",
                "scheduled_at": now + timedelta(days=3, hours=3),
                "duration_minutes": 60,
                "interviewer_name": "Karri Saarinen",
                "interviewer_email": "team@linear.app",
                "interviewer_role": "Principal Product Engineer",
                "meeting_link_or_location": "https://zoom.us/j/linear-pairing",
                "preparation_notes": "Practice React state synchronization, command palette shortcuts, and virtualized lists.",
                "status": "Scheduled",
            },
            {
                "application_id": created_apps[0].id,
                "user_id": user.id,
                "round_name": "Recruiter Discovery Call",
                "round_number": 1,
                "interview_type": "Phone",
                "scheduled_at": now - timedelta(days=10),
                "duration_minutes": 30,
                "interviewer_name": "Hannah Kim",
                "interviewer_email": "hannah.kim@stripe.com",
                "interviewer_role": "Technical Recruiter",
                "meeting_link_or_location": "Phone Call",
                "preparation_notes": "Discussed background in payment webhooks and Flask APIs.",
                "feedback_notes": "Great alignment; fast-tracked to technical loop.",
                "status": "Completed",
            },
            {
                "application_id": created_apps[2].id,
                "user_id": user.id,
                "round_name": "Final Engineering Manager Chat",
                "round_number": 4,
                "interview_type": "Behavioral",
                "scheduled_at": now - timedelta(days=5),
                "duration_minutes": 45,
                "interviewer_name": "Rachel Green",
                "interviewer_email": "rgreen@datadoghq.com",
                "interviewer_role": "Director of Engineering",
                "meeting_link_or_location": "https://zoom.us/j/datadog-final",
                "preparation_notes": "Prepare STAR stories on incident response and cross-team launches.",
                "feedback_notes": "Strong leadership signals; offer extended.",
                "status": "Completed",
            },
            {
                "application_id": created_apps[3].id,
                "user_id": user.id,
                "round_name": "Hiring Manager Intro",
                "round_number": 1,
                "interview_type": "Video",
                "scheduled_at": now + timedelta(days=6, hours=2),
                "duration_minutes": 45,
                "interviewer_name": "Samir Rao",
                "interviewer_email": "samir@vercel.com",
                "interviewer_role": "Engineering Manager",
                "meeting_link_or_location": "https://meet.google.com/vercel-hm",
                "preparation_notes": "Walk through edge caching benchmarks and DX case studies.",
                "status": "Scheduled",
            },
        ]
        for iv_data in interviews_data:
            db.session.add(Interview(**iv_data))

        # Reminders
        reminders_data = [
            {
                "user_id": user.id,
                "application_id": created_apps[3].id,
                "title": "Submit Vercel take-home architecture writeup",
                "description": "Include latency comparison charts and deploy preview link.",
                "due_at": now + timedelta(hours=14),
                "reminder_type": "Deadline",
                "is_completed": False,
            },
            {
                "user_id": user.id,
                "application_id": created_apps[7].id,
                "title": "Follow up with Sofia Patel at Cloudflare",
                "description": "Send polite check-in email referencing Systems & API Engineer application.",
                "due_at": now - timedelta(hours=6),
                "reminder_type": "Follow-up",
                "is_completed": False,
            },
            {
                "user_id": user.id,
                "application_id": created_apps[2].id,
                "title": "Review Datadog written offer letter",
                "description": "Compare base salary, equity vesting schedule, and sign-on bonus.",
                "due_at": now + timedelta(days=2),
                "reminder_type": "Follow-up",
                "is_completed": False,
            },
            {
                "user_id": user.id,
                "application_id": created_apps[0].id,
                "title": "Send thank-you note after Stripe screening",
                "description": "Emailed Hannah Kim with availability for system design round.",
                "due_at": now - timedelta(days=9),
                "reminder_type": "Follow-up",
                "is_completed": True,
                "completed_at": now - timedelta(days=9),
            },
        ]
        for r_data in reminders_data:
            db.session.add(Reminder(**r_data))

        db.session.commit()
        sync_user_notifications(user)
        print(f"Seeded demo account `{demo_email}` with {len(created_apps)} applications and sample interviews/reminders.")


if __name__ == "__main__":
    reset_flag = "--reset" in sys.argv
    seed_demo_data(reset=reset_flag)
