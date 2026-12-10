import pandas as pd
import streamlit as st


def render(employee: dict) -> None:
    from services.analytics import engagement_summary

    st.markdown('<div class="c360-eyebrow">Healthy participation, not surveillance</div>', unsafe_allow_html=True)
    st.markdown("## Engagement insights")
    st.caption("Aggregate view of connection and contribution. No individual productivity scores or private activity tracking.")

    if employee["user_role"] not in ("manager", "admin"):
        st.warning(
            "This page is restricted to managers and administrators. Switch to a manager or "
            "admin demo user in the sidebar to view aggregate engagement insights."
        )
        return

    summary = engagement_summary()

    c1, c2, c3, c4 = st.columns(4)
    stats = [
        ("Active employees", summary["active_employees"]),
        ("Meaningful connections", summary["meaningful_connections"]),
        ("Knowledge contributions", summary["knowledge_contributions"]),
        ("Mission completion", f"{summary['mission_completion_rate']}%"),
    ]
    for col, (label, value) in zip([c1, c2, c3, c4], stats):
        with col:
            st.markdown(f'<div class="c360-card c360-stat"><div class="num">{value}</div><div class="label">{label}</div></div>', unsafe_allow_html=True)

    left, right = st.columns(2)
    with left:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Participation by work arrangement &nbsp; <span class='c360-tag green'>Illustrative</span>", unsafe_allow_html=True)
        df = pd.DataFrame(
            {"Work mode": list(summary["participation_by_work_mode"].keys()),
             "Participation": list(summary["participation_by_work_mode"].values())}
        ).set_index("Work mode")
        st.bar_chart(df)
        st.markdown("</div>", unsafe_allow_html=True)
    with right:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Contribution mix &nbsp; <span class='c360-tag'>Illustrative</span>", unsafe_allow_html=True)
        df2 = pd.DataFrame(
            {"Activity": list(summary["contribution_mix"].keys()),
             "Count": list(summary["contribution_mix"].values())}
        ).set_index("Activity")
        st.bar_chart(df2)
        st.markdown("</div>", unsafe_allow_html=True)

    left2, right2 = st.columns(2)
    with left2:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Department breakdown")
        st.dataframe(pd.DataFrame(summary["department_breakdown"]), hide_index=True, use_container_width=True)
        st.markdown("</div>", unsafe_allow_html=True)
    with right2:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Location breakdown")
        st.dataframe(pd.DataFrame(summary["location_breakdown"]), hide_index=True, use_container_width=True)
        st.markdown("</div>", unsafe_allow_html=True)

    st.markdown('<div class="c360-card">', unsafe_allow_html=True)
    st.markdown("#### Inclusion guardrails")
    g1, g2, g3 = st.columns(3)
    with g1:
        st.markdown("**Comparable effort**")
        st.caption("Same activity choices and reward rules for remote and office colleagues.")
    with g2:
        st.markdown("**Privacy first**")
        st.caption("Aggregate reporting only; no manager view into private interactions.")
    with g3:
        st.markdown("**Quality over quantity**")
        st.caption("Validated outcomes, not logins, likes, time online or message counts.")
    st.markdown("</div>", unsafe_allow_html=True)
