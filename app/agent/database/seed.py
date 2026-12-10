"""Seed Connect360 with clearly-labelled fictional demonstration data, matching the
prototype's Ananya Jay end-to-end workflow. Safe to re-run: it resets the database first."""

import json
import os
import struct
import zlib
from pathlib import Path

from database.db import connection, init_db

# Where backend/routers/profile_media.py stores uploads — mirrored here so seeded posts land
# in the same place a real upload would, and the Home feed can render them immediately.
MEDIA_DIR = Path(
    os.environ.get("CONNECT360_MEDIA_DIR", Path(__file__).resolve().parents[3] / "backend" / "media_uploads")
)


def _solid_png(width: int, height: int, rgb: tuple[int, int, int]) -> bytes:
    """A minimal solid-color PNG, built by hand so seeding demo posts needs no image library."""
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    raw = (bytes([0, *rgb]) * width) * height  # filter byte 0 (none) + RGB per pixel, per row
    header = chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
    body = chunk(b"IDAT", zlib.compress(raw, 6))
    return b"\x89PNG\r\n\x1a\n" + header + body + chunk(b"IEND", b"")

EMPLOYEES = [
    # name, email, role_title, department, location, work_mode, user_role, bio, initials
    ("Ananya Jay", "ananya.jay@dentsu.com", "Program Manager", "Technology", "Bengaluru", "Hybrid", "employee",
     "Connects teams and helps complex initiatives move forward.", "AJ"),
    ("Daniel Kim", "daniel.kim@merkle.com", "AI Engineering Lead", "Technology", "London", "Remote", "employee",
     "Builds and mentors on practical GenAI patterns.", "DK"),
    ("Priya Menon", "priya.menon@dentsu.com", "Product Design Manager", "Product", "Mumbai", "Office", "employee",
     "Champions product strategy and design thinking.", "PM"),
    ("James Lee", "james.lee@merkle.com", "Data & Insights Director", "Technology", "Singapore", "Hybrid", "employee",
     "Analytics and data storytelling SME.", "JL"),
    ("Meera Raman", "meera.raman@merkle.com", "Cloud Architect", "Technology", "Chennai", "Remote", "employee",
     "Mentors emerging leaders on cloud and platform architecture.", "MR"),
    ("Sofia Alvarez", "sofia.alvarez@dentsu.com", "Creative Technologist", "Creative", "London", "Hybrid", "employee",
     "Explores creative and responsible AI applications.", "SA"),
    ("Arjun Rao", "arjun.rao@dentsu.com", "Agile Delivery Coach", "Technology", "Bengaluru", "Office", "employee",
     "Coaches delivery teams and runs knowledge-sharing circles.", "AR"),
    ("Saif Ahmed", "saif.ahmed@merkle.com", "Engineering Leader", "Technology", "London", "Office", "manager",
     "Leads the platform engineering group.", "SAh"),
    ("Lina Petrova", "lina.petrova@dentsu.com", "Marketing Analytics Lead", "Marketing", "Warsaw", "Remote", "employee",
     "Mentors on turning campaign data into a clear story.", "LP"),
    ("Tariq Hassan", "tariq.hassan@merkle.com", "Junior Software Engineer", "Technology", "Dubai", "Hybrid", "employee",
     "Early-career engineer growing into cloud and AI engineering.", "TH"),
    ("Noor Fatima", "noor.fatima@dentsu.com", "Associate Product Manager", "Product", "Karachi", "Remote", "employee",
     "Learning product strategy through real roadmap work.", "NF"),
    ("Carlos Ibarra", "carlos.ibarra@merkle.com", "Senior Data Scientist", "Technology", "Mexico City", "Remote", "employee",
     "Mentors on applied ML and responsible AI practice.", "CI"),
    ("Yuki Tanaka", "yuki.tanaka@dentsu.com", "Junior Creative Technologist", "Creative", "Tokyo", "Office", "employee",
     "Early-career creative technologist exploring responsible AI.", "YT"),
    ("Oluwaseun Bello", "oluwaseun.bello@merkle.com", "Engineering Manager", "Technology", "Lagos", "Hybrid", "manager",
     "Mentors engineers on technical leadership and delivery.", "OB"),
    ("Shivangi Bakshi", "shivangi.bakshi@dentsu.com", "Senior Business Analyst", "Technology", "Gurugram", "Hybrid", "employee",
     "Mentors on business analysis and stakeholder communication.", "SB"),
    ("Ronit Kumar", "ronit.kumar@dentsu.com", "Associate Software Engineer", "Technology", "Gurugram", "Office", "employee",
     "Early-career engineer growing into full-stack development.", "RK"),
    ("Hannah Schmidt", "hannah.schmidt@dentsu.com", "Senior UX Researcher", "Product", "Berlin", "Hybrid", "employee",
     "Runs discovery research and mentors on user interviewing.", "HS"),
    ("Kwame Asante", "kwame.asante@merkle.com", "DevOps Engineer", "Technology", "Accra", "Remote", "employee",
     "Automates delivery pipelines and loves sharing cloud shortcuts.", "KA"),
    ("Isabella Rossi", "isabella.rossi@dentsu.com", "Brand Strategy Lead", "Marketing", "Milan", "Office", "employee",
     "Shapes brand narratives and mentors on storytelling craft.", "IR"),
    ("Wei Zhang", "wei.zhang@merkle.com", "Senior Data Engineer", "Technology", "Shanghai", "Hybrid", "employee",
     "Builds data pipelines and mentors on practical data engineering.", "WZ"),
    ("Fatima Al-Sayed", "fatima.alsayed@dentsu.com", "Associate Creative Director", "Creative", "Dubai", "Office", "manager",
     "Leads creative concepting and coaches junior creatives.", "FA"),
    ("Liam O'Connor", "liam.oconnor@merkle.com", "Junior Data Analyst", "Technology", "Dublin", "Remote", "employee",
     "Early-career analyst building confidence in analytics storytelling.", "LO"),
    # HRBP / Admin — the only 5 accounts that can see the full employee directory and every
    # mentor/mentee match in Connect360, rather than just their own basic profile.
    ("Dana Osei", "dana.osei@dentsu.com", "People Operations Admin", "People", "Singapore", "Remote", "admin",
     "Administers Connect360 communities, missions and quizzes.", "DO"),
    ("Geetha Nair", "geetha.nair@dentsu.com", "HR Business Partner", "People", "Bengaluru", "Hybrid", "admin",
     "HRBP for the Technology program team.", "GN"),
    ("Meera Pillai", "meera.pillai@dentsu.com", "HR Business Partner", "People", "Mumbai", "Hybrid", "admin",
     "HRBP for Product and Creative teams.", "MP"),
    ("Robert Fox", "robert.fox@merkle.com", "HR Business Partner", "People", "London", "Office", "admin",
     "HRBP for Merkle's Technology organization.", "RF"),
    ("Aisha Khan", "aisha.khan@merkle.com", "People Operations Admin", "People", "Dubai", "Remote", "admin",
     "Administers Connect360 access and reporting for Merkle.", "AK"),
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
    "Meera Pillai": ["HR Partnering", "Career Coaching", "People Analytics"],
    "Robert Fox": ["HR Partnering", "Organizational Design", "Feedback"],
    "Aisha Khan": ["People Operations", "Reporting", "Access Administration"],
    "Lina Petrova": ["Marketing Analytics", "Campaign Measurement", "Data Storytelling"],
    "Tariq Hassan": ["JavaScript", "React"],
    "Noor Fatima": ["User Research", "Roadmapping"],
    "Carlos Ibarra": ["Machine Learning", "Python", "Data Storytelling"],
    "Yuki Tanaka": ["Motion Design", "Prototyping"],
    "Oluwaseun Bello": ["Technical Leadership", "Career Coaching", "Delivery"],
    "Shivangi Bakshi": ["Business Analysis", "Stakeholder Management", "Requirements Gathering"],
    "Ronit Kumar": ["JavaScript", "React"],
    "Hannah Schmidt": ["User Research", "Discovery Facilitation", "Design Thinking"],
    "Kwame Asante": ["DevOps", "CI/CD", "Cloud Automation"],
    "Isabella Rossi": ["Brand Strategy", "Storytelling", "Stakeholder Management"],
    "Wei Zhang": ["Data Engineering", "Python", "Cloud"],
    "Fatima Al-Sayed": ["Creative Direction", "Concepting", "Career Coaching"],
    "Liam O'Connor": ["SQL", "Data Visualization"],
}

SKILLS_DEVELOP = {
    "Ananya Jay": ["GenAI", "Product Strategy", "AI Engineering"],
    "Daniel Kim": ["Program Leadership"],
    "Priya Menon": ["AI Product Design"],
    "Tariq Hassan": ["Cloud", "Architecture", "AI Engineering"],
    "Noor Fatima": ["Product Strategy", "AI Product Design"],
    "Yuki Tanaka": ["Creative Technology", "Responsible AI"],
    "Ronit Kumar": ["Cloud", "System Design"],
    "Liam O'Connor": ["Data Storytelling", "Product Analytics"],
}

INTERESTS = {
    "Ananya Jay": ["GenAI", "Innovation", "Knowledge Sharing"],
    "Daniel Kim": ["Mentoring", "AI Governance", "Knowledge Sharing"],
    "Priya Menon": ["Product Strategy", "Cross-functional Learning"],
    "James Lee": ["AI Applications", "Community Contribution"],
    "Meera Raman": ["Leadership Development", "Platform Engineering"],
    "Sofia Alvarez": ["Responsible AI", "Cross-functional Innovation"],
    "Arjun Rao": ["Communities", "Knowledge Sharing"],
    "Geetha Nair": ["Leadership Development", "Career Coaching", "Mentoring"],
    "Saif Ahmed": ["Technical Leadership", "Cross-team Collaboration", "Mentoring"],
    "Dana Osei": ["Community Contribution", "Onboarding"],
    "Meera Pillai": ["Career Coaching", "People Analytics", "Mentoring"],
    "Robert Fox": ["Organizational Design", "Leadership Development"],
    "Aisha Khan": ["Community Contribution", "Onboarding"],
    "Lina Petrova": ["AI Applications", "Data Storytelling", "Mentoring"],
    "Tariq Hassan": ["GenAI", "Platform Engineering", "Career Growth"],
    "Noor Fatima": ["Product Strategy", "Cross-functional Learning", "Mentoring"],
    "Carlos Ibarra": ["AI Governance", "Responsible AI", "Knowledge Sharing"],
    "Yuki Tanaka": ["Responsible AI", "Cross-functional Innovation", "Mentoring"],
    "Oluwaseun Bello": ["Leadership Development", "Knowledge Sharing", "Communities"],
    "Shivangi Bakshi": ["Mentoring", "Knowledge Sharing", "Cross-functional Learning"],
    "Ronit Kumar": ["Career Growth", "Cloud", "Mentoring"],
    "Hannah Schmidt": ["User Research", "Mentoring", "Cross-functional Learning"],
    "Kwame Asante": ["Cloud", "Knowledge Sharing", "Automation"],
    "Isabella Rossi": ["Brand Strategy", "Mentoring", "Cross-functional Innovation"],
    "Wei Zhang": ["Data Engineering", "Cloud", "Knowledge Sharing"],
    "Fatima Al-Sayed": ["Creative Technology", "Mentoring", "Career Growth"],
    "Liam O'Connor": ["Career Growth", "Analytics", "Mentoring"],
}

LEARNING_GOALS = {
    "Ananya Jay": ["Develop AI engineering skills"],
    "Priya Menon": ["Grow product strategy craft"],
    "Tariq Hassan": ["Grow into a cloud architecture role"],
    "Noor Fatima": ["Develop product strategy craft"],
    "Yuki Tanaka": ["Grow into a creative technologist role"],
    "Ronit Kumar": ["Grow into a cloud and system design role"],
    "Liam O'Connor": ["Grow into a data storytelling role"],
}

MENTORING_PREFS = {
    # employee -> (is_mentor, is_mentee, preferred_mode)
    "Ananya Jay": (0, 1, "either"),
    "Daniel Kim": (1, 0, "virtual"),
    "Priya Menon": (1, 1, "either"),
    "James Lee": (1, 0, "either"),
    "Meera Raman": (1, 0, "virtual"),
    "Sofia Alvarez": (0, 1, "either"),
    "Arjun Rao": (1, 0, "in_person"),
    "Geetha Nair": (1, 0, "either"),
    "Saif Ahmed": (1, 0, "either"),
    "Dana Osei": (0, 0, "either"),
    "Meera Pillai": (1, 0, "either"),
    "Robert Fox": (1, 0, "either"),
    "Aisha Khan": (0, 0, "either"),
    "Lina Petrova": (1, 0, "virtual"),
    "Tariq Hassan": (0, 1, "virtual"),
    "Noor Fatima": (0, 1, "either"),
    "Carlos Ibarra": (1, 0, "virtual"),
    "Yuki Tanaka": (0, 1, "in_person"),
    "Oluwaseun Bello": (1, 0, "either"),
    "Shivangi Bakshi": (1, 0, "either"),
    "Ronit Kumar": (0, 1, "virtual"),
    "Hannah Schmidt": (1, 0, "either"),
    "Kwame Asante": (1, 0, "virtual"),
    "Isabella Rossi": (1, 0, "either"),
    "Wei Zhang": (1, 0, "virtual"),
    "Fatima Al-Sayed": (1, 0, "in_person"),
    "Liam O'Connor": (0, 1, "virtual"),
}

COMMUNITIES = [
    ("GenAI Builders Circle", "A small peer group exploring responsible GenAI use cases and prompt patterns.", "AI & Innovation"),
    ("Responsible AI Circle", "Exchange patterns, guardrails and practical examples for responsible AI adoption.", "AI & Innovation"),
    ("Creative Technology Showcase", "Explore how creative, data and engineering teams combine skills to solve problems.", "Cross-functional"),
    ("New Joiner Welcome Circle", "Help new colleagues find their people in their first 90 days.", "Onboarding"),
    ("Photography Collective", "Swap tips, gear advice and weekend shots with fellow shutterbugs.", "Hobby Clubs"),
    ("Book Lovers Lounge", "A casual monthly read-and-discuss circle for fiction and non-fiction fans.", "Hobby Clubs"),
    ("Runners & Cyclists Club", "Plan group runs, rides and share training routes across locations.", "Hobby Clubs"),
    ("Board Game Nights", "Weekly casual board and card game sessions, in-office and over video.", "Hobby Clubs"),
    ("Home Cooks & Bakers", "Share recipes, swap cooking hacks and trade kitchen wins and fails.", "Hobby Clubs"),
    ("Music Makers Circle", "For colleagues who play instruments, sing or just love talking music.", "Hobby Clubs"),
    ("Gardening & Plant Parents", "Trade plant care tips and show off your desk and balcony gardens.", "Hobby Clubs"),
    ("Plantation Club", "Organize and join tree-planting drives around our office locations.", "CSR Activity"),
    ("Social Responsibility Circle", "Plan and take part in community volunteering and outreach initiatives.", "CSR Activity"),
    ("Neighbourhood Cleanup Crew", "Local cleanup drives to keep our office neighbourhoods litter-free.", "CSR Activity"),
    ("Blood Donation & Health Camp Club", "Organize blood donation drives and basic health awareness camps.", "CSR Activity"),
    ("Education for All Volunteers", "Tutor and mentor underprivileged students in literacy and basic skills.", "CSR Activity"),
    ("Animal Welfare Club", "Support local shelters with adoption drives, supplies and volunteer visits.", "CSR Activity"),
    ("Elderly Care Outreach", "Visit and support elderly care homes with company and small comforts.", "CSR Activity"),
    ("Chess & Strategy Club", "Casual and competitive chess, bridge and strategy game sessions.", "Hobby Clubs"),
    ("Movie Buffs Circle", "Discuss films, swap recommendations and run the occasional watch party.", "Hobby Clubs"),
    ("Travel & Explorers Club", "Share trip stories, tips and plan the occasional group getaway.", "Hobby Clubs"),
    ("Sustainability & Zero-Waste Champions", "Run office recycling drives and share tips for cutting everyday waste.", "CSR Activity"),
    ("Food Donation & Hunger Relief Drive", "Organize food collection drives and volunteer shifts at local food banks.", "CSR Activity"),
    ("Women Empowerment Network", "Mentor and advocate for women in the community through skills workshops.", "CSR Activity"),
    ("Mental Health & Wellbeing Allies", "Peer-support circle raising awareness and running wellbeing check-in sessions.", "CSR Activity"),
    ("Digital Literacy for Seniors", "Teach basic digital skills to senior citizens in the local community.", "CSR Activity"),
    ("Disaster Relief Response Team", "Coordinate rapid volunteer and donation response when disasters strike nearby.", "CSR Activity"),
    ("Clean Water Access Initiative", "Fundraise and volunteer for clean water and sanitation projects in underserved areas.", "CSR Activity"),
    ("Financial Literacy for Communities", "Run free budgeting and savings workshops for local community groups.", "CSR Activity"),
    ("Yoga & Mindfulness Circle", "Guided breathing, stretching and mindfulness breaks to reset during the work week.", "Hobby Clubs"),
    ("Art & Sketching Studio", "Casual sketching sessions and sharing work-in-progress art, no experience required.", "Hobby Clubs"),
    ("Podcast & Storytelling Club", "Swap podcast recommendations and try your hand at audio storytelling.", "Hobby Clubs"),
    ("Weekend Hackers & Side Projects", "Show off weekend builds, side projects and tinkering of any kind.", "Hobby Clubs"),
    ("Tree Plantation & Urban Greening", "Plant and maintain trees around campuses and partner neighbourhoods.", "CSR Activity"),
    ("Special Needs Support Circle", "Volunteer with and fundraise for special-needs schools and care centers.", "CSR Activity"),
    ("Road Safety & Civic Awareness Drive", "Run road-safety and civic-awareness campaigns in the local community.", "CSR Activity"),
    ("E-Waste & Recycling Drive", "Collect and responsibly recycle old electronics from colleagues and neighbours.", "CSR Activity"),
    ("Girl Child Education Fund", "Raise funds and awareness to keep girls in school in underserved communities.", "CSR Activity"),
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
    ),
    (
        "Responsible AI basics",
        "AI & Innovation",
        [
            (
                "Before using an AI output in client work, what should you always do?",
                ["Ship it as-is to save time", "Review it for accuracy, bias and tone, then adapt it", "Only check it if the client complains"],
                1,
                "AI drafts need a human review pass for accuracy, bias and brand tone before they go anywhere near a client.",
            ),
            (
                "What's the best way to get useful output from a GenAI tool?",
                ["A single vague one-line prompt", "Give context, a clear goal and an example of what 'good' looks like", "Ask it to guess what you want"],
                1,
                "Context plus a concrete example of the desired output is what separates a useful draft from a generic one.",
            ),
            (
                "A colleague shares a slick AI-generated chart with numbers you can't verify. What's the right move?",
                ["Trust it, AI rarely gets numbers wrong", "Ask for the underlying data source before using it further", "Ignore it entirely"],
                1,
                "Always trace a number back to its source — AI can present a confident, wrong figure just as fluently as a correct one.",
            ),
        ],
    ),
]

MEDIA_POSTS = [
    # name, caption, (r,g,b), days_ago
    ("Ananya Jay", "Wrapped up a cross-market planning sync today — love how fast things move when remote and office folks get equal airtime. 🚀", (255, 79, 135), 0),
    ("Ananya Jay", "Small win: finally got our knowledge base template adopted by two more teams this week. 💡", (121, 85, 232), 4),
    ("Daniel Kim", "Shipped a GenAI prototype with the London team overnight — async collaboration for the win. 🤖✨", (69, 212, 202), 1),
    ("Daniel Kim", "Mentoring session #12 done. Watching a mentee go from 'scared of prompts' to shipping their own agent is the best part of this job. 🧭", (121, 85, 232), 6),
    ("Priya Menon", "New design system components are live! Swipe through the before/after on our product. 🎨", (255, 79, 135), 2),
    ("Priya Menon", "Facilitated a design-thinking workshop today — 14 people, zero awkward silences. Growth. 📈", (244, 199, 79), 7),
    ("James Lee", "Dashboard refresh is out — now with 40% fewer clicks to find what you need. Data storytelling in action. 📊", (69, 212, 202), 3),
    ("Meera Raman", "Platform migration milestone hit ahead of schedule. Huge shout out to the whole cloud crew. ☁️🙌", (121, 85, 232), 1),
    ("Meera Raman", "Mentoring circle this week covered microservices vs. monoliths — spicy debate, great questions. 🔥", (69, 212, 202), 8),
    ("Sofia Alvarez", "Prototyped an AI-assisted storyboard tool this week — creative + technical teams building together. 🎬", (255, 79, 135), 0),
    ("Sofia Alvarez", "Responsible AI office hours were packed today. So many good questions about bias in generated imagery. 🖼️", (244, 199, 79), 5),
    ("Arjun Rao", "Retro went long because the team had too many good ideas, not too many problems. That's the dream. 🏁", (69, 212, 202), 2),
    ("Arjun Rao", "Ran a knowledge-sharing circle on facilitation techniques — stealing all of this for my own meetings. 🧠", (121, 85, 232), 9),
    ("Saif Ahmed", "Platform engineering group hit a major reliability milestone this quarter. Proud of this team. 🛠️", (255, 79, 135), 3),
    ("Lina Petrova", "Turned a messy campaign dataset into a story the whole room understood in five minutes. That's the job. 📉➡️📈", (244, 199, 79), 1),
    ("Tariq Hassan", "First PR merged into the main cloud service today — small step, huge confidence boost. 🎉", (69, 212, 202), 0),
    ("Tariq Hassan", "Learned more about React suspense in one pairing session than a week of docs. Mentors are magic. ⚡", (121, 85, 232), 6),
    ("Noor Fatima", "Shadowed a roadmap prioritization session today — so much more nuance than I expected. 🗺️", (255, 79, 135), 4),
    ("Noor Fatima", "Wrote my first user story independently this week. Tiny milestone, big smile. ✍️", (244, 199, 79), 10),
    ("Carlos Ibarra", "Published a responsible-AI checklist for model evaluations — already seeing other teams adopt it. ✅", (69, 212, 202), 2),
    ("Yuki Tanaka", "Explored generative video tools for a client concept today — equal parts thrilling and terrifying. 🎥", (255, 79, 135), 1),
    ("Yuki Tanaka", "My first solo creative tech demo went better than expected! Nerves were real though. 😅", (121, 85, 232), 7),
    ("Oluwaseun Bello", "Promoted two engineers to senior this cycle — watching people grow is the actual job. 🌱", (244, 199, 79), 3),
    ("Shivangi Bakshi", "Stakeholder workshop today surfaced three blockers we didn't even know existed. Worth every minute. 🔍", (69, 212, 202), 5),
    ("Ronit Kumar", "Deployed my first full-stack feature end to end today. Coffee count: too high. Pride level: higher. ☕", (255, 79, 135), 0),
    ("Ronit Kumar", "Pairing with a senior engineer on debugging a race condition — learned more swearing-free patience than code. 😂", (244, 199, 79), 8),
    ("Dana Osei", "This week's community spotlight: the Photography Collective hit 40 members! Keep the shots coming. 📸", (121, 85, 232), 2),
    ("Geetha Nair", "Great batch of career conversations this week — so many people ready to stretch into new roles. 🚀", (69, 212, 202), 4),
    ("Meera Pillai", "Rolled out the updated onboarding buddy guide today — first-week feedback already looking brighter. 🌟", (255, 79, 135), 6),
    ("Robert Fox", "Sat in on three mentoring matches this week — the energy in those first conversations never gets old. 🤝", (244, 199, 79), 9),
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
        HOBBY_CLUB_MEMBERS = {
            4: ["Yuki Tanaka", "Carlos Ibarra"],
            5: ["Priya Menon", "Lina Petrova"],
            6: ["Arjun Rao", "Tariq Hassan", "Ronit Kumar"],
            7: ["Noor Fatima", "Shivangi Bakshi"],
            8: ["Meera Raman"],
            9: ["Oluwaseun Bello", "Saif Ahmed"],
        }
        for idx, members in HOBBY_CLUB_MEMBERS.items():
            for member in members:
                conn.execute(
                    "INSERT INTO community_members (community_id, employee_id) VALUES (?, ?)",
                    (community_ids[idx], employee_ids[member]),
                )

        CSR_CLUB_MEMBERS = {
            11: ["Kwame Asante", "Wei Zhang"],
            12: ["Hannah Schmidt", "Isabella Rossi"],
            13: ["Fatima Al-Sayed"],
            14: ["Liam O'Connor", "Daniel Kim"],
            15: ["Geetha Nair", "Meera Pillai"],
            16: ["Robert Fox"],
            17: ["Aisha Khan", "Dana Osei"],
            18: ["Arjun Rao", "Saif Ahmed"],
            19: ["Sofia Alvarez", "Yuki Tanaka"],
            20: ["James Lee", "Carlos Ibarra", "Noor Fatima"],
            21: ["Meera Raman", "Ronit Kumar"],
            22: ["Shivangi Bakshi", "Oluwaseun Bello"],
            23: ["Lina Petrova", "Hannah Schmidt"],
            24: ["Priya Menon", "Tariq Hassan"],
            25: ["Saif Ahmed", "Arjun Rao"],
            26: ["Daniel Kim", "Ananya Jay"],
            27: ["Geetha Nair", "Robert Fox"],
            28: ["Aisha Khan", "Dana Osei"],
            29: ["Yuki Tanaka", "Carlos Ibarra"],
            30: ["Noor Fatima", "Sofia Alvarez"],
            31: ["James Lee", "Meera Pillai"],
            32: ["Tariq Hassan", "Ronit Kumar"],
            33: ["Oluwaseun Bello", "Shivangi Bakshi"],
            34: ["Lina Petrova", "Noor Fatima"],
            35: ["Carlos Ibarra", "Yuki Tanaka"],
            36: ["Robert Fox", "Geetha Nair"],
            37: ["Dana Osei", "Meera Pillai"],
        }
        for idx, members in CSR_CLUB_MEMBERS.items():
            for member in members:
                conn.execute(
                    "INSERT INTO community_members (community_id, employee_id) VALUES (?, ?)",
                    (community_ids[idx], employee_ids[member]),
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

        MEDIA_DIR.mkdir(parents=True, exist_ok=True)
        for i, (name, caption, color, days_ago) in enumerate(MEDIA_POSTS):
            filename = f"seed-post-{i}.png"
            (MEDIA_DIR / filename).write_bytes(_solid_png(640, 360, color))
            conn.execute(
                """
                INSERT INTO employee_media (employee_id, media_type, filename, original_name, content_type, caption, created_at)
                VALUES (?, 'photo', ?, ?, 'image/png', ?, datetime('now', ?))
                """,
                (employee_ids[name], filename, filename, caption, f"-{days_ago} days"),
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
