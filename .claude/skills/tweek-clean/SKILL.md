---
name: tweek-clean
description: "기능 폴더에 헥사고날 + 클린 + DDD 구조(titanic/seoul 패턴)의 폴더와 파일을 생성하는 명령어"
argument-hint: "backend/spokes/<기능폴더>"
disable-model-invocation: true
---

사용자가 먼저 만든 기능 폴더(`$ARGUMENTS`)에 아래 스크립트를 실행하고, 출력 결과를 그대로 요약해 보고한다. 인자가 없으면 실행하지 말고 경로를 물어본다.

```
python .claude/skills/tweek-clean/scripts/scaffold.py --target "$ARGUMENTS"
```

## `data/`, `tests/`는 필요할 때만
- 기본으로는 만들지 않는다. 데이터셋이 없으면 `data/`를, 테스트할 것이 없으면 `tests/`를 만들지 않는다. 나중을 위해 빈 폴더로 미리 만들지도 않는다.
- 이 기능에서 쓸 데이터셋(csv·json·xlsx 등)이 실제로 있거나 사용자가 요청했을 때만 `--with-data`를 붙인다.
- 테스트할 코드가 있어 테스트를 작성하기로 했거나 사용자가 요청했을 때만 `--with-tests`를 붙인다. 클래스 골격만 있는 상태는 테스트할 것이 없는 것으로 본다.
- 이미 있는 `data/`, `tests/`는 건드리지 않는다.

## 생성 규칙
- 기능명은 대상 폴더 이름이다. 예: `backend/spokes/abc` → `abc`
- `backend/`부터 모든 하위 폴더에 빈 `__init__.py`를 만든다.
- 새 모듈에는 파일명의 파스칼 표기 클래스와 기본 `__init__`을 넣는다. 예: `abc_input_dto.py` → `class AbcInputDto:`
- `*_controller.py`는 `.claude/rules/naming_convention.md`에 따라 빈 파일로 둔다.
- `use_cases/` 아래에 `services/` 폴더와 `*_service.py`를 만들지 않는다.
- 내용이 있는 파일은 수정하지 않는다. 빈 `.py` 파일에는 같은 골격을 채운다.
- 클래스 골격 외의 추가 코딩은 사용자가 승인할 때만 한다.

## 생성 구조 (`{f}` = 기능명)
```
{f}/
├── adapter/
│   ├── inbound/
│   │   ├── agent/            {f}_agent_controller.py, {f}_agent_presenter.py, {f}_intent_keywords.py
│   │   └── api/v1/
│   │       ├── presenter/    {f}_presenter.py
│   │       ├── router/       {f}_router.py
│   │       ├── schema/       {f}_schema.py
│   │       └── view_model/   {f}_view_model.py
│   └── outbound/
│       ├── mapper/           {f}_mapper.py
│       ├── orm/              {f}_orm.py
│       └── repositories/     supabase_{f}_repository.py
├── domain/
│   ├── constants/
│   ├── entities/             {f}_entity.py
│   ├── strategies/
│   └── vos/
├── use_cases/
│   ├── dtos/                 {f}_input_dto.py, {f}_output_dto.py
│   ├── interactors/          {f}_interactor.py
│   └── ports/
│       ├── input/            {f}_use_case.py
│       └── output/           {f}_repository_port.py
├── data/                     데이터셋이 있을 때만 (--with-data)
└── tests/                    테스트할 것이 있을 때만 (--with-tests)
```
