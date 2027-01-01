/* ─────────────────────────────────────────────
   홈페이지 설정
   1) firebase 칸을 채우면 모두가 함께 쓰는 진짜 홈페이지가 됩니다.
      비어 있으면 "미리보기"로 열리고, 적은 내용은 그 기기에만 남습니다.
   2) 헌금 계좌는 여기서만 바꿀 수 있습니다. (홈페이지 안에서는 아무도 못 바꿉니다)
   ───────────────────────────────────────────── */
window.SITE = {
  firebase: { apiKey: 'AIzaSyBoYX9MJJZwc0mjqEJNQQ1yx6ushJnznMo', authDomain: 'sangrak-youth.firebaseapp.com', projectId: 'sangrak-youth', appId: '1:148470070765:web:8579065323e909721d3be4' },
  /* 예)
  firebase: {
    apiKey: "...", authDomain: "...", projectId: "...", appId: "..."
  },
  */
  church: {
    name: '상락교회 중고등부',
    place: '상락교회 2층 중고등부실',
    when: '매주 일요일 11시',
    phone: '061-278-8401',
    address: '목포시 남농로15번길 7-1 (용해동)',
    map: 'https://map.kakao.com/?q=' + encodeURIComponent('목포상락교회')
  },
  giving: { bank: '카카오뱅크', number: '3333-31-9488997' },
  noFriday: ['2027-01-01'],          // 금요기도회가 없는 날
  youtube: {
    name: '목포상락TV', handle: '@SRCH_TV', url: 'https://www.youtube.com/@SRCH_TV',
    feed: location.hostname.endsWith('.github.io') ? `https://raw.githubusercontent.com/${location.hostname.split('.')[0]}/${location.pathname.split('/')[1]}/main/videos.json` : 'videos.json',   // 자동으로 갱신되는 최신 영상 목록
    /* 목록을 못 읽을 때 보여 줄 영상 */
    videos: [
      { vid: 'ODnAwXPCKMU', len: '5:34', when: '2026년 성탄절', title: '성탄절 발표 #4 팀 상락 "오직 예수"' },
      { vid: 'zvY5Lfc-jks', len: '0:50', when: '2026년 12월', title: 'CTS 청소년, 청년 찬양 경연대회 "목포상락교회 특별상 찬양"' },
      { vid: 'FDgNr8bD1fM', len: '26:16', when: '2026년 12월 27일', title: '12월 27일 주일 설교 "내가 가장 잘한 일"' },
      { vid: '0Nx9c0WFG-c', len: '16:03', when: '2026년 성탄절', title: '성탄절 발표 #2 성가대 칸타타 "저 하늘의 별"' },
      { vid: 'NAXr1_O04As', len: '5:33', when: '2026년 성탄절', title: '성탄절 발표 #1 유초등부 "세상에서 가장 귀한 이야기"' },
      { vid: 'Em9Z4SJM5m0', len: '5:29', when: '2026년 12월 27일', title: '12월 27일 목포상락교회 성가대 찬양 "눈물의 자리"' },
      { vid: '_2R6k-B6XeE', len: '31:11', when: '2026년 12월 20일', title: '12월 20일 주일 설교 "감사와 배려가 충만한 공동체"' },
      { vid: 'ptxD21rqc7U', len: '31:55', when: '2026년 12월 13일', title: '12월 13일 주일 설교 "창백한 푸른 점에 찾아오신 사랑"' }
    ]
  },
  /* 파일로 함께 올린 설교. 관리 탭에서 올린 설교는 자동으로 여기에 더해집니다. */
  sermons: [
    { id: '2027-01-03', date: '2027-01-03', title: '다른 우리, 같은 예수', ref: '로마서 16:3~4', url: 'sermons/2027-01-03.html' },
    { id: '2026-12-27', date: '2026-12-27', title: 'to be continued…', ref: '시편 65:11', url: 'sermons/2026-12-27.html' }
  ]
};
