from backend import deps  # noqa: F401

from fastapi import APIRouter
from pydantic import BaseModel

from repositories.gamification_repository import GamificationRepository
from services.gamification import evaluate_and_award_achievements

router = APIRouter(prefix="/api", tags=["play"])
_gamification = GamificationRepository()


class CheckinBody(BaseModel):
    employee_id: int
    work_mode: str
    goal: str
    note: str = ""


class QuizAttemptBody(BaseModel):
    employee_id: int
    selected_index: int


@router.get("/quizzes")
def list_quizzes():
    return _gamification.list_quizzes()


@router.get("/quizzes/{quiz_id}/questions")
def quiz_questions(quiz_id: int):
    return _gamification.questions_for_quiz(quiz_id)


@router.post("/quizzes/{quiz_id}/questions/{question_id}/attempt")
def attempt_question(quiz_id: int, question_id: int, body: QuizAttemptBody):
    question = next(
        (q for q in _gamification.questions_for_quiz(quiz_id) if q["id"] == question_id), None
    )
    if not question:
        return {"error": "question not found"}
    result = _gamification.record_quiz_attempt(
        quiz_id, question_id, body.employee_id, body.selected_index, question["correct_index"]
    )
    newly_earned = evaluate_and_award_achievements(body.employee_id) if result["is_correct"] else []
    result["newly_earned_stamps"] = newly_earned
    result["correct_index"] = question["correct_index"]
    return result


@router.post("/checkins")
def create_checkin(body: CheckinBody):
    checkin_id = _gamification.log_checkin(body.employee_id, body.work_mode, body.goal, body.note)
    newly_earned = evaluate_and_award_achievements(body.employee_id)
    return {"checkin_id": checkin_id, "newly_earned_stamps": newly_earned}


@router.get("/employees/{employee_id}/checkins")
def list_checkins(employee_id: int):
    return _gamification.checkins_for(employee_id)
