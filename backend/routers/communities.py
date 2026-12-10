from backend import deps  # noqa: F401

from fastapi import APIRouter
from pydantic import BaseModel

from repositories.community_repository import CommunityRepository
from tools.community_missions import join_community, leave_community, list_communities

router = APIRouter(prefix="/api/communities", tags=["communities"])

_communities = CommunityRepository()


class JoinBody(BaseModel):
    employee_id: int


@router.get("")
def get_communities(employee_id: int | None = None):
    result = list_communities()
    joined_ids = {c["id"] for c in _communities.communities_for(employee_id)} if employee_id is not None else set()
    for community in result["communities"]:
        community["is_member"] = community["id"] in joined_ids
        community["members_preview"] = _communities.members_preview(community["id"])
    return result


@router.post("/{community_id}/join")
def join(community_id: int, body: JoinBody):
    return join_community(body.employee_id, community_id)


@router.post("/{community_id}/leave")
def leave(community_id: int, body: JoinBody):
    return leave_community(body.employee_id, community_id)
