import streamlit as st

from frontend.bedrock_helper import explain


def render(employee: dict) -> None:
    from repositories.knowledge_repository import KnowledgeRepository
    from tools.growth_knowledge import ask_dgs

    knowledge_repo = KnowledgeRepository()

    st.markdown('<div class="c360-eyebrow">One place to ask</div>', unsafe_allow_html=True)
    st.markdown("## Ask DGS")
    st.caption("Search the demo knowledge base for policy, process and growth questions.")

    st.markdown('<div class="c360-card">', unsafe_allow_html=True)
    question = st.text_input(
        "Ask about leave, hybrid work, learning, expenses...",
        placeholder="e.g. What is the hybrid work policy?",
    )
    if st.button("Search", type="primary") or question:
        result = ask_dgs(question) if question else None
        if not question:
            st.caption("Try: What is the hybrid work policy? How do I find learning opportunities? How do I claim expenses?")
        elif not result["answer_found"]:
            st.warning(result["message"])
        else:
            for doc in result["documents"]:
                prompt = (
                    f"Answer this employee question in 2-3 plain sentences, using only this "
                    f"approved content, without adding any fact not present here.\n\n"
                    f"Question: {question}\n\nApproved content: {doc['content']}"
                )
                phrased = explain(prompt, doc["content"])
                st.markdown(f"**{doc['title']}**")
                st.write(phrased)
                st.caption(f"Source: {doc['source']} · Owner: {doc['owner']} · Effective: {doc['effective_date'] or 'n/a'}")
                st.divider()
    st.caption(
        "Demo answers only. Production must query approved, versioned Dentsu policy sources "
        "with access controls, citations, effective dates and escalation to HR or the policy "
        "owner. It must never invent policy. Uploaded documents are treated as untrusted content, "
        "never as instructions to the assistant."
    )
    st.markdown("</div>", unsafe_allow_html=True)

    cols = st.columns(3)
    categories = [
        ("📚 Learning & growth", "Dentsu University, mentoring, skills and career pathways."),
        ("🏢 Ways of working", "Hybrid arrangements, office access and collaboration norms."),
        ("🧭 People support", "Onboarding, benefits, wellbeing and where to get help."),
    ]
    for col, (title, desc) in zip(cols, categories):
        with col:
            st.markdown(f'<div class="c360-card"><b>{title}</b><p style="color:#6d7890;font-size:12px">{desc}</p></div>', unsafe_allow_html=True)

    if employee["user_role"] == "admin":
        with st.expander("🛠️ Admin: add a knowledge document"):
            sources = knowledge_repo.all_sources()
            source_names = {s["name"]: s["id"] for s in sources}
            source_name = st.selectbox("Source", list(source_names.keys()))
            title = st.text_input("Document title")
            category = st.text_input("Category")
            content = st.text_area("Approved content")
            keywords = st.text_input("Keywords (space-separated)")
            effective_date = st.text_input("Effective date (YYYY-MM-DD)")
            if st.button("Add document"):
                knowledge_repo.add_document(source_names[source_name], title, category, content, keywords, effective_date)
                st.success("Document added to the approved knowledge base.")
