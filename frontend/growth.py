import streamlit as st


def render(employee: dict) -> None:
    from repositories.employee_repository import EmployeeRepository
    from tools.growth_knowledge import get_conversation_starters, recommend_mentors_and_smes, request_mentoring_session

    employee_id = employee["id"]
    employees_repo = EmployeeRepository()
    managers = [e for e in employees_repo.list_all() if e["user_role"] == "manager"]

    st.markdown('<div class="c360-eyebrow">Make your next step visible</div>', unsafe_allow_html=True)
    st.markdown("## Growth & manager connect")
    st.caption("Find support, prepare for conversations and make office days more intentional.")

    left, right = st.columns(2)
    with left:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Manager connection slots &nbsp; <span class='c360-tag green'>Illustrative availability</span>", unsafe_allow_html=True)
        st.caption("Real calendar availability requires Outlook integration and manager consent.")
        for manager in managers:
            st.markdown(f"**{manager['name']} · {manager['role_title']}**")
            mode = st.radio("Mode", ["virtual", "in_person"], key=f"mode_{manager['id']}", horizontal=True)
            topic = st.text_input("Topic", key=f"topic_{manager['id']}", placeholder="Career direction, feedback, growth plan")
            if st.button(f"Request session with {manager['name'].split()[0]}", key=f"req_{manager['id']}"):
                request_mentoring_session(manager["id"], employee_id, mode, topic or "Career growth conversation")
                st.success("Request sent. No office attendance is required to access a manager.")
            st.divider()
        st.markdown("</div>", unsafe_allow_html=True)

    with right:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Mentor & SME matches &nbsp; <span class='c360-tag orange'>Opt-in</span>", unsafe_allow_html=True)
        for rec in recommend_mentors_and_smes(employee_id, limit=3)["recommendations"]:
            st.markdown(f"**{rec['name']} · {rec['role_title']}**")
            st.caption("; ".join(rec["why"]))
            if st.button(f"Request mentoring from {rec['name'].split()[0]}", key=f"mentor_req_{rec['employee_id']}"):
                request_mentoring_session(rec["employee_id"], employee_id, "virtual", "GenAI learning exchange")
                st.success("Mentoring request sent.")
            st.divider()
        st.markdown("</div>", unsafe_allow_html=True)

    left2, right2 = st.columns(2)
    with left2:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Your first 90 days at DGS")
        journey = [
            ("01", "Days 1-30 · Find your people", "Buddy, team map, key channels, policies, first welcome conversation."),
            ("02", "Days 31-60 · Find your rhythm", "Meet SMEs, join a tribe, learn delivery rituals and contribute a small win."),
            ("03", "Days 61-90 · Make your mark", "Share knowledge, explore a stretch opportunity and review growth with your manager."),
        ]
        for num, title, desc in journey:
            st.markdown(f"**{num} · {title}**")
            st.caption(desc)
        st.markdown("</div>", unsafe_allow_html=True)

    with right2:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Conversation coach")
        st.caption("A simple prompt to help you start a confident conversation.")
        for starter in get_conversation_starters()["starters"]:
            st.markdown(f'<div class="c360-reason">{starter}</div>', unsafe_allow_html=True)
        st.markdown("</div>", unsafe_allow_html=True)
