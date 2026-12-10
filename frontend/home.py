import streamlit as st

from frontend.bedrock_helper import explain


def render(employee: dict) -> None:
    from repositories.community_repository import CommunityRepository
    from repositories.connection_repository import ConnectionRepository
    from repositories.employee_repository import EmployeeRepository
    from repositories.gamification_repository import GamificationRepository
    from services.recommendation import recommend_opportunities

    employee_id = employee["id"]
    connections = ConnectionRepository()
    communities = CommunityRepository()
    gamification = GamificationRepository()
    skills = EmployeeRepository().get_skills(employee_id, "offer")

    st.markdown(
        '<div class="c360-banner"><b>✨ Your weekly connection moment is ready</b>'
        "<p>Log your hours, then take one small step towards people, learning or growth.</p></div>",
        unsafe_allow_html=True,
    )

    col1, col2 = st.columns([3, 1])
    with col1:
        st.markdown('<div class="c360-eyebrow">Your people. Your possibilities.</div>', unsafe_allow_html=True)
        st.markdown(f"## Good morning, {employee['name'].split()[0]} ✦")
        st.caption("Find the people and opportunities that help you grow and contribute.")
    with col2:
        st.write("")
        if st.button("Discover people →", type="primary", use_container_width=True):
            st.session_state.page = "people"
            st.rerun()

    c1, c2, c3, c4 = st.columns(4)
    stats = [
        ("Meaningful connections", connections.connection_count(employee_id), "◎"),
        ("Impact XP earned", gamification.total_xp(employee_id), "✧"),
        ("Communities joined", len(communities.communities_for(employee_id)), "◈"),
        ("Skills shared", len(skills), "✦"),
    ]
    for col, (label, value, icon) in zip([c1, c2, c3, c4], stats):
        with col:
            st.markdown(
                f'<div class="c360-card c360-stat"><div class="num">{value}</div>'
                f'<div class="label">{label}</div></div>',
                unsafe_allow_html=True,
            )

    left, right = st.columns([1.5, 1])
    with left:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Recommended for you &nbsp; <span class='c360-tag blue'>AI opportunity radar</span>", unsafe_allow_html=True)
        opportunities = recommend_opportunities(employee_id)
        cards = (
            opportunities["mentors"][:1] + opportunities["communities"][:1] + opportunities["missions"][:1]
        )
        if not cards:
            st.info("No recommendations yet — join a community or mission to get started.")
        for card in cards:
            why_text = ", ".join(card["why"])
            prompt = (
                f"In one short, warm sentence (no percentages, no new facts), explain to "
                f"{employee['name'].split()[0]} why '{card['title']}' is relevant, given these "
                f"reasons: {why_text}."
            )
            narrative = explain(prompt, why_text)
            st.markdown(
                f"**{card['title']}**  \n"
                f"<span class='c360-tag'>{card['score_percent']}% match</span>",
                unsafe_allow_html=True,
            )
            st.markdown(f'<div class="c360-reason">{narrative}</div>', unsafe_allow_html=True)
            st.divider()
        st.markdown("</div>", unsafe_allow_html=True)

    with right:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Your next small step &nbsp; <span class='c360-tag green'>Suggested</span>", unsafe_allow_html=True)
        st.markdown("### ☕")
        st.markdown("**Book a 30-minute knowledge exchange**")
        st.caption("Connect with a recommended mentor to explore one practical idea. Virtual or in-person, your choice.")
        if st.button("Explore mentors", use_container_width=True):
            st.session_state.page = "opportunities"
            st.rerun()
        st.caption("You choose what to share. Private conversations are never visible to managers.")
        st.markdown("</div>", unsafe_allow_html=True)

    st.markdown('<div class="c360-card">', unsafe_allow_html=True)
    st.markdown("#### Your contribution momentum")
    earned = gamification.earned_achievements(employee_id)
    cols = st.columns(3)
    labels = [a["name"] for a in earned[:3]] or ["Join a mission to start earning stamps"]
    for col, label in zip(cols, labels[:3] + [""] * (3 - len(labels[:3]))):
        with col:
            if label:
                st.markdown(f"**{label}**")
                st.markdown('<span class="c360-tag green">Earned</span>', unsafe_allow_html=True)
    st.markdown("</div>", unsafe_allow_html=True)

    st.markdown(
        "**Quick actions**  \n"
        "Discover people · Request a mentor session · Join a community · "
        "Explore missions · Submit a contribution · Complete weekly check-in"
    )
