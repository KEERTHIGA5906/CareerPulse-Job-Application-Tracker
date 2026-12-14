import re
from datetime import date, datetime
from urllib.parse import urlparse
from app.utils.errors import ApiError

APPLICATION_STATUSES = (
    "Wishlist",
    "Applied",
    "Assessment",
    "Interview",
    "Offer",
    "Rejected",
    "Withdrawn",
)

EMPLOYMENT_TYPES = (
    "Full-time",
    "Part-time",
    "Internship",
    "Contract",
    "Freelance",
)

WORK_MODES = ("Remote", "Hybrid", "On-site")
PRIORITIES = ("Low", "Medium", "High")
INTERVIEW_TYPES = ("Phone", "Video", "Technical", "Behavioral", "On-site", "Panel", "Take-home")
INTERVIEW_STATUSES = ("Scheduled", "Completed", "Cancelled", "Rescheduled")
REMINDER_TYPES = ("Deadline", "Interview", "Follow-up", "General")
THEME_PREFERENCES = ("light", "dark", "system")

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")


def clean_str(value, max_len=None):
    if value is None:
        return None
    text = str(value).strip()
    if text == "":
        return None
    if max_len and len(text) > max_len:
        return text[:max_len]
    return text


def validate_email(email, field_name="email"):
    if not email or not EMAIL_REGEX.match(email.strip()):
        raise ApiError(f"Invalid {field_name} format.", 400, {field_name: "Enter a valid email address."})
    return email.strip().lower()


def validate_optional_email(email, field_name="email"):
    cleaned = clean_str(email, 160)
    if not cleaned:
        return None
    return validate_email(cleaned, field_name)


def validate_optional_url(url, field_name="url"):
    cleaned = clean_str(url, 500)
    if not cleaned:
        return None
    if not cleaned.startswith(("http://", "https://")):
        cleaned = f"https://{cleaned}"
    parsed = urlparse(cleaned)
    if not parsed.netloc or "." not in parsed.netloc:
        raise ApiError(f"Invalid {field_name} URL.", 400, {field_name: "Enter a valid website URL."})
    return cleaned


def validate_enum(value, allowed, field_name, default=None):
    if value is None or str(value).strip() == "":
        if default is not None:
            return default
        raise ApiError(f"{field_name} is required.", 400, {field_name: f"Must be one of: {', '.join(allowed)}"})
    val = str(value).strip()
    if val not in allowed:
        raise ApiError(
            f"Invalid {field_name}.",
            400,
            {field_name: f"Must be one of: {', '.join(allowed)}"},
        )
    return val


def parse_date(value, field_name, required=False, default=None):
    if value is None or str(value).strip() == "":
        if required:
            raise ApiError(f"{field_name} is required.", 400, {field_name: "Date is required (YYYY-MM-DD)."})
        return default
    if isinstance(value, date) and not isinstance(value, datetime):
        return value
    try:
        return datetime.strptime(str(value).strip()[:10], "%Y-%m-%d").date()
    except ValueError:
        raise ApiError(
            f"Invalid {field_name} format.",
            400,
            {field_name: "Expected YYYY-MM-DD date format."},
        )


def parse_datetime(value, field_name, required=False):
    if value is None or str(value).strip() == "":
        if required:
            raise ApiError(f"{field_name} is required.", 400, {field_name: "Date and time are required."})
        return None
    if isinstance(value, datetime):
        return value
    raw = str(value).strip().replace("Z", "")
    formats = ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d %H:%M")
    for fmt in formats:
        try:
            return datetime.strptime(raw[:19], fmt)
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(raw)
    except ValueError:
        raise ApiError(
            f"Invalid {field_name} format.",
            400,
            {field_name: "Expected ISO datetime format (YYYY-MM-DDTHH:MM)."},
        )


def parse_positive_int(value, field_name, default=None, minimum=1, maximum=1000):
    if value is None or str(value).strip() == "":
        return default
    try:
        num = int(value)
    except (TypeError, ValueError):
        raise ApiError(f"Invalid {field_name}.", 400, {field_name: "Must be an integer."})
    if num < minimum or num > maximum:
        raise ApiError(
            f"{field_name} out of range.",
            400,
            {field_name: f"Must be between {minimum} and {maximum}."},
        )
    return num
