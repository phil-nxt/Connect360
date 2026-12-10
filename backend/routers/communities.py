from backend import deps  # noqa: F401

from fastapi import APIRouter
from pydantic import BaseModel

from tools.community_missions import join_community, list_communities

router = APIRouter(prefix="/api/communities", tags=["communities"])


class JoinBody(BaseModel):
    employee_id: int


@router.get("")
def get_communities():
    return list_communities()


@router.post("/{community_id}/join")
def join(community_id: int, body: JoinBody):
    return join_community(body.employee_id, community_id)
