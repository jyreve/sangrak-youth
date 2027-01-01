/* 미리보기에서만 보이는 예시. Firebase를 연결하면 쓰이지 않습니다. */
window.SAMPLE = {
  members: [{ id: 'student:김예시', name: '김예시', role: 'student', ok: false, at: 1 }, { id: 'teacher:이예시', name: '이예시', role: 'teacher', ok: false, at: 2 }],
  chat: [
    ['x1', '예시 학생 가', '오늘 찬양 진짜 좋았다'], ['x1', '예시 학생 가', '2절부터 다 같이 부른 거'], ['x3', '예시 학생 나', '인정ㅋㅋㅋ'], ['x3', '예시 학생 나', '나 목 쉬었어'],
    ['x2', '예시', '다들 오늘 최고였어요', 'teacher'], ['x2', '예시', '다음 주일 11시, 2층에서 만나요', 'teacher'], ['x1', '예시 학생 가', '넵!'], ['x4', '예시 학생 다', '저 친구 데려가도 돼요?'],
    ['x2', '예시', '그럼요, 대환영', 'teacher'], ['x4', '예시 학생 다', '와 감사합니다'], ['x3', '예시 학생 나', '금요기도회는 몇 시예요?'], ['x2', '예시', '저녁 7시 50분, 3층 본당이에요', 'teacher'], ['x3', '예시 학생 나', '갈게요!']
  ].map(([uid, name, text, role], i) => ({ id: 's' + i, room: 'all', uid, name, text, role, at: i + 1, ...(i === 4 && { amen: ['x1', 'x3'] }), ...(i === 2 && { lol: ['x1'] }) })),
  photos: [
    { id: 'p6', uid: 'x', name: '예시', text: '케이크 만들던 날', src: 'img/cake.jpg', thumb: 'img/cake.jpg', at: 6 },
    { id: 'p5', uid: 'x', name: '예시', text: '카페에서 다 같이', src: 'img/cafe.jpg', thumb: 'img/cafe.jpg', at: 5 },
    { id: 'p4', uid: 'x', name: '예시', text: '예배 시작 전', src: 'img/pew.jpg', thumb: 'img/pew.jpg', at: 4 },
    { id: 'p3', uid: 'x', name: '예시', text: '찰칵', src: 'img/uniform.jpg', thumb: 'img/uniform.jpg', at: 3 },
    { id: 'p1', uid: 'x', name: '예시', text: '성탄 축하 무대', src: 'img/stage.jpg', thumb: 'img/stage.jpg', at: 2 },
    { id: 'p2', uid: 'x', name: '예시', text: '졸업 축하한 날', src: 'img/together.jpg', thumb: 'img/together.jpg', at: 1 }
  ],
  prayers: [{ id: 'r1', uid: 'x', name: '예시 친구', text: '새 학기에 좋은 친구를 만나게 해 주세요.', at: 1, amen: ['a', 'b'] }]
};
