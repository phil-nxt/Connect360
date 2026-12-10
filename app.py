import streamlit as st

from frontend.common import (
    current_employee,
    ensure_demo_db,
    inject_css,
    demo_role_switcher,
    maybe_show_checkin_dialog,
    render_sidebar,
    render_topbar,
)

st.set_page_config(page_title="Connect360 | Discover · Connect · Grow", layout="wide")
inject_css()
ensure_demo_db()

if "page" not in st.session_state:
    st.session_state.page = "home"

employee = current_employee()
render_sidebar(st.session_state.page)
demo_role_switcher(employee)
render_topbar(st.session_state.page, employee)
maybe_show_checkin_dialog(employee)

page = st.session_state.page

if page == "home":
    from frontend import home
    home.render(employee)
elif page == "people":
    from frontend import people
    people.render(employee)
elif page == "opportunities":
    from frontend import opportunities
    opportunities.render(employee)
elif page == "missions":
    from frontend import missions
    missions.render(employee)
elif page == "passport":
    from frontend import passport
    passport.render(employee)
elif page == "play":
    from frontend import play_learn
    play_learn.render(employee)
elif page == "growth":
    from frontend import growth
    growth.render(employee)
elif page == "knowledge":
    from frontend import knowledge
    knowledge.render(employee)
elif page == "insights":
    from frontend import insights
    insights.render(employee)
elif page == "profile":
    from frontend import profile
    profile.render(employee)
