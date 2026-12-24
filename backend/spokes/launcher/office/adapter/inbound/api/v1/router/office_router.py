from fastapi import APIRouter

from ..schema.office_schema import OfficeResponse
from ......use_cases.interactors.office_interactor import OfficeService

router = APIRouter(prefix="/admin")
office_service = OfficeService()


@router.get("/agents")
def get_agents() -> OfficeResponse:
    return office_service.get_office()
