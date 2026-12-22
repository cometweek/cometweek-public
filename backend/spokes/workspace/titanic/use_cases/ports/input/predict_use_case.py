
from abc import ABC, abstractmethod

from backend.spokes.workspace.titanic.adapter.inbound.api.v1.schema.titanic_schema import PredictResponse
from backend.spokes.workspace.titanic.domain.entities.predict_model import PredictRequest

class PredictService(ABC):

    @abstractmethod
    def predict(self, request: PredictRequest) -> PredictResponse:
        ...

    @abstractmethod
    def _train(self) -> None:
        ...

    @abstractmethod
    def _median_fares_by_class() -> dict[int, float]:
        ...

    @abstractmethod
    def _title(request: PredictRequest) -> str:
        ...