import streamlit as st

from frontend.bedrock_helper import explain


def render(employee: dict) -> None:
    from services.recommendation import recommend_opportunities
    from tools.community_missions import join_community, join_mission
    from tools.growth_knowledge import request_connection

    employee_id = employee["id"]

    st.markdown('<div class="c360-eyebrow">Your next best opportunity</div>', unsafe_allow_html=True)
    st.markdown("## Opportunity radar")
    st.caption("Activities selected around your interests, goals and preferred ways to connect.")

    opportunities = recommend_opportunities(employee_id)
    all_cards = opportunities["mentors"] + opportunities["communities"] + opportunities["missions"]

    if not all_cards:
        st.info("No open opportunities right now — check back soon.")
        return

    cols = st.columns(3)
    for i, card in enumerate(all_cards):
        with cols[i % 3]:
            st.markdown('<div class="c360-card">', unsafe_allow_html=True)
            icon = {"mentor": "🧠", "community": "🤝", "mission": "🚀"}[card["type"]]
            st.markdown(f"### {icon}")
            st.markdown(f"**{card['title']}**")
            st.markdown(f"<span class='c360-tag blue'>{card['score_percent']}% relevant</span>", unsafe_allow_html=True)
            why_text = ", ".join(card["why"])
            prompt = (
                f"In one short sentence (no percentages, no new facts), explain why this "
                f"opportunity is suggested, given: {why_text}."
            )
            st.markdown(f'<div class="c360-reason">{explain(prompt, why_text)}</div>', unsafe_allow_html=True)

            if card["type"] == "mentor":
                if st.button("I'm interested", key=f"opp_mentor_{card['target']['id']}", use_container_width=True):
                    request_connection(employee_id, card["target"]["id"], "Mentoring / learning exchange")
                    st.success(f"Request sent to {card['target']['name']}.")
            elif card["type"] == "community":
                if st.button("Join community", key=f"opp_comm_{card['target']['id']}", use_container_width=True):
                    join_community(employee_id, card["target"]["id"])
                    st.success(f"Joined {card['target']['name']}.")
                    st.rerun()
            elif card["type"] == "mission":
                if st.button("View / join mission", key=f"opp_mission_{card['target']['id']}", use_container_width=True):
                    join_mission(employee_id, card["target"]["id"])
                    st.success(f"Joined mission: {card['target']['title']}.")
                    st.session_state.page = "missions"
                    st.rerun()
            st.markdown("</div>", unsafe_allow_html=True)
