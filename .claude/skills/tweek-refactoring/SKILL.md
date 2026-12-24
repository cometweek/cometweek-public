---
name: tweek-refactoring
description: "기존 기능 폴더의 파일을 코드는 그대로 두고 헥사고날 + 클린 + DDD 구조(폴더·파일명)로 재구성하는 명령어"
argument-hint: "backend/spokes/<기능폴더>"
disable-model-invocation: true
---

대상 폴더: `$ARGUMENTS` (인자가 없거나 `backend/` 아래 폴더가 아니면 실행하지 말고 경로를 물어본다.)

이 스킬은 **파일을 옮기고 이름을 바꾼 뒤, 새 구조에 속하지 않는 옛 폴더를 지운다**. 코드 내용은 import 경로 말고는 한 글자도 바꾸지 않는다. 구조 기준은 `/tweek-clean`이 만드는 구조(titanic/seoul 패턴)와 같다.

## 절대 규칙
- 옮길 코드가 없는 계층이라도 아래 폴더를 항상 전부 만든다(`/tweek-clean`의 기본 구조와 같다). 폴더와 빈 `__init__.py`만 만들고 모듈은 지어내지 않는다.
  - `adapter/inbound/`: `agent`, `api/v1/presenter`, `api/v1/router`, `api/v1/schema`, `api/v1/view_model`
  - `adapter/outbound/`: `mapper`, `orm`, `repositories`
  - `domain/`: `constants`, `entities`, `strategies`, `vos`
  - `use_cases/`: `dtos`, `interactors`, `ports/input`, `ports/output` (`services`는 만들지 않는다)
- `data/`와 `tests/`는 **필요할 때만** 만든다. 데이터셋이 없으면 `data/`를, 테스트할 것이 없으면 `tests/`를 만들지 않는다. 나중을 위해 빈 폴더로 미리 만들지도 않는다.
  - `tests/`: 옮길 테스트 파일이 계획에 있을 때만 생긴다. 내용 있는 파일이 없는 기존 `tests/`는 옛 폴더로 보고 삭제한다.
  - `data/`: 이 스킬은 만들지 않는다. 데이터셋이 든 기존 `data/`는 옮기지 않고 그대로 두며, 데이터셋이 없는 빈 `data/`는 삭제한다.
- 새 구조에 속하지 않는 기존 폴더·파일은 이동 후 삭제한다. 삭제는 스크립트로만 하고 `rm` 등으로 직접 지우지 않는다.
- 대상 폴더와 그 상위 폴더에 바로 있는 `__init__.py`(예: `backend/spokes/admin/__init__.py`)는 삭제하지 않는다.
- 옮기지 않은 파일 중 내용이 있는 것(데이터, `.env`, 문서, 하위 기능 폴더의 코드 등)은 `KEEP`으로 남는다. 사용자가 파일을 확인하고 삭제를 승인한 경우에만 계획의 `delete`에 넣는다.
- 함수·클래스·변수 이름과 로직을 바꾸지 않는다. 파일명과 클래스명이 달라져도 클래스명은 그대로 두고 보고만 한다.
- 한 파일을 여러 계층으로 쪼개거나 합치지 않는다. 섞인 파일은 주된 역할 하나로 옮기고, 분리가 필요하다고 보고만 한다.
- 수정 가능한 것은 파일 위치, 파일명, 새 폴더와 빈 `__init__.py`, 옮긴 모듈을 가리키는 import 줄, 그리고 옛 폴더·파일 삭제뿐이다.
- 사용자 승인 없이 `--apply`를 실행하지 않는다.

## 절차

### 1. 현황 파악
1. `git status --short -- $ARGUMENTS`로 대상 폴더에 커밋하지 않은 변경이 있는지 본다. 있으면 먼저 사용자에게 알린다(되돌리기 쉽도록).
2. 대상 폴더의 파일을 모두 읽고, 그 모듈을 import하는 다른 파일을 `backend/`에서 찾는다.
3. 이동 전에 이미 깨진 import가 있는지 기록한다.
   ```
   python .claude/skills/tweek-refactoring/scripts/scaffold.py --check
   ```

### 2. 분류와 이동 계획
폴더 이름이 아니라 **코드 내용**으로 역할을 판단한다. `{name}`은 원래 파일명에서 `_controller`, `_model` 같은 옛 역할 접미사를 뺀 이름이다.

| 코드로 판단한 역할 | 이동 위치 (대상 폴더 기준) | 파일명 |
|---|---|---|
| FastAPI `APIRouter` 엔드포인트 | `adapter/inbound/api/v1/router/` | `{name}_router.py` |
| 에이전트·챗봇 진입점 | `adapter/inbound/agent/` | `{name}_agent_controller.py` |
| API 요청·응답 Pydantic 모델 | `adapter/inbound/api/v1/schema/` | `{name}_schema.py` |
| 응답 가공 | `adapter/inbound/api/v1/presenter/` | `{name}_presenter.py` |
| 화면용 데이터 모델 | `adapter/inbound/api/v1/view_model/` | `{name}_view_model.py` |
| Supabase·DB 접근 구현 | `adapter/outbound/repositories/` | `supabase_{name}_repository.py` (Supabase가 아니면 `{name}_repository.py`) |
| DB 행 ↔ 엔티티 변환 | `adapter/outbound/mapper/` | `{name}_mapper.py` |
| ORM·테이블 모델 | `adapter/outbound/orm/` | `{name}_orm.py` |
| 식별자가 있는 도메인 모델 | `domain/entities/` | `{name}_entity.py` |
| 값 객체 | `domain/vos/` | `{name}_vo.py` |
| 상수·열거형 | `domain/constants/` | `{name}_constants.py` |
| 교체 가능한 알고리즘 | `domain/strategies/` | `{name}_strategy.py` |
| 계층 간 입출력 DTO | `use_cases/dtos/` | `{name}_input_dto.py` / `{name}_output_dto.py` |
| 유스케이스 인터페이스(ABC) | `use_cases/ports/input/` | `{name}_use_case.py` |
| 저장소 인터페이스(ABC) | `use_cases/ports/output/` | `{name}_repository_port.py` |
| 비즈니스 로직 서비스 | `use_cases/interactors/` | `{name}_interactor.py` |
| 유스케이스 구현 | `use_cases/interactors/` | `{name}_interactor.py` |
| 테스트 | `tests/` | `test_{name}.py` |
| `__init__.py`, 데이터(csv·json·xlsx), `.env`, `requirements.txt`, 하위 앱 `main.py`, 문서 | 옮기지 않음 | — |

- 이미 올바른 위치와 이름인 파일은 계획에서 뺀다.
- 역할이 애매한 파일은 추측하지 말고 승인 단계에서 후보와 함께 묻는다.
- 같은 이름이 겹치면 `{name}`에 구분 단어를 붙여 피한다(예: `mail_response_schema.py`).

### 3. 미리보기(dry run)
계획을 JSON으로 만들어 표준 입력으로 넘긴다. 경로는 대상 폴더 기준이다. 옮길 파일이 없으면 `"moves": {}`로 빠진 폴더 생성과 정리만 한다. 내용이 있는 파일의 삭제를 승인받았으면 `"delete": ["경로"]`를 더한다.
```
python .claude/skills/tweek-refactoring/scripts/scaffold.py --target "$ARGUMENTS" --plan - <<'EOF'
{"moves": {"controller/mail_controller.py": "adapter/inbound/api/v1/router/mail_router.py"}}
EOF
```
출력 항목:
- `MOVE`: 옮길 파일
- `INIT`: 새로 만들 `__init__.py`
- `IMPORT`: 바뀔 import 줄(전·후)
- `MANUAL`: 스크립트가 고치지 못하는 import
- `NOTE`: 확인할 점(`__file__` 기준 데이터 경로, 여러 줄 import 안의 주석 등)
- `DELETE`: 삭제할 옛 폴더와 파일
- `KEEP`: 새 구조 밖에 있지만 남기는 항목과 이유(내용이 있는 파일, 아직 import하는 코드가 있음, 링크)

### 4. 승인
사용자에게 아래를 보여 주고 적용 여부를 묻는다.
- 이동표(기존 경로 → 새 경로, 판단 근거 한 줄)
- 바뀌는 import 수와 대상 파일(`backend/main.py` 포함 여부)
- `DELETE` 목록 전체. git이 추적하지 않는 파일은 복구할 수 없다고 알린다.
- `KEEP` 목록. 내용이 있는 파일은 삭제할지 남길지 묻는다.
- 애매한 분류, `MANUAL`, `NOTE` 항목

### 5. 적용
승인받은 계획 그대로 `--apply`를 붙여 다시 실행한다. git이 추적하는 파일은 `git mv`로 옮겨 이력이 이어진다.

### 6. 검증
1. `--check`를 다시 실행해 1단계보다 깨진 import가 늘지 않았는지 확인한다.
2. `git diff -M --stat`으로 옮긴 파일이 rename으로 잡히고, 바뀐 줄이 import뿐인지, 삭제된 항목이 승인받은 `DELETE` 목록과 같은지 확인한다.
3. 앱을 import해 본다(conda `venv`, 프로젝트 루트에서): `python -c "import backend.main"`. 이동 전부터 실패하던 경우는 그 사실을 같이 보고한다.
4. 대상 폴더에 테스트가 있으면 실행한다.
5. `MANUAL` 항목은 import 줄만 직접 고치고, `NOTE`의 데이터 경로 문제는 코드를 고치지 말고 보고한다.

## 보고
- 옮긴 파일 수, 바뀐 import 수, 새 `__init__.py` 수, 삭제한 폴더·파일 수, `KEEP`으로 남긴 항목
- 검증 결과, 실행하지 못한 검증과 그 이유
- 사용자 승인이 필요한 후속 작업: 파일명과 다른 클래스명, 여러 역할이 섞인 파일 분리, `__file__` 경로 조정
