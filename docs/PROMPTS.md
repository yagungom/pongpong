# 퐁퐁! 풍선 띄우기 — 그림 프롬프트 (10장)

> ✅ 2026-12-21 ChatGPT가 10장 모두 그림 → Claude가 webp로 정리해 적용 (시트 1152×768, 배경 1280×853, 아이콘은 `art/icon.png` 1024 원본 + `icons/` 크기별). 다시 그릴 때만 아래를 쓰세요 (새로 그리면 `assets/` 의 같은 이름 webp를 지우고 png로 넣으면 게임이 png를 씀).

지금 게임 속 그림은 모두 코드로 그린 임시 그림이에요. 아래 그림을 **정해진 경로·이름 그대로** 넣으면 게임이 알아서 바꿔 씁니다 (없는 그림은 계속 코드 그림, 일부만 넣어도 됨).
작업 순서는 `docs/CODEX.md`.

| # | 그림 | 저장 경로 | 크기 | 게임에서 |
|---|---|---|---|---|
| 1 | 풍선 5색 시트 | `assets/balloon/balloons.png` | 1536×1024 | 기본 풍선 (얼굴은 게임이 그림) |
| 2 | 모양 풍선 시트 | `assets/balloon/shapes.png` | 1536×1024 | 20번부터 섞여 나오는 하트·별·수박… 풍선 |
| 3 | 효과 시트 | `assets/fx/fx.png` | 1536×1024 | 터진 조각·반짝 별·펑 구름·하트 목숨 |
| 4 | 자리 색 손 시트 | `assets/fx/gloves.png` | 1536×1024 | 카메라에 보이는 내 손 표시 (자리 색) |
| 5 | 장소 1: 우리 집 뒷마당 (아침) | `assets/bg/morning.png` | 1536×1024 | 첫 화면 + 0~19번 |
| 6 | 장소 2: 꽃 핀 공원 (한낮) | `assets/bg/park.png` | 1536×1024 | 20~39번 |
| 7 | 장소 3: 바닷가 | `assets/bg/beach.png` | 1536×1024 | 40~59번 |
| 8 | 장소 4: 노을 언덕 | `assets/bg/sunset.png` | 1536×1024 | 60~79번 |
| 9 | 장소 5: 별빛 축제 (밤) | `assets/bg/night.png` | 1536×1024 | 80번부터 |
| 10 | 앱 아이콘 | `assets/icon/icon.png` | 1024×1024 | 무브잼 게임팩·홈 화면 아이콘 |

순서는 1번(풍선)부터. 2~4번·10번은 1번을 참고 이미지로 넣어 같은 그림체로, 6~9번은 5번을 참고해 같은 구도로.

## 게임이 그림을 쓰는 방식 (그릴 때 꼭 지킬 것)

- 1~4번 시트는 **가로 3칸 × 세로 2줄**, 같은 크기의 칸 6개(각 512×512). 게임이 칸마다 그림이 있는 곳만 잘라서 씀 → **그림이 칸 밖으로 나가거나 옆 칸과 닿으면 안 됨**
- 칸 순서는 **윗줄 왼쪽 → 오른쪽, 아랫줄 왼쪽 → 오른쪽** (①②③ / ④⑤⑥). 비우라고 한 칸은 완전히 비워 두기
- 1~4번은 투명 배경 PNG (안 되면 아주 깨끗한 흰색 단색 — 게임이 가장자리 흰색을 지움. 회색·그라데이션·그림자 바닥은 안 됨)
- **1번 풍선에는 얼굴·글자·끈을 그리지 않음.** 게임이 표정(웃음·깜짝·^^)을 바꿔 가며 그리고, 흔들리는 끈도 게임이 그려요. 아래쪽 가운데에 작은 매듭만
- 1·2번 풍선은 **정면, 똑바로 선 모양**(기울이지 않기), 모두 같은 크기. 게임이 맞을 때 납작하게 찌그러뜨리고 기울여요. 2번 모양 풍선도 아래 가운데에 작은 매듭, 끈 없음
- 5~9번 배경 위로 풍선이 날아다니고, 바닥 12%쯤에는 사람 자리 매트가 덮여요. 그래서 **가운데와 위쪽 하늘은 비워 두고**, 큰 물건은 양쪽 가장자리에만. 아래 20%는 평평한 바닥(잔디·모래 등)
- 다섯 장 배경은 **같은 구도**(지평선 높이·양옆 물건 자리)로, 장소와 시간만 바뀌게. 게임이 1초 동안 스르르 바꿔요
- 카메라 모드에서는 배경 위에 카메라 화면(내 모습)이 덮여요. 폰 모드·첫 화면에서 배경이 그대로 보여요

## 공통 스타일 (모든 그림 앞에 붙이기)

```
Bright, cheerful children's game illustration, clean vector-like shapes with soft cel shading, thick but soft dark-navy outlines, saturated primary colors (red, yellow, blue, green, orange), friendly and simple for ages 3–7, high polish like a premium family console game. No text, no numbers, no letters, no logos, no watermark. Not resembling any existing cartoon, game or brand character. No red cross symbols.
```

## 시트 공통 (1~4번 앞에 공통 스타일 다음으로 붙이기)

```
A sprite sheet on a pure transparent (or plain flat white) background, laid out as an exact grid of 3 columns × 2 rows of equal 512×512 cells. One object per cell, centered, never touching the cell edges or neighbouring cells. No shadows on the ground, no background scenery.
```

## 1. 풍선 5색 시트 — `assets/balloon/balloons.png`

```
Each cell contains ONE shiny round latex party balloon, front view, standing perfectly upright, slightly egg-shaped (a little wider at the top), with a small tied knot at the bottom center. NO face, NO string, NO ribbon. Glossy highlight at the upper left, gentle darker rim at the edges. Every balloon is the same size and shape, filling about 70% of the cell height.
Cell order: ① red, ② yellow, ③ blue, ④ green, ⑤ orange, ⑥ completely empty.
```

## 2. 모양 풍선 시트 — `assets/balloon/shapes.png`

```
Each cell contains ONE shiny foil/latex novelty balloon, front view, upright, same overall size (about 70% of the cell height), small tied knot at the bottom center, NO string. Each has a tiny simple cute face (two dot eyes and a small smile) except where noted.
Cell order: ① a glossy red heart balloon, ② a glossy golden-yellow five-pointed star balloon, ③ a round watermelon balloon (green striped rind, no face), ④ a blue fish-shaped balloon with a little tail fin, ⑤ a fluffy white cloud-shaped balloon with pale blue shading, ⑥ an orange sun balloon with short rounded rays.
```

## 3. 효과 시트 — `assets/fx/fx.png`

```
Game effect icons, bold and readable when small.
Cell order: ① a few torn rubber balloon scraps (red), flying apart, ② a single sparkling yellow star with a white glint, ③ a round puffy white "poof" burst cloud with little speed lines (no letters), ④ a glossy full red heart with a white highlight and navy outline, ⑤ the same heart shape but empty: pale grey-white inside with the same outline, ⑥ a small bundle of colorful confetti pieces and streamers.
```

## 4. 자리 색 손 시트 — `assets/fx/gloves.png`

```
Each cell contains ONE big friendly cartoon open hand (palm facing the viewer, fingers spread, mitten-like rounded fingers, like a soft foam glove), same size and same pose in every cell, filling about 75% of the cell. A soft white rim around each hand so it stands out on any photo.
Cell order: ① coral red hand, ② sky blue hand, ③ sunny yellow hand, ④ grass green hand, ⑤ completely empty, ⑥ completely empty.
```

## 5~9. 장소 배경 — 공통 (5~9번 프롬프트 앞에 붙이기)

```
A full-bleed wide landscape background for a family balloon game, 1536×1024. Fixed composition shared by all five scenes: horizon at about 70% from the top; the bottom 20% is flat, even ground with no objects (people stand there); a few scenery objects only at the far left and far right edges; the center and the whole upper area are open sky with only a few small clouds near the edges. No people, no animals, no balloons.
```

### 5. 우리 집 뒷마당 (아침) — `assets/bg/morning.png`
```
A sunny morning in a cozy family backyard: clear sky-blue sky, soft sun in the top-right corner, a low white picket fence along the horizon, a round tree and a little flower bush at the far left, a corner of a warm-colored house wall and window at the far right. Ground: bright, even green lawn.
```

### 6. 꽃 핀 공원 (한낮) — `assets/bg/park.png`
```
A bright noon in a flower park: deep clear blue sky, distant rolling green hills, colorful tulip beds and a round tree at the far left, a small flower arch at the far right. Ground: even green lawn with tiny scattered flowers only at the very edges.
```

### 7. 바닷가 — `assets/bg/beach.png`
```
A cheerful sunny beach: blue sky, calm turquoise sea along the horizon with tiny white wave lines, a palm tree at the far left, a striped beach umbrella and a sand bucket at the far right. Ground: smooth, even golden sand.
```

### 8. 노을 언덕 — `assets/bg/sunset.png`
```
A warm sunset on a grassy hill: orange-peach-pink sky (no purple), a big soft orange sun low near the right of the horizon, long gentle hills in amber and olive tones, a round tree at the far left and tall swaying grass at the far right. Ground: even golden-green grass.
```

### 9. 별빛 축제 (밤) — `assets/bg/night.png`
```
A friendly festive night (bright enough for kids, not scary): deep navy-blue sky with many twinkling stars and a big pale crescent moon at the top right, strings of warm round paper lanterns along the far left and far right edges, distant small fireworks bursts near the edges. Ground: even dark-green lawn softly lit by the lanterns.
```

## 10. 앱 아이콘 — `assets/icon/icon.png` (1024×1024)

```
A square app icon, full-bleed, no rounded corners drawn. Three shiny party balloons (big red one in the center with a happy closed-eye smile, a yellow one on the left and a blue one on the right, slightly behind) floating up against a bright sky-blue background with one fluffy cloud, a strip of green grass at the bottom, and a friendly coral-red foam glove hand gently bumping the red balloon from below with two tiny yellow sparkle stars. Bold, simple, readable at small sizes. Keep all important shapes inside the central 80% (safe zone).
```
