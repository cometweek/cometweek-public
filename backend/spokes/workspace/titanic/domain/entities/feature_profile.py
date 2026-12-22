from pydantic import BaseModel


class HandlingOption(BaseModel):
    value: str
    label: str



