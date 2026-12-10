import streamlit as st


def render(employee: dict) -> None:
    from repositories.employee_repository import EmployeeRepository
    from services.matching import explain_signals, find_matches
    from tools.growth_knowledge import request_connection

    employee_id = employee["id"]
    employees_repo = EmployeeRepository()

    st.markdown('<div class="c360-eyebrow">AI-assisted discovery</div>', unsafe_allow_html=True)
    st.markdown("## People matcher")
    st.caption("Discover colleagues through complementary skills, shared interests and learning goals.")

    st.markdown('<div class="c360-card">', unsafe_allow_html=True)
    f1, f2, f3 = st.columns(3)
    with f1:
        query = st.text_input("Search name, skill or interest", key="people_search")
    with f2:
        locations = ["All"] + sorted({e["location"] for e in employees_repo.list_all()})
        location = st.selectbox("Location", locations, key="people_location")
    with f3:
        role_type = st.selectbox("Connection type", ["All", "Mentor", "Peer", "SME"], key="people_type")

    matches = find_matches(employee_id, limit=25)

    def passes_filters(m: dict) -> bool:
        target = m["employee"]
        if location != "All" and target["location"] != location:
            return False
        if query:
            haystack = f"{target['name']} {target['role_title']} {' '.join(target['skills_offer'])}".lower()
            if query.lower() not in haystack:
                return False
        if role_type != "All":
            is_mentor = bool(target.get("mentoring") and target["mentoring"].get("is_mentor"))
            if role_type == "Mentor" and not is_mentor:
                return False
            if role_type == "Peer" and is_mentor:
                return False
            if role_type == "SME" and target["department"] != "Technology":
                return False
        return True

    filtered = [m for m in matches if passes_filters(m)]

    if not filtered:
        st.markdown('<div class="c360-card" style="text-align:center;color:#6d7890;">No matching colleagues. Try another filter.</div>', unsafe_allow_html=True)
        st.markdown("</div>", unsafe_allow_html=True)
        return

    swipe_index = st.session_state.get("swipe_index", 0) % len(filtered)
    current = filtered[swipe_index]
    target = current["employee"]

    st.markdown(f"<span class='c360-tag blue'>{target.get('mentoring', {}) and ('Mentor' if target['mentoring'].get('is_mentor') else 'Peer') or 'Peer'} · {current['score_percent']}% match</span>", unsafe_allow_html=True)
    st.markdown(f"### {target['name']}")
    st.caption(f"{target['role_title']} · 📍 {target['location']} · {target['work_mode']}")
    skills_html = "".join(f'<span class="c360-skill">{s}</span>' for s in target["skills_offer"])
    st.markdown(skills_html, unsafe_allow_html=True)
    why = explain_signals(current["signals"])
    st.markdown(f'<div class="c360-reason"><b>Why you may connect</b><br>{"; ".join(why)}.</div>', unsafe_allow_html=True)
    st.caption(f"Open to: {', '.join(target.get('learning_goals', [])) or 'open networking'}")
    st.markdown('<div class="c360-callout">A connection request is only sent when you choose to connect. The other person can accept or decline.</div>', unsafe_allow_html=True)

    b1, b2, b3 = st.columns([1, 1, 2])
    with b1:
        if st.button("✕ Pass", use_container_width=True):
            st.session_state.swipe_index = swipe_index + 1
            st.rerun()
    with b2:
        if st.button("♥ Connect", type="primary", use_container_width=True):
            request_connection(employee_id, target["id"], "Peer networking", "Hi, I'd love to connect!")
            st.success(f"Connection request sent to {target['name']}.")
            st.session_state.swipe_index = swipe_index + 1
            st.rerun()
    with b3:
        st.caption(f"{swipe_index + 1} of {len(filtered)}")

    st.markdown("</div>", unsafe_allow_html=True)
    st.caption(
        "Match explanations use profile information employees have chosen to share. "
        "Scores are guidance, not a measure of employee value or performance."
    )
