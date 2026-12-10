import os
import sys
from pathlib import Path

import streamlit as st

AGENT_DIR = Path(__file__).resolve().parent.parent / "app" / "agent"
if str(AGENT_DIR) not in sys.path:
    sys.path.insert(0, str(AGENT_DIR))

os.environ.setdefault("CONNECT360_DB_PATH", str(AGENT_DIR / "database" / "connect360.db"))

NAV_PAGES = [
    ("home", "⌂", "Home"),
    ("people", "◎", "Swipe to Connect"),
    ("opportunities", "✦", "Opportunity Radar"),
    ("missions", "◈", "Shared Missions"),
    ("passport", "✧", "Stamp Passport"),
    ("play", "🧠", "Play & Learn"),
    ("growth", "🌱", "Growth & Manager Connect"),
    ("knowledge", "❔", "Ask DGS"),
    ("insights", "▥", "Engagement Insights"),
    ("profile", "⚙", "My Profile & Privacy"),
]

PAGE_TITLES = {key: title for key, _, title in NAV_PAGES}

CSS = """
<style>
:root{--navy:#101d35;--pink:#ff4f87;--violet:#7955e8;--aqua:#45d4ca;--lime:#b9e84a;
--muted:#6d7890;--line:#e7eaf0;--bg:#f5f7fb;}
section[data-testid="stSidebar"]{background:linear-gradient(165deg,#101d35,#1b2d49);}
section[data-testid="stSidebar"] *{color:#e8ecf5 !important;}
section[data-testid="stSidebar"] .stButton button{
    background:transparent;border:0;text-align:left;width:100%;
    padding:10px 12px;border-radius:10px;color:#c3cde0 !important;font-weight:500;
}
section[data-testid="stSidebar"] .stButton button:hover{
    background:linear-gradient(100deg,#344c78,#4d3b83);color:#fff !important;
}
div[data-testid="stAppViewContainer"] > .main{background:var(--bg);}
.c360-brand{display:flex;align-items:center;gap:10px;padding:4px 4px 14px 4px;}
.c360-brandmark{width:36px;height:36px;border-radius:11px;
    background:linear-gradient(135deg,#ff4f87,#7955e8,#45d4ca);
    display:flex;align-items:center;justify-content:center;font-weight:900;color:#fff;font-size:16px;}
.c360-brand b{font-size:16px;color:#fff;display:block;}
.c360-brand small{color:#9eacc4;font-size:10px;letter-spacing:1.3px;}
.c360-footnote{margin-top:14px;background:#1b2d49;padding:12px;border-radius:12px;
    color:#c8d3e4;font-size:12px;}
.c360-footnote b{color:#fff;display:block;margin-bottom:4px;}
.c360-card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;
    box-shadow:0 10px 30px rgba(24,39,75,.06);margin-bottom:14px;}
.c360-stat .num{font-size:26px;font-weight:800;}
.c360-stat .label{color:var(--muted);font-size:12px;}
.c360-tag{display:inline-flex;border-radius:20px;padding:4px 10px;background:#f0f3fa;
    color:#59657c;font-size:11px;font-weight:700;}
.c360-tag.green{background:#e5f7ef;color:#147a56;}
.c360-tag.blue{background:#eaf0ff;color:#3855c5;}
.c360-tag.orange{background:#fff2e3;color:#a76012;}
.c360-reason{background:#f7f8fc;padding:10px 12px;border-radius:9px;color:#5d6880;
    font-size:12.5px;margin-top:8px;}
.c360-skill{display:inline-block;background:#f3f5fa;padding:4px 9px;border-radius:7px;
    font-size:11px;color:#58647a;margin:2px 3px 0 0;}
.c360-callout{background:#effaf6;border:1px solid #d4f0e4;color:#27674f;padding:12px;
    border-radius:10px;font-size:12.5px;}
.c360-banner{background:linear-gradient(100deg,#261b4b,#51409a);color:#fff;border-radius:16px;
    padding:16px 20px;margin-bottom:16px;}
.c360-banner p{color:#ddd6f7;margin:4px 0 0;font-size:12.5px;}
.c360-eyebrow{color:var(--violet);font-size:11px;text-transform:uppercase;font-weight:800;
    letter-spacing:1.2px;}
.c360-stamp{text-align:center;border:2px dashed #d8d9e8;border-radius:16px;padding:14px 8px;
    background:linear-gradient(145deg,#fff,#faf8ff);}
.c360-stamp.earned{border:2px solid #f4c74f;background:linear-gradient(145deg,#fff9d9,#fff);}
.c360-stamp .icon{font-size:30px;filter:grayscale(1);opacity:.35;}
.c360-stamp.earned .icon{filter:none;opacity:1;}
</style>
"""


def inject_css() -> None:
    st.markdown(CSS, unsafe_allow_html=True)


def ensure_demo_db() -> None:
    db_file = Path(os.environ["CONNECT360_DB_PATH"])
    if not db_file.exists():
        from database.seed import seed

        seed(reset=True)


def all_employees() -> list[dict]:
    from repositories.employee_repository import EmployeeRepository

    return EmployeeRepository().list_all()


def current_employee() -> dict:
    employees = all_employees()
    if "demo_employee_id" not in st.session_state:
        ananya = next((e for e in employees if e["name"] == "Ananya Jay"), employees[0])
        st.session_state.demo_employee_id = ananya["id"]
    by_id = {e["id"]: e for e in employees}
    return by_id[st.session_state.demo_employee_id]


def render_sidebar(active_page: str) -> None:
    with st.sidebar:
        st.markdown(
            '<div class="c360-brand"><div class="c360-brandmark">D</div>'
            "<div><b>Connect360</b><small>BY DENTSU</small></div></div>",
            unsafe_allow_html=True,
        )
        for key, icon, title in NAV_PAGES:
            label = f"{icon}  {title}"
            if st.button(label, key=f"nav_{key}", use_container_width=True,
                         type="primary" if key == active_page else "secondary"):
                st.session_state.page = key
                st.rerun()
        st.markdown(
            '<div class="c360-footnote"><b>Designed for equal access</b>'
            "Remote and office colleagues receive the same recommendations, "
            "contribution rules and recognition opportunities.</div>",
            unsafe_allow_html=True,
        )


def render_topbar(active_page: str, employee: dict) -> None:
    col1, col2, col3, col4 = st.columns([3, 1.4, 1.6, 0.6])
    with col1:
        st.markdown(
            f'<div style="padding-top:8px;color:#6d7890;font-size:13px;">'
            f"Employee experience / <b style=\"color:#172238\">{PAGE_TITLES[active_page]}</b></div>",
            unsafe_allow_html=True,
        )
    with col2:
        mode = st.selectbox(
            "Work mode", ["Hybrid experience", "WFH experience", "In-office experience", "New joiner journey"],
            label_visibility="collapsed", key="work_mode_selector",
        )
    with col3:
        if st.button("Log hours · Weekly check-in", use_container_width=True):
            st.session_state.show_checkin = True
    with col4:
        st.markdown(
            f'<div style="width:38px;height:38px;border-radius:50%;background:#e4eaff;'
            f'color:#3855be;display:flex;align-items:center;justify-content:center;'
            f'font-weight:700;">{employee["avatar_initials"]}</div>',
            unsafe_allow_html=True,
        )
    st.divider()


def demo_role_switcher(employee: dict) -> None:
    employees = all_employees()
    names = [e["name"] for e in employees]
    idx = names.index(employee["name"]) if employee["name"] in names else 0
    with st.sidebar.expander("🔧 Demo user / role switcher", expanded=False):
        st.caption("Workshop demo only — not production authentication.")
        choice = st.selectbox("Acting as", names, index=idx, key="demo_user_select")
        chosen = next(e for e in employees if e["name"] == choice)
        if chosen["id"] != st.session_state.get("demo_employee_id"):
            st.session_state.demo_employee_id = chosen["id"]
            st.rerun()
        st.markdown(f"**Role:** {chosen['user_role']} · **Dept:** {chosen['department']} · **Location:** {chosen['location']}")


@st.dialog("Weekly check-in")
def weekly_checkin_dialog(employee: dict) -> None:
    from repositories.gamification_repository import GamificationRepository
    from services.gamification import evaluate_and_award_achievements

    st.caption("A lightweight nudge, not an attendance or productivity score.")
    work_mode = st.selectbox("Work arrangement this week", ["Hybrid", "WFH / Remote", "In-office"])
    goal = st.selectbox(
        "One thing you want to make progress on",
        [
            "Connect with someone outside my team",
            "Ask my manager about growth",
            "Learn a new skill",
            "Contribute to an office or online event",
            "Find a policy or process answer",
            "Welcome or support a new joiner",
        ],
    )
    note = st.text_area("Optional note", placeholder="What would make this week useful for you?")
    if st.button("Save my weekly intention", type="primary"):
        GamificationRepository().log_checkin(employee["id"], work_mode, goal, note)
        newly_earned = evaluate_and_award_achievements(employee["id"])
        st.session_state.show_checkin = False
        st.success(f"Weekly intention saved. Focus: {goal}" + (f" — new stamp(s): {newly_earned}" if newly_earned else ""))
        st.rerun()


def maybe_show_checkin_dialog(employee: dict) -> None:
    if st.session_state.get("show_checkin"):
        weekly_checkin_dialog(employee)
