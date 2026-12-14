// Qwen3-8B의 전체 어텐션과 FP16 KV를 예로 든다. 가중치의 양자화와 별개다.
const layers = 36;
const kvHeads = 8;
const headDim = 128;
const fp16Bytes = 2;
export const kvBytesPerToken = 2 * layers * kvHeads * headDim * fp16Bytes;

export function kvGiB(tokens: number, requests: number) {
  return (kvBytesPerToken * tokens * requests) / 2 ** 30;
}

type Lesson = {
  topic: string;
  question: string;
  concept: string;
  experiment: string;
  interpretation: string;
  references: [label: string, url: string][];
};

// 월요일부터 일요일까지 한 편씩 소개하며 다른 주제도 항상 열어볼 수 있다.
export const lessons: Lesson[] = [
  {
    topic: "KV 캐시와 문맥 길이",
    question: "같은 모델인데 긴 문서를 넣으면 왜 메모리가 더 들까요?",
    concept: "다음 토큰을 만들 때 이전 토큰의 키와 값(KV)을 다시 계산하지 않도록 저장합니다. 한 요청에 쌓인 입력과 출력 토큰이 두 배가 되면, 전체 문맥을 보관하는 KV 캐시의 데이터도 두 배가 됩니다.",
    experiment: "Qwen3-8B는 질의 헤드 32개가 키·값 헤드 8개를 나눠 쓰는 GQA 구조입니다. 키와 값 2개 × 36개 층 × KV 헤드 8개 × 차원 128 × FP16 2바이트로 계산하면 토큰당 144 KiB입니다. 8,192토큰 한 건과 4,096토큰 두 건을 비교해 보세요.",
    interpretation: "두 조건 모두 1.125 GiB입니다. 가중치만 4비트로 바꿔도 KV가 FP16이면 이 값은 그대로입니다. 실제 할당량은 메모리 사전 예약, 캐시 공유, 실행 버퍼와 모델 가중치에 따라 달라집니다.",
    references: [
      ["모델 구성값", "https://huggingface.co/Qwen/Qwen3-8B/blob/main/config.json"],
      ["KV 계산 원리", "https://huggingface.co/blog/kv-cache-quantization"],
      ["캐시 구현", "https://huggingface.co/docs/transformers/en/kv_cache"],
    ],
  },
  {
    topic: "가중치 양자화와 정보 손실",
    question: "4비트로 줄여도 날짜와 예외 조건을 보존할까요?",
    concept: "가중치 양자화는 수치를 더 적은 비트로 근사합니다. 80억 개 값을 각각 4비트로 저장하면 순수 데이터는 약 4 GB입니다. 블록별 배율과 높은 정밀도를 유지한 층도 파일에 공간을 차지합니다.",
    experiment: "같은 원본에서 만든 8비트와 4비트 모델을 준비합니다. 가상의 휴진 공지 20개에서 날짜와 예외를 JSON으로 추출하세요. 채팅 템플릿, 실행기 버전, 문맥 한도와 생성 설정은 고정합니다.",
    interpretation: "정답표와 비교해 날짜·예외가 모두 맞은 건수를 20으로 나눕니다. JSON 파싱 실패도 오답에 넣고 두 모델의 답이 갈린 문장을 읽어 보세요. 파일 크기, 최대 메모리, 정확도를 각각 기록합니다.",
    references: [["양자화 방식 비교", "https://huggingface.co/docs/transformers/en/quantization/overview"]],
  },
  {
    topic: "첫 응답 지연과 생성 속도",
    question: "초당 생성량이 높은데 첫 글자는 왜 늦게 뜰까요?",
    concept: "첫 토큰 지연 시간(TTFT)은 요청부터 첫 내용 토큰을 받기까지입니다. 대기와 입력 처리도 영향을 줍니다. 이후 문장을 생성하는 속도는 초당 출력 토큰 수로 따로 봅니다.",
    experiment: "모델을 한 번 예열한 뒤 서로 다른 가상 안내문을 512토큰과 4,096토큰으로 5개씩 준비합니다. 한 번에 한 건씩 번갈아 스트리밍하고, 첫 내용이 도착한 시간과 출력 토큰 수를 기록합니다. 출력 한도는 동일하게 둡니다.",
    interpretation: "Ollama에서 생성 속도는 eval_count × 10⁹ ÷ eval_duration(나노초)입니다. 예를 들어 120토큰을 3초간 생성하면 40토큰/초입니다. 각 길이의 TTFT 중앙값과 생성 속도를 비교하고, 입력 캐시를 재사용한 요청은 따로 분류하세요.",
    references: [
      ["TTFT 정의", "https://docs.nvidia.com/nim/benchmarking/llm/metrics"],
      ["시간과 토큰 수", "https://docs.ollama.com/api/usage"],
    ],
  },
  {
    topic: "긴 문맥과 근거 위치",
    question: "입력 한도 안에 든 문장도 놓칠 수 있을까요?",
    concept: "긴 문서에서는 같은 근거라도 앞·중간·끝 중 어디에 놓였는지에 따라 답이 달라질 수 있습니다. 허용 토큰 수만으로 필요한 정보를 얼마나 잘 찾는지 알기 어렵습니다.",
    experiment: "가상 운영 규정 30개 중 하나에만 ‘교육실 출입 코드는 별빛’이라고 씁니다. 그 규정을 1·15·30번째로 옮겨 같은 질문을 던지고 코드와 근거 문장을 함께 받으세요. 매번 새 대화에서 입력이 잘리지 않았는지 확인합니다.",
    interpretation: "위치별로 코드와 인용문이 모두 맞았는지 기록합니다. 코드와 주변 문장을 바꿔 여러 번 반복하세요. 중간에서만 자주 틀린다면 검색으로 문서 수를 줄인 조건과 비교해 보세요.",
    references: [["근거 위치 실험 논문", "https://arxiv.org/abs/2307.03172"]],
  },
  {
    topic: "RAG 검색과 답변 검증",
    question: "규정에 없는 답변은 검색과 생성 중 어디서 나왔을까요?",
    concept: "검색 증강 생성(RAG)은 관련 문서를 찾고 그 내용을 근거로 답하는 두 단계를 거칩니다. 필요한 문서를 찾았는지와 답변의 각 주장이 검색 문서에 있는지를 나눠 평가할 수 있습니다.",
    experiment: "가상 예약 규정에서 질문 10개를 만들고 질문마다 정답 문단 하나를 지정합니다. 상위 3개 검색 결과에 정답 문단이 든 질문 수를 셉니다. 이어 정답 문단을 직접 제공해 같은 질문에 답하게 합니다.",
    interpretation: "10개 중 7개에서 정답 문단을 찾았다면 검색 적중률 Hit@3은 70%입니다. 정답 문단을 줘도 답이 틀리면 문장을 주장 단위로 쪼개 근거를 대조합니다. 배경에 없는 시간·비용을 덧붙인 경우를 별도로 표시하세요.",
    references: [
      ["검색 근거 평가", "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_recall/"],
      ["답변 근거 평가", "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/"],
    ],
  },
  {
    topic: "CPU·GPU 분할 실행",
    question: "GPU 사용률과 모델이 GPU에 올라간 비율은 어떻게 다를까요?",
    concept: "모델의 일부 층을 GPU에 배치하면 나머지는 CPU에서 처리할 수 있습니다. Ollama의 ollama ps에서 PROCESSOR 열은 모델을 어느 메모리에 나눠 올렸는지 보여 줍니다. 순간 연산 사용률은 별도로 측정합니다.",
    experiment: "llama-bench로 같은 GGUF 파일을 CPU 전용(-ngl 0)과 일부 층 GPU 배치(예: -ngl 8)로 비교합니다. GPU가 지원되는 빌드에서 입력 512토큰과 생성 128토큰, 스레드 수를 고정하고 5회씩 측정합니다.",
    interpretation: "입력 처리(pp512)와 생성(tg128)의 초당 토큰 수를 각각 비교하세요. 메모리 여유와 실제 배치된 층 수도 기록합니다. 이 실험에는 앱의 네트워크 대기나 화면 렌더링 시간이 포함되지 않습니다.",
    references: [
      ["모델 배치 확인", "https://docs.ollama.com/faq"],
      ["벤치마크 옵션", "https://github.com/ggml-org/llama.cpp/blob/master/tools/llama-bench/README.md"],
    ],
  },
  {
    topic: "모델 교체 전 회귀 테스트",
    question: "새 모델이 이전에 맞히던 예외 조건을 놓치면 어떻게 찾을까요?",
    concept: "같은 입력과 채점 기준을 보관해 두면 모델이나 프롬프트를 바꿀 때 성능이 떨어진 사례를 다시 찾을 수 있습니다. 총점이 같아도 틀린 문항은 달라질 수 있습니다.",
    experiment: "‘토요일 접수, 둘째 주 제외’처럼 예외가 있는 가상 공지 10개와 정답표를 만듭니다. 이전 모델과 새 모델에 각각 세 번씩 입력합니다. 모델 파일 식별값, 실행기 버전, 프롬프트와 생성 설정도 함께 기록합니다.",
    interpretation: "세 번 모두 맞힌 문항, 한 번이라도 틀린 문항을 구분합니다. 이전에는 항상 맞혔지만 새로 틀린 문항을 먼저 읽으세요. 예외 누락과 없는 정보 추가를 나누고, 수정 후에는 실습에 쓰지 않은 새 문항으로 재검증합니다.",
    references: [["반복 평가 설계", "https://www.anthropic.com/research/demystifying-evals-for-ai-agents"]],
  },
];
