import streamlit as st


def render(employee: dict) -> None:
    from repositories.gamification_repository import GamificationRepository
    from services.gamification import evaluate_and_award_achievements

    employee_id = employee["id"]
    gamification = GamificationRepository()

    st.markdown('<div class="c360-eyebrow">Play a little. Learn a lot.</div>', unsafe_allow_html=True)
    st.markdown("## Brain gym & team quests")
    st.caption("Short, optional games that spark curiosity and help colleagues learn together.")

    quizzes = gamification.list_quizzes()
    if not quizzes:
        st.info("No quizzes available yet.")
        return

    quiz = quizzes[0]
    questions = gamification.questions_for_quiz(quiz["id"])
    q_index = st.session_state.get("quiz_index", 0) % len(questions)
    question = questions[q_index]

    left, right = st.columns([1.3, 1])
    with left:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown(f"#### 🧠 {quiz['title']} &nbsp; <span class='c360-tag orange'>2 minutes</span>", unsafe_allow_html=True)
        st.markdown(f"**{question['question']}**")

        answered_key = f"answered_{question['id']}"
        selected = st.radio(
            "Choose an answer",
            options=list(range(len(question["options"]))),
            format_func=lambda i: f"{chr(65 + i)}. {question['options'][i]}",
            key=f"quiz_radio_{question['id']}",
            label_visibility="collapsed",
        )
        if st.button("Submit answer", disabled=st.session_state.get(answered_key, False)):
            result = gamification.record_quiz_attempt(quiz["id"], question["id"], employee_id, selected, question["correct_index"])
            st.session_state[answered_key] = True
            if result["is_correct"]:
                st.success(f"Correct! {question['explanation']}")
                newly_earned = evaluate_and_award_achievements(employee_id)
                if newly_earned:
                    st.toast(f"New stamp(s) unlocked: {newly_earned}")
            else:
                st.warning(f"Good try. {question['explanation']}")

        if st.button("Next brain spark →"):
            st.session_state.quiz_index = q_index + 1
            st.rerun()
        st.markdown("</div>", unsafe_allow_html=True)

    with right:
        st.markdown('<div class="c360-card">', unsafe_allow_html=True)
        st.markdown("#### Weekly team quest &nbsp; <span class='c360-tag green'>All work modes</span>", unsafe_allow_html=True)
        quests = [
            ("🌍", "Meet beyond your usual circle", "Have a 15-minute exchange with someone from another team, market or discipline.", "Connector stamp"),
            ("💡", "One useful thing, shared", "Share a shortcut, template, lesson or policy link that saves someone time.", "Knowledge Spark stamp"),
            ("🎤", "Conference confidence", "Practise a 30-second introduction and one thoughtful question before your next conference.", "Brave Voice stamp"),
        ]
        for icon, title, desc, stamp in quests:
            st.markdown(f"**{icon} {title}**")
            st.caption(desc)
            st.markdown(f"<span class='c360-tag blue'>Earn the {stamp}</span>", unsafe_allow_html=True)
            st.divider()
        st.markdown("</div>", unsafe_allow_html=True)

    st.markdown('<div class="c360-card">', unsafe_allow_html=True)
    st.markdown("#### Engagement game board &nbsp; <span class='c360-tag blue'>Demo league</span>", unsafe_allow_html=True)
    xp = gamification.total_xp(employee_id)
    st.progress(min(1.0, xp / 250), text=f"{xp} / 250 impact points to next level")
    st.caption("Complete meaningful activities, not clicks or screen time.")
    st.markdown("</div>", unsafe_allow_html=True)
