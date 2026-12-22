
from abc import ABC, abstractmethod

from backend.spokes.workspace.titanic.adapter.inbound.api.v1.schema.titanic_schema import FeatureProfile



class ExtractService(ABC):

    @abstractmethod
    def extract_train_data(
            self, data: list[dict[str, str]] | None = None
        ) -> list[dict[str, str]]:
         ...
    
    @abstractmethod
    def get_titanic_summary(self) -> dict[str, int | float]:
        ...

    @abstractmethod
    def extract_train_data(
                self, data: list[dict[str, str]] | None = None
    ) -> list[dict[str, int | float]]:
        ...

    @abstractmethod
    def get_feature_profiles(self) -> list[FeatureProfile]:
        ...

    @abstractmethod
    def get_derived_feature_profiles(self) -> list[FeatureProfile]:
        ...