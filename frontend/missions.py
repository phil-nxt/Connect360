import streamlit as st


@st.dialog("Submit a contribution")
def _contribution_dialog(employee: dict, mission: dict) -> None:
    from tools.community_missions import submit_mission_contribution

    st.caption("Share something another colleague can reuse. XP is awarded after validation.")
    title = st.text_input("Contribution title", placeholder="e.g. Sprint planning checklist")
    description = st.text_area("What did you share and when is it useful?", height=120)
    if st.button("Submit for validation", type="primary"):
        if len(description.strip()) < 12:
            st.warning("Please add a little context so peers can assess usefulness.")
        else:
            submit_mission_contribution(employee["id"], mission["id"], title or "Shared reusable insight", description)
            st.success("Contribution submitted. XP will be added after validation.")
            st.rerun()


def render(employee: dict) -> None:
    from repositories.mission_repository import MissionRepository
    from tools.community_missions import join_mission
    from tools.gamification import validate_mission_contribution

    employee_id = employee["id"]
    missions_repo = MissionRepository()

    st.markdown('<div class="c360-eyebrow">Create impact together</div>', unsafe_allow_html=True)
    st.markdown("## Shared missions")
    st.caption("Small, time-bound activities that turn connection into useful contribution.")

    my_missions = missions_repo.missions_for(employee_id)
    my_mission_ids = {m["id"] for m in my_missions}
    all_open = missions_repo.list_all(status="open")

    if my_missions:
        mission = my_missions[0]
        left, right = st.columns([1.5, 1])
        with left:
            st.markdown('<div class="c360-card">', unsafe_allow_html=True)
            st.markdown(f"#### {mission['title']} &nbsp; <span class='c360-tag green'>In progress</span>", unsafe_allow_html=True)
            st.write(mission["description"])
            progress = missions_repo.mission_progress(mission["id"])
            st.progress(progress, text=f"{round(progress * 100)}% progress")
            st.markdown(
                f'<div class="c360-reason"><b>What counts as impact?</b><br>{mission["completion_criteria"]}</div>',
                unsafe_allow_html=True,
            )
            st.markdown(f"<span class='c360-tag blue'>{mission['points_available']} Impact XP</span>", unsafe_allow_html=True)
            if st.button("Submit a contribution", type="primary"):
                _contribution_dialog(employee, mission)
            st.markdown("</div>", unsafe_allow_html=True)

            contributions = missions_repo.contributions_for_mission(mission["id"])
            if contributions:
                st.markdown('<div class="c360-card">', unsafe_allow_html=True)
                st.markdown("#### Contributions")
                for c in contributions:
                    tag = {"pending": "orange", "validated": "green", "rejected": ""}[c["status"]]
                    st.markdown(f"**{c['title']}** — <span class='c360-tag {tag}'>{c['status']}</span>", unsafe_allow_html=True)
                    st.caption(c["description"])
                    if c["status"] == "pending" and employee["user_role"] in ("manager", "admin"):
                        if st.button(f"Validate #{c['id']}", key=f"validate_{c['id']}"):
                            result = validate_mission_contribution(c["id"], employee_id)
                            st.success(f"Validated. +{result['points_awarded']} XP awarded.")
                            st.rerun()
                st.markdown("</div>", unsafe_allow_html=True)

        with right:
            st.markdown('<div class="c360-card">', unsafe_allow_html=True)
            st.markdown("#### Mission team &nbsp; <span class='c360-tag'>Cross-location</span>", unsafe_allow_html=True)
            for member in missions_repo.members(mission["id"]):
                st.markdown(f"**{member['name']}**")
                st.caption(f"{member['location']} · {member['work_mode']}")
            st.markdown(
                '<div class="c360-callout">Remote and office participants complete the same brief and '
                "receive the same recognition for equivalent contributions.</div>",
                unsafe_allow_html=True,
            )
            st.markdown("</div>", unsafe_allow_html=True)

    st.markdown("#### Discover more missions")
    cols = st.columns(3)
    others = [m for m in all_open if m["id"] not in my_mission_ids]
    if not others:
        st.caption("You're already part of every open mission.")
    for i, m in enumerate(others):
        with cols[i % 3]:
            st.markdown('<div class="c360-card">', unsafe_allow_html=True)
            st.markdown(f"**{m['title']}**")
            st.caption(m["description"])
            st.markdown(f"<span class='c360-tag blue'>{m['points_available']} XP</span> <span class='c360-tag'>{m['difficulty']}</span>", unsafe_allow_html=True)
            if st.button("Join mission", key=f"join_mission_{m['id']}", use_container_width=True):
                join_mission(employee_id, m["id"])
                st.rerun()
            st.markdown("</div>", unsafe_allow_html=True)
