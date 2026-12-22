from pydantic import BaseModel


class AddressBookEntry(BaseModel):
    name: str | None
    email: str
    team: str | None
    role_: str | None
