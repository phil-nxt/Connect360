from tools._compat import tool

from repositories.community_repository import CommunityRepository
from repositories.mission_repository import MissionRepository
from services.activity import log_activity

_communities = CommunityRepository()
_missions = MissionRepository()


@tool
def list_communities() -> dict:
    """List all communities with member counts."""
    return {"communities": _communities.list_all()}


@tool
def join_community(employee_id: int, community_id: int) -> dict:
    """Join an employee into a community by id. Idempotent — joining twice has no extra effect.

    Args:
        employee_id: the employee joining.
        community_id: the community to join.
    """
    _communities.join(community_id, employee_id)
    log_activity(employee_id, "join_community", f"community_id={community_id}", "joined")
    return {"community_id": community_id, "member_count": _communities.member_count(community_id)}


@tool
def leave_community(employee_id: int, community_id: int) -> dict:
    """Remove an employee from a community by id. Idempotent — leaving when not a member has no effect.

    Args:
        employee_id: the employee leaving.
        community_id: the community to leave.
    """
    _communities.leave(community_id, employee_id)
    log_activity(employee_id, "leave_community", f"community_id={community_id}", "left")
    return {"community_id": community_id, "member_count": _communities.member_count(community_id)}


@tool
def list_missions(status: str = "open") -> dict:
    """List shared missions, optionally filtered by status (open, in_progress, completed, archived).

    Args:
        status: mission status filter.
    """
    return {"missions": _missions.list_all(status=status)}


@tool
def join_mission(employee_id: int, mission_id: int) -> dict:
    """Join an employee into a shared mission as a contributor.

    Args:
        employee_id: the employee joining.
        mission_id: the mission to join.
    """
    _missions.join(mission_id, employee_id)
    log_activity(employee_id, "join_mission", f"mission_id={mission_id}", "joined")
    return {"mission_id": mission_id, "members": _missions.members(mission_id)}


@tool
def submit_mission_contribution(employee_id: int, mission_id: int, title: str, description: str) -> dict:
    """Submit a contribution to a shared mission for peer/manager validation. No XP is granted
    at submission time — only after validate_mission_contribution confirms it was useful.

    Args:
        employee_id: the employee submitting the contribution.
        mission_id: the mission being contributed to.
        title: short title of the contribution.
        description: what was shared and why/when it is useful.
    """
    contribution_id = _missions.submit_contribution(mission_id, employee_id, title, description)
    log_activity(employee_id, "submit_mission_contribution", f"mission_id={mission_id}", f"contribution_id={contribution_id}")
    return {"contribution_id": contribution_id, "status": "pending_validation"}


@tool
def mission_progress(mission_id: int) -> dict:
    """Return a mission's validated-contribution progress ratio and member list.

    Args:
        mission_id: the mission id.
    """
    return {
        "mission": _missions.get_by_id(mission_id),
        "progress": _missions.mission_progress(mission_id),
        "members": _missions.members(mission_id),
        "contributions": _missions.contributions_for_mission(mission_id),
    }
