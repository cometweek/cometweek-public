from pydantic import BaseModel

from ......domain.entities.feature_profile import HandlingOption


class FeatureProfile(BaseModel):
    feature_name: str
    label_ko: str
    data_type: str
    scale: str
    missing_count: int
    outlier_count: int | None
    default_used: bool
    default_method: str
    handling_options: list[HandlingOption]

class PredictResponse(BaseModel):
    survived: bool
    model_name: str

class ModelScore(BaseModel):
    rank: int
    model_name: str
    accuracy: float

