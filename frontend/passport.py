import streamlit as st


def render(employee: dict) -> None:
    from repositories.employee_repository import EmployeeRepository
    from services.gamification import passport_summary

    employee_id = employee["id"]
    skills = EmployeeRepository().get_skills(employee_id, "offer")
    summary = passport_summary(employee_id)

    st.markdown('<div class="c360-eyebrow">Your growth, on your terms</div>', unsafe_allow_html=True)
    st.markdown("## Contribution passport")
    st.caption("A personal record of the ways you help colleagues learn, connect and move forward.")

    left, right = st.columns([1.5, 1])
    with left:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown(f"#### {employee['name']} &nbsp; <span class='c360-tag green'>Profile active</span>", unsafe_allow_html=True)
        st.markdown(f"### {summary['xp']} XP")
        st.caption("Meaningful contribution points")
        level_progress = min(1.0, summary["xp"] / 200)
        st.progress(level_progress, text=f"Connector level · {max(0, 200 - summary['xp'])} XP to next milestone")
        skills_html = "".join(f'<span class="c360-skill">{s}</span>' for s in skills)
        st.markdown(skills_html, unsafe_allow_html=True)
        st.markdown("</div>", unsafe_allow_html=True)

    with right:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Achievements")
        if not summary["earned"]:
            st.caption("No achievements earned yet — join a mission or connect with a colleague to get started.")
        for a in summary["earned"]:
            st.markdown(f"{a['icon']} **{a['name']}** — <span class='c360-tag green'>Earned</span>", unsafe_allow_html=True)
            st.caption(a["description"])
        st.markdown("</div>", unsafe_allow_html=True)

    st.markdown('<div class="c360-card">', unsafe_allow_html=True)
    st.markdown("#### 🎟️ Your stamp collection")
    st.caption("Earn stamps for meaningful moments, whether you are WFH, hybrid or in the office.")
    earned_codes = {a["code"] for a in summary["earned"]}
    all_stamps = summary["earned"] + summary["locked"]
    all_stamps.sort(key=lambda a: a["code"] not in earned_codes)
    cols = st.columns(4)
    for i, stamp in enumerate(all_stamps):
        with cols[i % 4]:
            earned = stamp["code"] in earned_codes
            cls = "c360-stamp earned" if earned else "c360-stamp"
            status = "STAMP EARNED" if earned else stamp["description"]
            st.markdown(
                f'<div class="{cls}"><div class="icon">{stamp["icon"]}</div>'
                f'<b>{stamp["name"]}</b><br><small>{status}</small></div>',
                unsafe_allow_html=True,
            )
    st.markdown("</div>", unsafe_allow_html=True)

    from repositories.gamification_repository import GamificationRepository

    transactions = GamificationRepository().transactions_for(employee_id)
    if transactions:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Recent contributions &nbsp; <span class='c360-tag'>Private by default</span>", unsafe_allow_html=True)
        for t in transactions[:10]:
            st.markdown(f"{t['reason']} — <span style='color:#147a56;font-weight:700'>+{t['points']} XP</span>", unsafe_allow_html=True)
        st.markdown("</div>", unsafe_allow_html=True)
