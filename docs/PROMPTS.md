# 퐁퐁! 풍선 띄우기 — 그림 프롬프트 (3장)

지금 게임 속 그림은 모두 코드로 그린 임시 그림이에요. 아래 그림을 **정해진 경로·이름 그대로** 넣으면 게임이 알아서 바꿔 씁니다 (없는 그림은 계속 코드 그림, 일부만 넣어도 됨).
Codex 작업 순서는 `docs/CODEX.md`.

| # | 그림 | 저장 경로 | 크기 |
|---|---|---|---|
| 1 | 풍선 5색 시트 | `assets/balloon/balloons.png` | 1536×1024 가로 |
| 2 | 놀이 배경: 맑은 날 뒷마당 | `assets/bg/park.png` | 1536×1024 가로 |
| 3 | 앱 아이콘 | `assets/icon/icon.png` | 1024×1024 정사각 |

## 게임이 그림을 쓰는 방식 (그릴 때 꼭 지킬 것)

- 1번 시트는 **가로 3칸 × 세로 2줄**, 같은 크기의 칸 6개(각 512×512). 게임이 칸마다 그림이 있는 곳만 잘라서 씀 → **풍선이 칸 밖으로 나가거나 옆 칸과 닿으면 안 됨**
- 칸 순서는 **윗줄 왼쪽 → 오른쪽, 아랫줄 왼쪽 → 오른쪽** (①②③ / ④⑤⑥). ⑥칸은 완전히 비워 두기
- 1번은 투명 배경 PNG (안 되면 아주 깨끗한 흰색 단색 — 게임이 가장자리 흰색을 지움. 회색·그라데이션·그림자 바닥은 안 됨)
- **풍선에는 얼굴·글자·끈을 그리지 않음.** 게임이 풍선 위에 표정(웃음·깜짝·^^)을 바꿔 가며 그리고, 흔들리는 끈도 게임이 그려요. 아래쪽 가운데에 작은 매듭만
- 풍선은 **정면, 똑바로 선 모양**(기울이지 않기). 게임이 맞을 때 납작하게 찌그러뜨리고 기울여요
- 2번 배경 위로 풍선이 날아다니고, 바닥 25%에는 사람 자리 매트가 덮여요. 그래서 **가운데 위쪽 하늘은 비워 두고**, 큰 물건은 양쪽 가장자리에만
- 카메라 모드에서는 배경 위에 카메라 화면(내 모습)이 덮여요. 폰 모드·첫 화면에서 배경이 그대로 보여요

## 공통 스타일 (모든 그림 앞에 붙이기)

```
Bright, cheerful children's game illustration, clean vector-like shapes with soft cel shading, thick but soft dark-navy outlines, saturated primary colors (red, yellow, blue, green, orange) on a clear sky-blue palette, sunny daytime mood, friendly and simple for ages 3–7. No text, no numbers, no letters, no logos, no watermark. Not resembling any existing cartoon, game or brand character. No red cross symbols.
```

## 1. 풍선 5색 시트 — `assets/balloon/balloons.png` (1536×1024)

```
A sprite sheet on a pure transparent (or plain flat white) background, laid out as an exact grid of 3 columns × 2 rows of equal 512×512 cells. Each cell contains ONE shiny round latex party balloon, front view, standing perfectly upright, slightly egg-shaped (a little wider at the top), with a small tied knot at the bottom center. NO face, NO string, NO ribbon. Glossy highlight at the upper left, gentle darker rim at the edges, thick soft navy outline. Every balloon is the same size and shape, centered in its cell, filling about 70% of the cell height, never touching the cell edges.
Cell order (left to right, top row then bottom row):
① red balloon, ② yellow balloon, ③ blue balloon,
④ green balloon, ⑤ orange balloon, ⑥ completely empty.
```

## 2. 놀이 배경: 맑은 날 뒷마당 — `assets/bg/park.png` (1536×1024)

```
A full-bleed landscape background for a family balloon game: a sunny backyard / small park on a clear day. Big open sky-blue sky taking the upper 70% with a few fluffy white clouds near the edges and a soft sun in the top-right corner. Gentle rolling green hills in the distance, a low white picket fence and a couple of round trees and flower bushes only at the far left and far right edges. The bottom 25% is a flat, even, bright green lawn with no objects on it (people stand there). Keep the center and upper-middle area completely open sky. Wide, calm composition, no people, no animals, no balloons.
```

## 3. 앱 아이콘 — `assets/icon/icon.png` (1024×1024)

```
A square app icon, full-bleed, no rounded corners drawn. Three shiny party balloons (big red one in the center with a happy closed-eye smile, a yellow one on the left and a blue one on the right, slightly behind) floating up against a bright sky-blue background with one fluffy cloud, a strip of green grass at the bottom, and a white glove-like round hand marker gently bumping the red balloon from below with two tiny yellow sparkle stars. Bold, simple, readable at small sizes. Keep all important shapes inside the central 80% (safe zone).
```
