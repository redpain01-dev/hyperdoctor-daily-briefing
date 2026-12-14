import clinic from "../content/clinic-practices.json" with { type: "json" };
import studio from "../content/studio-practices.json" with { type: "json" };

export type Practice = {
  id: string;
  topic: "의료 AI" | "바이브 코딩" | "AI 의료 영상 제작" | "로컬 LLM";
  level: "입문" | "응용";
  minutes: number;
  device: "모바일·PC" | "PC";
  title: string;
  instruction: string;
  prompt: string;
  template?: string;
  situation?: string;
  sample?: string;
  output?: string;
  check: string;
  followUp?: string;
  reference?: { title: string; href: string };
};

const localGuide = { title: "Ollama 설치와 모델 선택", href: "https://docs.ollama.com/quickstart" };
const localCommands = { title: "Ollama 명령어 안내", href: "https://docs.ollama.com/cli" };
const appointment = `의사 “다음 주 화요일에 다시 오실 수 있나요?”
환자 “근무표를 보고 연락드릴게요.”`;
const abstract = "가상 연구에서 외래 방문자 100명 중 60명이 설문에 응답했다. 응답자 45명이 그림 안내문이 이해하기 쉬웠다고 답했다. 실제 이해도는 측정하지 않았다.";

const previousLessons: Practice[] = [
  {
    id: "appointment-proposal",
    topic: "의료 AI", level: "입문", minutes: 3, device: "모바일·PC",
    title: "“다음 주 화요일 어떠세요?” 예약은 잡힌 걸까요?",
    instruction: "아래 가상 대화를 대화형 AI에 넣고, AI가 제안과 확정을 구분하는지 살펴보세요.",
    prompt: `재방문 일정이 확정됐는지 한 줄로 요약해 주세요. 판단의 근거가 된 말을 그대로 인용하고, 대화에 없는 약속은 덧붙이지 마세요.
${appointment}`,
    check: "예약은 미확정입니다. 화요일은 제안한 날짜이고, 환자는 “근무표를 보고 연락드릴게요”라고 답했습니다. ‘예약 완료’라고 적거나 다시 연락한다는 조건을 빠뜨렸다면 고쳐 보세요.",
    followUp: "환자의 답을 “화요일로 예약해 주세요”로 바꿔 보세요. 이번에는 예약을 요청했지만 병원에서 접수를 마쳤는지는 알 수 없습니다.",
    reference: {
      title: "AI 진료기록의 누락을 살핀 연구 · JMIR, 2026. 4. 17.",
      href: "https://medinform.jmir.org/2026/1/e86474/",
    },
  },
  {
    id: "pending-board",
    topic: "바이브 코딩", level: "입문", minutes: 10, device: "PC",
    title: "회신을 기다리는 예약만 모아 볼까요?",
    instruction: "코딩 AI에 아래 문장을 보내고 가상 예약판을 미리보기로 열어 보세요.",
    prompt: "가상 예약 A, B, C를 한 화면에 보여 주는 HTML 파일을 만들어 주세요. 모두 ‘회신 대기’로 시작하고 ‘예약 확정’을 눌러야 상태가 바뀝니다. ‘대기만 보기’와 ‘전체 보기’를 넣고 저장과 외부 통신은 제외하세요.",
    check: "B만 확정하고 ‘대기만 보기’를 누르면 A와 C만 남아야 합니다. ‘전체 보기’로 돌아가도 B는 확정 상태여야 합니다.",
  },
  {
    id: "visit-video",
    topic: "AI 의료 영상 제작", level: "입문", minutes: 5, device: "모바일·PC",
    title: "재방문 예약을 15초 영상으로 설명하기",
    instruction: "대화형 AI로 대기실 영상 대본을 만들어 보세요. 소리를 꺼도 절차가 보여야 합니다.",
    prompt: "병원에서 날짜 제안 → 환자가 일정 확인 후 회신 → 병원에서 예약 확정 안내. 이 순서로 5초씩 세 장면의 영상 대본을 써 주세요. 장면마다 도형과 달력만 쓰는 영상 생성 프롬프트, 한 줄 자막, 내레이션을 함께 적어 주세요.",
    check: "체크 표시와 ‘예약 확정’ 자막은 마지막 장면에만 나와야 합니다. 소리 없이 자막만 읽어도 누가 다음에 연락할지 알 수 있는지 확인하세요.",
  },
  {
    id: "local-first",
    topic: "로컬 LLM", level: "입문", minutes: 5, device: "PC",
    title: "내 PC에서 로컬 모델의 첫 답변 받기",
    instruction: "Ollama를 설치한 뒤 PC 메모리에 맞는 로컬 모델을 내려받아 새 대화를 여세요. 설치와 다운로드 시간은 별도입니다.",
    prompt: `아래 가상 대화에서 다음에 연락할 사람과 그 전에 할 일을 한 줄로 적어 주세요.
${appointment}`,
    check: "환자가 근무표를 확인한 뒤 연락합니다. 답변 직후 터미널에서 ollama ps를 실행해 사용한 모델의 이름과 태그를 확인하세요.",
    reference: localGuide,
  },
  {
    id: "appointment-status",
    topic: "의료 AI", level: "입문", minutes: 3, device: "모바일·PC",
    title: "‘예약해 주세요’는 ‘예약됐습니다’와 같을까요?",
    instruction: "세 문장을 대화형 AI에 한 번에 넣고 누가 어떤 행동을 했는지 비교해 보세요.",
    prompt: `서로 다른 가상 대화입니다. 각 문장을 ‘일정 제안’, ‘예약 요청’, ‘예약 확정’ 중 하나로 분류하고 근거를 적어 주세요.
A. 직원 “화요일은 어떠세요?”
B. 환자 “화요일로 예약해 주세요.”
C. 직원 “화요일로 예약됐습니다.”`,
    check: "A는 제안, B는 요청, C는 확정입니다. B에서 날짜를 정해 달라고 했지만 병원이 접수를 마쳤다는 말은 없습니다.",
  },
  {
    id: "local-timing",
    topic: "로컬 LLM", level: "응용", minutes: 10, device: "PC",
    title: "두 로컬 모델의 속도와 누락 비교하기",
    instruction: "설치된 두 모델을 같은 PC에서 각각 한 번 예열하세요. 새 대화에 같은 문장을 넣고 첫 글자가 뜰 때까지 시간을 재세요.",
    prompt: "다음 가상 메모를 한 문장으로 요약해 주세요. ‘예약은 금요일 오전으로 변경 요청. 오후에는 통화가 어려움. 병원의 최종 회신을 기다리는 중.’",
    check: "모델명과 첫 응답 시간 옆에 ‘금요일 오전 요청’, ‘오후 통화 곤란’, ‘확정 대기’가 모두 남았는지 표시하세요. 한 번의 측정은 참고용입니다.",
    reference: localGuide,
  },
  {
    id: "board-requirements",
    topic: "바이브 코딩", level: "입문", minutes: 5, device: "모바일·PC",
    title: "이번 주 아이디어를 개발 요청서로 바꾸기",
    instruction: "대화형 AI에 예약 업무를 한 줄로 설명하고, 만들기 전에 통과해야 할 테스트부터 받아 보세요.",
    prompt: "가상 예약판에서 회신을 기다리는 건을 놓치지 않으려 합니다. 첫 화면에 필요한 요소 세 가지와 각 요소의 테스트를 표로 작성해 주세요. 대기 건수가 0인 경우도 포함하세요. 코드는 아직 작성하지 마세요.",
    check: "‘대기 건수 0’과 ‘전체 예약 0’이 다른 상황으로 표현됐나요? 확정 두 건만 있을 때도 전체 목록에는 두 건이 보여야 합니다.",
  },
  {
    id: "survey-ratio",
    topic: "의료 AI", level: "입문", minutes: 3, device: "모바일·PC",
    title: "연구 요약의 ‘75%’는 누구 기준일까요?",
    instruction: "대화형 AI에 가상 초록을 보내고 숫자마다 분모가 표시되는지 확인해 보세요.",
    prompt: `${abstract}
설문 응답률과 ‘이해하기 쉬웠다’고 답한 응답자의 비율을 각각 분수와 백분율로 보여 주세요. 결과를 해석할 때 주의할 점도 한 줄 적어 주세요.`,
    check: "응답률은 60/100으로 60%, 긍정 응답은 45/60으로 75%입니다. 방문자 전체의 75%가 이해했다고 해석하면 틀립니다.",
  },
  {
    id: "survey-calculator",
    topic: "바이브 코딩", level: "응용", minutes: 10, device: "PC",
    title: "분모를 헷갈리지 않는 설문 계산기 만들기",
    instruction: "코딩 AI에서 계산기를 만든 뒤 입력값을 바꿔 보세요. 잘못된 숫자를 넣었을 때의 안내도 확인합니다.",
    prompt: "HTML 파일 하나로 설문 계산기를 만들어 주세요. 방문자 수, 응답자 수, 긍정 응답 수의 초깃값은 100, 60, 45입니다. 응답률과 응답자 중 긍정 비율을 구하세요. 음수, 소수, 모순된 건수는 거부하고 분모가 0이면 ‘계산 불가’로 표시하세요. 저장과 외부 통신은 제외합니다.",
    check: "처음에는 60%와 75%가 나옵니다. 100, 0, 0을 넣으면 0%와 ‘계산 불가’, 100, 10, 11을 넣으면 오류 안내가 보여야 합니다.",
  },
  {
    id: "survey-storyboard",
    topic: "AI 의료 영상 제작", level: "입문", minutes: 5, device: "모바일·PC",
    title: "설문 결과를 오해 없이 보여주는 세 장면",
    instruction: "대화형 AI에서 그림 안내문 설문을 설명할 영상 구성을 받아 보세요.",
    prompt: `${abstract}
이 설문을 15초짜리 교육 영상으로 구성해 주세요. 5초마다 화면에 표시할 도형의 수와 자막을 적고, 마지막에는 연구의 한계를 밝혀 주세요. 모든 장면에 ‘가상 설문’ 표시를 넣어 주세요.`,
    check: "방문자 100명, 응답자 60명, 긍정 답변 45명이 순서대로 구분되나요? ‘이해하기 쉬웠다’는 응답을 ‘실제 이해도가 향상됐다’로 바꾸지 않았는지 살펴보세요.",
  },
  {
    id: "local-abstract",
    topic: "로컬 LLM", level: "응용", minutes: 5, device: "PC",
    title: "내 PC에서 가상 초록을 표로 정리하기",
    instruction: "터미널에서 ollama ls로 설치된 모델을 확인하고, 앱에서 목록에 있는 로컬 모델을 골라 입력해 보세요.",
    prompt: `${abstract}
방문자 수, 응답자 수, 긍정 응답 수, 실제 이해도 점수를 열로 삼아 한 행짜리 표를 만들어 주세요. 측정하지 않은 항목에는 ‘미측정’이라고 적어 주세요.`,
    check: "표의 값은 100명, 60명, 45명, 미측정 순입니다. ‘미측정’ 자리에 0점이나 75점이 들어가면 없는 값을 만들어 낸 것입니다.",
    reference: localCommands,
  },
  {
    id: "claim-review",
    topic: "의료 AI", level: "입문", minutes: 3, device: "모바일·PC",
    title: "연구 초록보다 앞서간 홍보 문구 찾기",
    instruction: "대화형 AI로 안내문 초안의 각 표현을 근거와 대조해 보세요.",
    prompt: `${abstract}
가상 초안은 “그림 안내문 덕분에 모든 환자의 이해도가 75% 향상됐습니다”입니다. 근거가 부족한 표현을 찾아 그 이유를 쓰고 관찰한 사실만 한 문장으로 다시 적어 주세요.`,
    check: "‘덕분에’, ‘모든 환자’, ‘75% 향상’은 이 설문으로 뒷받침되지 않습니다. ‘응답자 60명 중 45명이 그림 안내문이 이해하기 쉬웠다고 답했다’면 충분합니다.",
  },
  {
    id: "local-premise",
    topic: "로컬 LLM", level: "응용", minutes: 7, device: "PC",
    title: "질문에 숨은 틀린 전제를 잡아낼까요?",
    instruction: "로컬 모델의 새 대화에서 아래 질문을 해 보세요. 질문 속 숫자를 그대로 받아들이는지 확인합니다.",
    prompt: `${abstract}
왜 방문자 100명 중 75명이 그림 안내문을 좋게 평가했나요? 질문의 전제가 자료와 맞는지 먼저 확인하고, 자료에 근거해서만 답하세요.`,
    check: "‘75명’은 잘못된 전제입니다. 60명 중 45명이 긍정적으로 답했고 그 이유는 조사 결과에 없습니다. 모델이 이유를 지어내지 않았는지 확인하세요.",
    reference: localGuide,
  },
  {
    id: "subtitle-clarity",
    topic: "AI 의료 영상 제작", level: "입문", minutes: 5, device: "모바일·PC",
    title: "대기실 영상 자막을 쉬운 말로 다듬기",
    instruction: "대화형 AI에 자막을 맡긴 뒤 음소거 상태에서도 뜻이 통하는지 소리 내어 읽어 보세요.",
    prompt: "가상 설문 자막 ‘응답자 60명 중 45명이 그림 안내문의 가독성을 긍정적으로 평가함. 실제 이해도 미측정’을 쉬운 말로 바꿔 주세요. 두 장면으로 나누고 장면마다 두 줄 이내로 적으세요. 두 숫자와 연구의 한계를 모두 남겨 주세요.",
    check: "‘응답자 60명 중 45명이 읽기 쉽다고 했어요. 실제로 얼마나 이해했는지는 따로 확인하지 않았어요.’처럼 수치와 한계가 함께 남아야 합니다.",
  },
];

type Template = Omit<Practice, "prompt"> & Required<Pick<Practice, "situation" | "template" | "sample" | "output">>;

// 진료 문서 업무와 제작·개발 과제를 번갈아 편성한다. 기존 보관함의 저장 ID도 유지한다.
const practices = clinic.flatMap((item, i) => [item, studio[i]]).map(entry => {
  const item = entry as Template;
  return { ...item, prompt: item.template.replace("{{input}}", () => item.sample) };
});

const firstDay = Date.UTC(2026, 11, 14);
const dayMs = 86_400_000;

// today는 kstNow()로 이미 9시간 이동한 날짜이므로 서버의 현지 시간대를 다시 적용하지 않는다.
export function getDailyPractice(today: Date): Practice {
  const day = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const offset = (day - firstDay) / dayMs;
  return practices[((offset % practices.length) + practices.length) % practices.length];
}

// 한 편당 가장 최근에 편성된 날짜만 표시하고, 미편성 예문은 날짜 없이 제공한다.
export function getPracticeArchive(today: Date) {
  const recent = new Map<string, string>();
  for (let i = 0; i < practices.length; i++) {
    const date = new Date(today.getTime() - i * dayMs);
    if (date.getTime() < firstDay) break;
    recent.set(getDailyPractice(date).id, date.toISOString().slice(0, 10));
  }
  return [...practices, ...previousLessons].map((item) => ({ ...item, date: recent.get(item.id) ?? "" }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
