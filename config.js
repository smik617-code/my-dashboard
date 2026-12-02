// ✏️ 기본 데이터입니다. 화면에서 수정한 내용은 이 브라우저(localStorage)에만 저장돼요.
// 수익·협찬·결혼 할 일은 예시 데이터예요. 하루 루틴은 빈 목록에서 시작해 화면에서 직접 추가해요. 입주 체크리스트 항목 이름은 청약 사이트 목록을 참고했고, 금액은 넣지 않았어요.
window.DASHBOARD_CONFIG = {
  owner: "승미",
  navItems: [
    { id: "home", icon: "🏠", label: "홈" },
    { id: "routine", icon: "⏰", label: "하루 루틴" },
    { id: "blog", icon: "📝", label: "블로그" },
    { id: "wedding", icon: "💍", label: "결혼 준비" },
    { id: "move", icon: "🏡", label: "입주 일정" },
    { id: "market", icon: "📈", label: "시장 브리핑" }
  ],
  blogName: "집순미의 우리집 이야기",
  blogTools: [
    { name: "판다랭크", url: "https://pandarank.net/" },
    { name: "블로랭크", url: "https://blnk.kr/naver-blog-tools" }
  ],
  wedding: { date: "2027-03-27", time: "12:20", venue: "동탄 아르떼벨라" },
  moveIn: { date: "2028-07-01", note: "2028년 7월경 입주 예정 (대략적인 날짜)", place: "화성동탄2 C14블록 동탄역 e편한세상 어반원 · 6년 분양전환 공공임대" },
  routineWeekday: [],
  routineWeekend: [],
  revenue: [
    { id: "m1", month: "2026-07", amount: 120000 },
    { id: "m2", month: "2026-08", amount: 150000 },
    { id: "m3", month: "2026-09", amount: 135000 },
    { id: "m4", month: "2026-10", amount: 210000 },
    { id: "m5", month: "2026-11", amount: 240000 },
    { id: "m6", month: "2026-12", amount: 180000 }
  ],
  sponsors: [
    { id: "s1", name: "(예시) 주방용품 체험단", due: "2026-12-10", status: "진행중" },
    { id: "s2", name: "(예시) 홈카페 원두 협찬", due: "2026-11-25", status: "완료" },
    { id: "s3", name: "(예시) 겨울 이불 리뷰", due: "2026-12-20", status: "대기" },
    { id: "s4", name: "(예시) 청소기 체험단", due: "2026-11-30", status: "지연" }
  ],
  weddingTodo: [
    { id: "w1", title: "(예시) 스드메 최종 확정", due: "2026-12-15", done: false },
    { id: "w2", title: "(예시) 청첩장 문구 · 제작", due: "2027-01-10", done: false },
    { id: "w3", title: "(예시) 신혼여행 항공·숙소 예약", due: "2027-01-31", done: false },
    { id: "w4", title: "(예시) 혼주 한복 · 예복 준비", due: "2027-02-14", done: false },
    { id: "w5", title: "(예시) 식전 영상 · 축가 정하기", due: "2027-02-28", done: false }
  ],
  // 청약당첨된 후 사이트의 옵션·입주 준비 항목. 금액은 넣지 않음.
  cheongyakUrl: "https://cheongyak-after.smik617.chatgpt.site/",
  dowooId: "a109ad6e-6303-4be7-84d4-fbef73552144",
  dowooUrl: "grokbot://app/v1/agent?id=a109ad6e-6303-4be7-84d4-fbef73552144",
  moveTodo: [
    { id: "opt-aircon", title: "시스템에어컨 11-1", tip: "기본형", due: "2027-06", done: false },
    { id: "opt-kitchen", title: "주방가전 4-1 · 인덕션 3구(블랙)", tip: "3구 인덕션 블랙", due: "2027-06", done: false },
    { id: "opt-dressing", title: "가구 5-1 · 침실1 드레스룸", tip: "드레스룸 도어+선반+입식 화장대", due: "2027-06", done: false },
    { id: "opt-living", title: "인테리어 9-1 · 거실특화1", tip: "거실 벽체 스톤패널", due: "2027-06", done: false },
    { id: "opt-bathroom", title: "욕실자재 1안 · 욕실 포세린 벽타일", tip: "욕실 포세린 벽타일 600각 · 무상 제공", due: "2027-06", done: false },
    { id: "opt-flooring", title: "바닥재 1안 · 기능성 륨카펫", tip: "기능성 륨카펫 · 무상 제공", due: "2027-06", done: false },
    { id: "opt-inspection", title: "입주절차 · 사전점검 일정 확인", tip: "LH가 안내하는 사전점검일을 확인해요.", due: "2028-05", done: false },
    { id: "prep-loan", title: "잔금 대출 상담", due: "2028-03", done: false },
    { id: "prep-move", title: "이사업체 견적 비교", due: "2028-05", done: false },
    { id: "prep-install", title: "인터넷 · 가전 설치 예약", due: "2028-06", done: false },
    { id: "prep-reg", title: "전입신고 · 주소 변경", due: "2028-07", done: false }
  ]
};
