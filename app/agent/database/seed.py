"""Seed Connect360 with clearly-labelled fictional demonstration data, matching the
prototype's Ananya Jay end-to-end workflow. Safe to re-run: it resets the database first."""

import json

from database.db import connection, init_db

EMPLOYEES = [
    # name, email, role_title, department, location, work_mode, user_role, bio, initials
    ("Ananya Jay", "ananya.jay@dentsu.example", "Program Manager", "Technology", "Bengaluru", "Hybrid", "employee",
     "Connects teams and helps complex initiatives move forward.", "AJ"),
    ("Daniel Kim", "daniel.kim@dentsu.example", "AI Engineering Lead", "Technology", "London", "Remote", "employee",
     "Builds and mentors on practical GenAI patterns.", "DK"),
    ("Priya Menon", "priya.menon@dentsu.example", "Product Design Manager", "Product", "Mumbai", "Office", "employee",
     "Champions product strategy and design thinking.", "PM"),
    ("James Lee", "james.lee@dentsu.example", "Data & Insights Director", "Technology", "Singapore", "Hybrid", "employee",
     "Analytics and data storytelling SME.", "JL"),
    ("Meera Raman", "meera.raman@dentsu.example", "Cloud Architect", "Technology", "Chennai", "Remote", "employee",
     "Mentors emerging leaders on cloud and platform architecture.", "MR"),
    ("Sofia Alvarez", "sofia.alvarez@dentsu.example", "Creative Technologist", "Creative", "London", "Hybrid", "employee",
     "Explores creative and responsible AI applications.", "SA"),
    ("Arjun Rao", "arjun.rao@dentsu.example", "Agile Delivery Coach", "Technology", "Bengaluru", "Office", "employee",
     "Coaches delivery teams and runs knowledge-sharing circles.", "AR"),
    ("Geetha Nair", "geetha.nair@dentsu.example", "People Manager", "People", "Bengaluru", "Hybrid", "manager",
     "People manager for the Technology program team.", "GN"),
    ("Saif Ahmed", "saif.ahmed@dentsu.example", "Engineering Leader", "Technology", "London", "Office", "manager",
     "Leads the platform engineering group.", "SAh"),
    ("Dana Osei", "dana.osei@dentsu.example", "People Operations Admin", "People", "Singapore", "Remote", "admin",
     "Administers Connect360 communities, missions and quizzes.", "DO"),
]

SKILLS_OFFER = {
    "Ananya Jay": ["Program Management", "Agile", "Stakeholder Management", "Knowledge Sharing"],
    "Daniel Kim": ["GenAI", "Python", "AI Governance"],
    "Priya Menon": ["UX", "Design Thinking", "Product Strategy"],
    "James Lee": ["Power BI", "Data Storytelling", "Analytics"],
    "Meera Raman": ["Cloud", "Architecture", "Platform"],
    "Sofia Alvarez": ["Creative Technology", "Innovation", "Responsible AI"],
    "Arjun Rao": ["Agile Coaching", "Delivery", "Facilitation"],
    "Geetha Nair": ["Career Coaching", "Feedback", "Growth Planning"],
    "Saif Ahmed": ["Product Exposure", "Cross-team Collaboration", "Technical Leadership"],
}

SKILLS_DEVELOP = {
    "Ananya Jay": ["GenAI", "Product Strategy", "AI Engineering"],
    "Daniel Kim": ["Program Leadership"],
    "Priya Menon": ["AI Product Design"],
}

INTERESTS = {
    "Ananya Jay": ["GenAI", "Innovation", "Knowledge Sharing"],
    "Daniel Kim": ["Mentoring", "AI Governance", "Knowledge Sharing"],
    "Priya Menon": ["Product Strategy", "Cross-functional Learning"],
    "James Lee": ["AI Applications", "Community Contribution"],
    "Meera Raman": ["Leadership Development", "Platform Engineering"],
    "Sofia Alvarez": ["Responsible AI", "Cross-functional Innovation"],
    "Arjun Rao": ["Communities", "Knowledge Sharing"],
}

LEARNING_GOALS = {
    "Ananya Jay": ["Develop AI engineering skills"],
    "Priya Menon": ["Grow product strategy craft"],
}

MENTORING_PREFS = {
    # employee -> (is_mentor, is_mentee, preferred_mode)
    "Ananya Jay": (0, 1, "either"),
    "Daniel Kim": (1, 0, "virtual"),
    "Priya Menon": (1, 1, "either"),
    "James Lee": (1, 0, "either"),
    "Meera Raman": (1, 0, "virtual"),
    "Sofia Alvarez": (0, 0, "either"),
    "Arjun Rao": (1, 0, "in_person"),
}

COMMUNITIES = [
    ("GenAI Builders Circle", "A small peer group exploring responsible GenAI use cases and prompt patterns.", "AI & Innovation"),
    ("Responsible AI Circle", "Exchange patterns, guardrails and practical examples for responsible AI adoption.", "AI & Innovation"),
    ("Creative Technology Showcase", "Explore how creative, data and engineering teams combine skills to solve problems.", "Cross-functional"),
    ("New Joiner Welcome Circle", "Help new colleagues find their people in their first 90 days.", "Onboarding"),
]

MISSIONS = [
    (
        "Make knowledge reusable",
        "Share one practical delivery tip, template or workflow that another colleague can reuse.",
        "Knowledge Sharing", 5, "easy", 30,
        "A contribution is counted when it is submitted with context and acknowledged as useful by a participant.",
    ),
    (
        "Help a new joiner",
        "Welcome a new colleague and help them find their people in week one.",
        "Onboarding", 5, "easy", 25,
        "Submit a short note describing the support you gave a new joiner.",
    ),
    (
        "Solve a cross-team challenge",
        "Collaborate with another department to unblock a shared challenge.",
        "Collaboration", 10, "medium", 40,
        "Describe the challenge, the teams involved, and the outcome.",
    ),
    (
        "Share a useful AI productivity practice",
        "Share an AI workflow tip that saves a colleague meaningful time.",
        "AI & Innovation", 5, "easy", 30,
        "Describe the practice and when it helps.",
    ),
]

ACHIEVEMENTS = [
    ("first_hello", "First Hello", "Make your first meaningful connection.", "🌟", "connection_count", "1"),
    ("bridge_builder", "Bridge Builder", "Connect across teams or departments.", "🤝", "cross_team_connection", "1"),
    ("knowledge_spark", "Knowledge Spark", "Share a validated, reusable insight.", "💡", "validated_contribution", "1"),
    ("growth_guide", "Growth Guide", "Give or receive a mentoring session.", "🧭", "mentoring_session", "1"),
    ("tribe_spirit", "Tribe Spirit", "Join or create a community.", "🌈", "community_membership", "1"),
    ("office_energy", "Office Energy", "Contribute to an in-office or hybrid moment.", "🏢", "office_checkin", "1"),
    ("brave_voice", "Brave Voice", "Answer a Play & Learn brain spark correctly.", "🎤", "quiz_correct", "1"),
    ("curious_mind", "Curious Mind", "Complete a brain spark quiz.", "🧠", "quiz_correct", "1"),
    ("good_neighbour", "Good Neighbour", "Build multiple meaningful connections.", "💚", "connection_count", "2"),
    ("first_90_days", "First 90 Days", "Complete a weekly check-in milestone.", "🚀", "checkin_count", "1"),
    ("hybrid_connector", "Hybrid Connector", "Connect across different work modes.", "🔄", "cross_mode_connection", "1"),
    ("opportunity_maker", "Opportunity Maker", "Create a mission or community for others.", "✨", "created_activity", "1"),
]

QUIZZES = [
    (
        "Hybrid meeting inclusion",
        "Hybrid Work",
        [
            (
                "Which habit makes a hybrid meeting more inclusive?",
                ["Only invite people in the office", "Share context in advance and make space for remote voices", "Keep decisions in hallway conversations"],
                1,
                "Send context before the meeting, invite remote voices early and capture decisions where everyone can find them.",
            ),
            (
                "A new joiner is unsure whom to ask. What helps most?",
                ["Tell them to search every channel", "Give them a buddy and a simple people map", "Wait until the next town hall"],
                1,
                "A named buddy plus a people map reduces friction and helps new colleagues build confidence.",
            ),
            (
                "What is a useful conference networking opener?",
                ["What do you do? then walk away", "What challenge is your team exploring right now?", "Can you give me a job?"],
                1,
                "An open question creates a two-way conversation. Listen for a shared challenge or interest.",
            ),
        ],
    )
]

KNOWLEDGE_SOURCES = [
    ("DGS Ways of Working Policy", "People / HR", "2026-01-01", "https://intranet.dentsu.example/policies/ways-of-working"),
    ("Local HR Policy Handbook", "People / HR", "2025-10-01", "https://intranet.dentsu.example/policies/hr-handbook"),
    ("Dentsu University Catalogue", "Learning & Development", "2026-01-01", "https://intranet.dentsu.example/learning/catalogue"),
    ("Expenses and Travel Policy", "Finance / Travel", "2025-11-15", "https://intranet.dentsu.example/policies/expenses"),
    ("DGS Onboarding Guide", "People / HR", "2025-09-01", "https://intranet.dentsu.example/onboarding"),
]

KNOWLEDGE_DOCS = [
    (0, "Hybrid and remote working", "Hybrid Work",
     "Employees may work in a hybrid pattern agreed with their manager. Remote and office colleagues receive equivalent recognition, activity choices and reward rules under Connect360.",
     "hybrid remote wfh office work mode", "2026-01-01"),
    (1, "Leave and time off", "Leave",
     "Leave entitlements and approval steps depend on your employing market. Submit requests through the local HR portal with manager approval.",
     "leave holiday vacation sick time off", "2025-10-01"),
    (2, "Learning and development", "Learning",
     "Dentsu University offers role-based learning paths, SME-led sessions and mentoring. Add a learning goal to your Connect360 profile to receive matching opportunities.",
     "learning course training university skill development", "2026-01-01"),
    (3, "Expenses and travel", "Expenses",
     "Use the approved market expense and travel process. Confirm spend limits, receipt requirements and pre-approval before booking or claiming.",
     "expense claim travel reimbursement", "2025-11-15"),
    (4, "New joiner onboarding", "Onboarding",
     "The recommended 90-day path includes a buddy, a team and stakeholder map, essential systems and policies, learning opportunities, and a first meaningful contribution.",
     "new joiner onboarding buddy first day 90 days", "2025-09-01"),
]


def seed(reset: bool = True) -> None:
    init_db(reset=reset)
    with connection() as conn:
        employee_ids: dict[str, int] = {}
        for name, email, role_title, department, location, work_mode, user_role, bio, initials in EMPLOYEES:
            cur = conn.execute(
                """
                INSERT INTO employees (name, email, role_title, department, location, work_mode, user_role, bio, avatar_initials)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (name, email, role_title, department, location, work_mode, user_role, bio, initials),
            )
            employee_ids[name] = cur.lastrowid
            conn.execute("INSERT INTO privacy_settings (employee_id) VALUES (?)", (cur.lastrowid,))

        for name, skills in SKILLS_OFFER.items():
            for skill in skills:
                conn.execute(
                    "INSERT OR IGNORE INTO employee_skills (employee_id, skill, skill_type) VALUES (?, ?, 'offer')",
                    (employee_ids[name], skill),
                )
        for name, skills in SKILLS_DEVELOP.items():
            for skill in skills:
                conn.execute(
                    "INSERT OR IGNORE INTO employee_skills (employee_id, skill, skill_type) VALUES (?, ?, 'develop')",
                    (employee_ids[name], skill),
                )
        for name, interests in INTERESTS.items():
            for interest in interests:
                conn.execute(
                    "INSERT OR IGNORE INTO employee_interests (employee_id, interest) VALUES (?, ?)",
                    (employee_ids[name], interest),
                )
        for name, goals in LEARNING_GOALS.items():
            for goal in goals:
                conn.execute(
                    "INSERT INTO learning_goals (employee_id, goal) VALUES (?, ?)", (employee_ids[name], goal)
                )
        for name, (is_mentor, is_mentee, mode) in MENTORING_PREFS.items():
            conn.execute(
                "INSERT INTO mentoring_preferences (employee_id, is_mentor, is_mentee, preferred_mode) VALUES (?, ?, ?, ?)",
                (employee_ids[name], is_mentor, is_mentee, mode),
            )

        community_ids = []
        for cname, description, category in COMMUNITIES:
            cur = conn.execute(
                "INSERT INTO communities (name, description, category, created_by) VALUES (?, ?, ?, ?)",
                (cname, description, category, employee_ids["Dana Osei"]),
            )
            community_ids.append(cur.lastrowid)
        for member in ["Daniel Kim", "Sofia Alvarez", "James Lee"]:
            conn.execute(
                "INSERT INTO community_members (community_id, employee_id) VALUES (?, ?)",
                (community_ids[0], employee_ids[member]),
            )

        mission_ids = []
        for title, description, category, duration, difficulty, points, criteria in MISSIONS:
            cur = conn.execute(
                """
                INSERT INTO missions (title, description, category, duration_days, difficulty, points_available, completion_criteria, status, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)
                """,
                (title, description, category, duration, difficulty, points, criteria, employee_ids["Dana Osei"]),
            )
            mission_ids.append(cur.lastrowid)
        for member in ["Ananya Jay", "Daniel Kim", "Priya Menon", "James Lee"]:
            conn.execute(
                "INSERT INTO mission_members (mission_id, employee_id) VALUES (?, ?)",
                (mission_ids[0], employee_ids[member]),
            )

        for code, name, description, icon, criteria_type, criteria_value in ACHIEVEMENTS:
            conn.execute(
                "INSERT INTO achievements (code, name, description, icon, criteria_type, criteria_value) VALUES (?, ?, ?, ?, ?, ?)",
                (code, name, description, icon, criteria_type, criteria_value),
            )

        for title, category, questions in QUIZZES:
            cur = conn.execute(
                "INSERT INTO quizzes (title, category, created_by) VALUES (?, ?, ?)",
                (title, category, employee_ids["Dana Osei"]),
            )
            quiz_id = cur.lastrowid
            for question, options, correct_index, explanation in questions:
                conn.execute(
                    "INSERT INTO quiz_questions (quiz_id, question, options_json, correct_index, explanation) VALUES (?, ?, ?, ?, ?)",
                    (quiz_id, question, json.dumps(options), correct_index, explanation),
                )

        source_ids = []
        for name, owner, effective_date, url in KNOWLEDGE_SOURCES:
            cur = conn.execute(
                "INSERT INTO knowledge_sources (name, owner, effective_date, url) VALUES (?, ?, ?, ?)",
                (name, owner, effective_date, url),
            )
            source_ids.append(cur.lastrowid)
        for source_idx, title, category, content, keywords, effective_date in KNOWLEDGE_DOCS:
            conn.execute(
                """
                INSERT INTO knowledge_documents (source_id, title, category, content, keywords, effective_date)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (source_ids[source_idx], title, category, content, keywords, effective_date),
            )

        # A couple of starting-state transactions/connections so the demo isn't a cold start.
        ananya_id = employee_ids["Ananya Jay"]
        arjun_id = employee_ids["Arjun Rao"]
        a, b = sorted([ananya_id, arjun_id])
        conn.execute("INSERT OR IGNORE INTO connections (employee_a_id, employee_b_id) VALUES (?, ?)", (a, b))
        conn.execute(
            "INSERT INTO points_transactions (employee_id, points, reason, source_type, source_id) VALUES (?, 25, 'Shared delivery checklist', 'seed', 1)",
            (ananya_id,),
        )
        conn.execute(
            "INSERT INTO points_transactions (employee_id, points, reason, source_type, source_id) VALUES (?, 30, 'Cross-market mentoring', 'seed', 2)",
            (ananya_id,),
        )
        conn.execute(
            "INSERT INTO points_transactions (employee_id, points, reason, source_type, source_id) VALUES (?, 20, 'Helped peer with Agile planning', 'seed', 3)",
            (ananya_id,),
        )

    print(f"Seeded Connect360 demo data: {len(EMPLOYEES)} employees, {len(COMMUNITIES)} communities, {len(MISSIONS)} missions.")


if __name__ == "__main__":
    seed(reset=True)
