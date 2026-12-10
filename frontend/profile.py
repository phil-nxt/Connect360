import streamlit as st


def render(employee: dict) -> None:
    from repositories.employee_repository import EmployeeRepository

    employees_repo = EmployeeRepository()
    employee_id = employee["id"]
    profile = employees_repo.full_profile(employee_id)
    privacy = employees_repo.get_privacy_settings(employee_id)

    st.markdown('<div class="c360-eyebrow">You are in control</div>', unsafe_allow_html=True)
    st.markdown("## My profile & privacy")
    st.caption("Choose what you share, how people can find you and what recognition is visible.")

    left, right = st.columns(2)
    with left:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Opt-in profile &nbsp; <span class='c360-tag green'>Demo profile</span>", unsafe_allow_html=True)
        st.text_input("Display name", value=profile["name"], disabled=True)
        location = st.text_input("Location", value=profile["location"])
        skills_offer = st.text_input("Skills I can share", value=", ".join(profile["skills_offer"]))
        skills_develop = st.text_input("Skills I want to develop", value=", ".join(profile["skills_develop"]))
        interests = st.text_input("Interests", value=", ".join(profile["interests"]))
        if st.button("Save preferences", type="primary"):
            employees_repo.update_profile(employee_id, location=location)
            employees_repo.set_skills(employee_id, skills_offer.split(","), "offer")
            employees_repo.set_skills(employee_id, skills_develop.split(","), "develop")
            employees_repo.set_interests(employee_id, interests.split(","))
            st.success("Profile preferences saved.")
            st.rerun()
        st.markdown("</div>", unsafe_allow_html=True)

    with right:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Privacy controls")
        st.caption("These settings control what other employees and the matching engine can see.")
        discoverable = st.toggle("Discoverable by colleagues", value=bool(privacy["discoverable"]))
        show_skills = st.toggle("Show skills and interests", value=bool(privacy["show_skills"]))
        show_achievements = st.toggle("Show achievements publicly", value=bool(privacy["show_achievements"]))
        receive_recs = st.toggle("Receive opportunity suggestions", value=bool(privacy["receive_recommendations"]))
        if st.button("Save privacy settings"):
            employees_repo.update_privacy_settings(
                employee_id,
                discoverable=int(discoverable),
                show_skills=int(show_skills),
                show_achievements=int(show_achievements),
                receive_recommendations=int(receive_recs),
            )
            st.success("Privacy preferences updated.")
            st.rerun()
        st.markdown(
            '<div class="c360-callout">Private mentoring conversations, messages, availability and '
            "individual engagement history are not exposed to managers or analytics. Your profile "
            "information is used only to generate recommendations and aggregate, privacy-conscious "
            "engagement insights — never to rank you against colleagues.</div>",
            unsafe_allow_html=True,
        )
        st.markdown("</div>", unsafe_allow_html=True)
