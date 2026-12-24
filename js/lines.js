// 게임이 말하는 모든 문장. 이름 = assets/voice/<이름>.mp3 (녹음이 없으면 기기 음성으로 읽음)
// 문장을 고치면 그 녹음도 다시 만들고, 만들 때까지는 assets/voice/index.json 에서 이름을 빼 두기
const TENS = ['열', '스무', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔', '백'];
export const LINES = {
  c3: '셋!', c2: '둘!', c1: '하나!', go: '퐁!',
  ...Object.fromEntries(TENS.map((t, i) => [`n${(i + 1) * 10}`, `${t} 번!`])),
  more: '풍선이 하나 더!', grow: '풍선이 커져요!', fast: '조금 빨라져요!',
  'stage-morning': '우리 집 뒷마당에 왔어요!', 'stage-park': '꽃 핀 공원에 왔어요!', 'stage-beach': '바닷가에 왔어요!',
  'stage-sunset': '노을 언덕에 왔어요!', 'stage-night': '별빛 축제에 왔어요!',
  falling: '떨어진다!', again: '괜찮아, 다시!', last: '이제 하나 남았어요!', over: '아이고, 다 떨어졌어요!',
  apart: '옆 사람과 한 걸음 떨어져요!',
  'end-best': '새 기록이에요!', 'end-50': '풍선 띄우기 달인 가족!', 'end-30': '와, 정말 잘 지켰어요!',
  'end-10': '손발이 척척 맞아요!', 'end-0': '다음엔 더 높이 퐁퐁!',
};
