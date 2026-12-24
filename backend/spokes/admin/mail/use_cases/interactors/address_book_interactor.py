from ...adapter.inbound.api.v1.schema.address_book_schema import AddressBookEntry
from ...adapter.outbound.repositories.supabase_address_book_repository import (
    SupabaseAddressBookRepository,
)


class AddressBookService:

    def __init__(self):
        self.repository = SupabaseAddressBookRepository()

    def get_entries(self, access_token: str) -> list[AddressBookEntry]:
        """주소록에 필요한 필드만 골라 반환한다. 이메일이 없는 행은 제외한다."""
        return [
            AddressBookEntry(
                name=row["name"], email=row["email"], team=row["team"], role_=row["role_"]
            )
            for row in self.repository.find_all(access_token)
            if row["email"]
        ]
