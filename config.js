// ✏️ 기본 데이터입니다. 화면에서 수정한 내용은 이 브라우저(localStorage)에만 저장돼요.
// 아래 항목은 모두 "예시" 데이터예요. 화면에서 지우고 내 것으로 바꿔 쓰세요.
window.DASHBOARD_CONFIG = {
  owner: "승미",
  blogName: "집순미의 우리집 이야기",
  wedding: { date: "2027-03-27", time: "12:20", venue: "동탄 아르떼벨라" },
  moveIn: { date: "2028-07-01", note: "2028년 7월경 입주 예정 (대략적인 날짜)", place: "화성동탄2 C14블록 동탄역 e편한세상 어반원 · 6년 분양전환 공공임대" },
  routine: [
    { id: "r1", time: "07:30", title: "기상 · 물 한 잔" },
    { id: "r2", time: "09:00", title: "블로그 글 쓰기" },
    { id: "r3", time: "12:00", title: "점심 · 휴식" },
    { id: "r4", time: "14:00", title: "체험단 촬영 · 후기 작성" },
    { id: "r5", time: "17:00", title: "산책 · 운동" },
    { id: "r6", time: "20:00", title: "결혼 준비 체크" },
    { id: "r7", time: "22:30", title: "하루 정리 · 취침 준비" }
  ],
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
  moveTodo: [
    { id: "h1", title: "(예시) 입주 일정 공지 확인", due: "2028-03", done: false },
    { id: "h2", title: "(예시) 이사업체 견적 비교", due: "2028-05", done: false },
    { id: "h3", title: "(예시) 인터넷 · 가전 설치 예약", due: "2028-06", done: false },
    { id: "h4", title: "(예시) 전입신고 · 주소 변경", due: "2028-07", done: false }
  ]
};
