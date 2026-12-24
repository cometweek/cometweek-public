from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from ......use_cases.interactors.address_book_interactor import AddressBookService
from .....outbound.repositories.supabase_address_book_repository import (
    AddressBookConfigError,
    AddressBookFetchError,
)
from ..schema.address_book_schema import AddressBookEntry

try:
    from shared.auth.adapter.inbound.api.v1.router.auth_router import require_admin
except ImportError:
    from backend.shared.auth.adapter.inbound.api.v1.router.auth_router import require_admin

router = APIRouter()


@router.get("/mail/address-book")
def get_address_book(
    access_token: Annotated[str, Depends(require_admin)],
) -> list[AddressBookEntry]:
    try:
        return AddressBookService().get_entries(access_token)
    except AddressBookConfigError as error:
        raise HTTPException(status_code=500, detail=str(error)) from error
    except AddressBookFetchError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
