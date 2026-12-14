const google = "https://developers.google.com/machine-learning/glossary/generative";

export const terms = [
  {
    name: "RAG · 검색 증강 생성",
    definition: "질문과 관련된 자료를 먼저 찾고, 그 내용을 참고해 AI가 답을 만드는 방식입니다.",
    example: "병원 안내문을 검색해 토요일 접수 시간을 답하고, 근거가 된 문단을 함께 보여 줍니다.",
    source: "https://aws.amazon.com/what-is/retrieval-augmented-generation/",
  },
  {
    name: "MCP · 모델 컨텍스트 프로토콜",
    definition: "AI 앱과 외부 도구가 같은 방식으로 자료를 주고받거나 기능을 호출하도록 정한 규격입니다.",
    example: "가상 일정표와 AI를 연결해 비어 있는 시간만 조회하도록 허용할 수 있습니다.",
    source: "https://modelcontextprotocol.io/docs/getting-started/intro",
  },
  {
    name: "토큰 · Token",
    definition: "AI가 글을 읽고 쓸 때 나눠 처리하는 단위입니다. 한 단어도 여러 토큰으로 쪼개질 수 있습니다.",
    example: "같은 분량의 한글과 영문 대본도 모델에 따라 토큰 수와 이용료가 달라질 수 있습니다.",
    source: "https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens",
  },
  {
    name: "양자화 · Quantization",
    definition: "모델의 숫자를 더 적은 비트로 표현해 필요한 메모리를 줄이는 방법입니다.",
    example: "내 PC에서 같은 모델의 4비트판과 8비트판을 돌려 보며 속도와 요약 누락을 함께 비교합니다.",
    source: "https://huggingface.co/docs/transformers/en/quantization/overview",
  },
  {
    name: "환각 · Hallucination",
    definition: "AI가 사실과 다른 내용을 그럴듯하게 만들어 답하는 현상입니다.",
    example: "예약 날짜를 제안만 했는데 요약에 ‘예약 확정’이라고 적히면 원문과 대조해 고쳐야 합니다.",
    source: google + "#hallucination",
  },
  {
    name: "컨텍스트 길이 · Context length",
    definition: "모델이 한 번에 참고할 수 있는 토큰 수의 한도입니다.",
    example: "긴 회의록을 넣을 때는 지시문과 답변이 들어갈 여유까지 남겨 둡니다.",
    source: "https://docs.ollama.com/context-length",
  },
  {
    name: "프롬프트 · Prompt",
    definition: "AI에게 무엇을 어떤 방식으로 해 달라고 전달하는 입력입니다.",
    example: "‘요약해 줘’에 ‘확정된 일과 미정인 일을 두 열로 구분해 줘’를 덧붙여 결과를 비교해 보세요.",
    source: google + "#prompt",
  },
  {
    name: "LLM · 대규모 언어 모델",
    definition: "방대한 글에서 언어의 패턴을 학습해 주어진 문맥에 이어질 말을 예측하는 모델입니다.",
    example: "설문 초록을 짧게 요약할 수 있지만, 분모와 비율이 맞는지는 원문에서 확인해야 합니다.",
    source: google + "#large-language-model",
  },
  {
    name: "퓨샷 프롬프팅 · Few-shot",
    definition: "원하는 입출력 예시를 몇 개 보여 준 뒤 새 작업을 맡기는 방법입니다.",
    example: "‘대기’와 ‘완료’에 해당하는 가상 문장 두 개를 보여 주고 세 번째 문장의 상태를 구분하게 합니다.",
    source: google + "#few-shot-prompting",
  },
  {
    name: "온도 · Temperature",
    definition: "모델이 다음 말을 고를 때 선택이 얼마나 다양해질지 조절하는 값입니다.",
    example: "조절 가능한 도구에서 온도를 바꿔 같은 영상 대본의 제목 후보가 얼마나 달라지는지 비교해 보세요.",
    source: google + "#temperature",
  },
  {
    name: "추론 · Inference",
    definition: "학습을 마친 모델이 새 입력을 받아 결과를 만드는 과정입니다.",
    example: "설치한 로컬 모델이 가상 메모를 읽고 표를 출력할 때 내 PC에서 추론이 일어납니다.",
    source: google + "#inference",
  },
  {
    name: "사람의 검토 · Human in the loop",
    definition: "AI가 처리하는 과정에 사람이 개입해 결과를 확인하거나 수정하는 방식입니다.",
    example: "안내문 초안이 완성돼도 담당자가 날짜와 연락처를 대조한 뒤 승인해야 게시되게 합니다.",
    source: google + "#human-in-the-loop-hitl",
  },
  {
    name: "지연 시간 · Latency",
    definition: "요청한 뒤 응답을 받기까지 걸리는 시간입니다. 어디까지 잰 값인지 확인해야 합니다.",
    example: "한 모델은 첫 글자가 빨리 떠도 전체 답변은 더 늦게 끝날 수 있습니다. 두 시간을 따로 재 보세요.",
    source: google + "#latency",
  },
  {
    name: "미세 조정 · Fine-tuning",
    definition: "학습된 모델에 특정 작업의 예시를 추가로 학습시켜 그 작업에 맞추는 방법입니다.",
    example: "직접 만든 자막 예시를 학습시켜 짧고 일정한 말투로 자막을 쓰게 하는 경우입니다.",
    source: google + "#fine-tuning",
  },
];

export function dailyTermIndex(today: Date) {
  const day = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const offset = (day - Date.UTC(2026, 11, 14)) / 86_400_000;
  return ((offset % terms.length) + terms.length) % terms.length;
}
