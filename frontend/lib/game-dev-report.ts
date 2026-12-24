export type ReportStatus = "success" | "failed" | "unchanged";

export type ReportReference = {
  kind: "commit" | "pull_request" | "issue";
  /** 커밋 해시나 PR·이슈 번호. */
  label: string;
  title: string;
  /** 주소가 없으면 글자로만 보여준다. */
  url: string | null;
};

/** 하루치 개발 보고. report_date는 한국 날짜(YYYY-MM-DD)다. */
export type DevReport = {
  report_date: string;
  status: ReportStatus;
  /** 실행 기록 목록에 쓰는 한 줄 요약. */
  summary: string;
  /** 여울이가 건네는 한마디. */
  comment: string;
  commit_count: number;
  pull_request_count: number;
  issue_count: number;
  done: string[];
  blocked: string[];
  next_tasks: string[];
  references: ReportReference[];
};

const REPORT_HOUR = 7;
const DAY_MS = 86_400_000;
const KST_OFFSET_MS = 9 * 3_600_000;

/** 가장 최근 보고가 오늘 것인지(한국 시간 아침 7시가 지났는지)와 그 날짜. */
export function getLatestRun(now: Date): { is_today: boolean; report_date: string } {
  const korea = new Date(now.getTime() + KST_OFFSET_MS);
  const is_today = korea.getUTCHours() >= REPORT_HOUR;
  return { is_today, report_date: addDays(korea.toISOString().slice(0, 10), is_today ? 0 : -1) };
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** "12월 24일 (목)" */
export function formatReportDate(date: string): string {
  return new Intl.DateTimeFormat("ko-KR", { month: "long", day: "numeric", weekday: "short", timeZone: "UTC" }).format(new Date(date));
}

// 아래는 모두 화면 확인용 예시 데이터다. 보고 API가 생기면 응답으로 바꾸고 지운다.

const commit = (label: string, title: string): ReportReference => ({ kind: "commit", label, title, url: null });
const pullRequest = (label: string, title: string): ReportReference => ({ kind: "pull_request", label, title, url: null });
const issue = (label: string, title: string): ReportReference => ({ kind: "issue", label, title, url: null });

const LATEST_REPORT: Omit<DevReport, "report_date"> = {
  status: "success",
  summary: "점프 조작과 스테이지 2 병합, 모바일 프레임 저하 확인 필요",
  comment: "어젯밤엔 PR 2건이 머지됐어요. 확인이 필요한 이슈가 1건 있어요.",
  commit_count: 5,
  pull_request_count: 2,
  issue_count: 1,
  done: ["캐릭터 이단 점프 조작 추가", "스테이지 2 배경과 발판 배치 완료", "점수판 저장 오류 수정"],
  blocked: ["모바일에서 적이 10마리를 넘으면 프레임이 30 아래로 떨어짐", "iOS 빌드가 서명 인증서 만료로 실패"],
  next_tasks: ["적 캐릭터 그리기 횟수 줄이기", "iOS 서명 인증서 갱신", "스테이지 2 난이도 시험"],
  references: [
    pullRequest("#42", "이단 점프 추가"),
    pullRequest("#41", "스테이지 2 배치"),
    commit("a3f9c21", "점수판 저장 오류 수정"),
    issue("#38", "모바일 프레임 저하"),
  ],
};

const PAST_REPORTS: Omit<DevReport, "report_date">[] = [
  {
    status: "success",
    summary: "점수판 화면과 효과음 추가",
    comment: "점수판이 생겼어요. 효과음까지 들어가니 제법 게임 같아요!",
    commit_count: 4,
    pull_request_count: 1,
    issue_count: 0,
    done: ["점수판 화면 추가", "점프·획득 효과음 연결"],
    blocked: [],
    next_tasks: ["스테이지 2 배경 그리기", "효과음 크기 조절 넣기"],
    references: [pullRequest("#40", "점수판 화면"), commit("7bd10e4", "효과음 연결")],
  },
  {
    status: "unchanged",
    summary: "새 커밋·PR·이슈 없음",
    comment: "어젯밤엔 조용했어요. 푹 쉬셨길 바라요.",
    commit_count: 0,
    pull_request_count: 0,
    issue_count: 0,
    done: [],
    blocked: [],
    next_tasks: ["점수판 화면 이어서 만들기"],
    references: [],
  },
  {
    status: "failed",
    summary: "저장소 연결 시간 초과로 보고를 만들지 못함",
    comment: "저장소에 연결하지 못해서 보고를 못 만들었어요. 다음 실행 때 다시 해 볼게요.",
    commit_count: 0,
    pull_request_count: 0,
    issue_count: 0,
    done: [],
    blocked: ["저장소 연결 시간 초과"],
    next_tasks: ["저장소 접근 권한 확인"],
    references: [],
  },
  {
    status: "success",
    summary: "충돌 판정 수정, 저장 기능 이슈 1건 등록",
    comment: "벽을 뚫던 문제를 잡았어요. 저장 기능 이슈가 새로 올라왔어요.",
    commit_count: 3,
    pull_request_count: 1,
    issue_count: 1,
    done: ["벽 충돌 판정 수정", "캐릭터 걷기 동작 다듬기"],
    blocked: ["새로고침하면 진행 상황이 사라짐"],
    next_tasks: ["진행 상황 저장 방식 정하기"],
    references: [pullRequest("#37", "충돌 판정 수정"), commit("e58b7a0", "걷기 동작 수정"), issue("#36", "진행 상황 저장")],
  },
];

const HISTORY_DAYS = 30;

/** 최신 보고 한 건과 그 전 30일치 예시 기록(최신순). */
export function createMockReports(latestDate: string): { latest: DevReport; history: DevReport[] } {
  return {
    latest: { ...LATEST_REPORT, report_date: latestDate },
    history: Array.from({ length: HISTORY_DAYS }, (_, index) => ({
      ...PAST_REPORTS[index % PAST_REPORTS.length],
      report_date: addDays(latestDate, -index - 1),
    })),
  };
}
