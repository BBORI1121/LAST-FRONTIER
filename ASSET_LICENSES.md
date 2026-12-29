# 에셋과 런타임 라이선스

## 이 프로젝트를 위해 만든 콘텐츠

- 캐릭터와 장비, 지형 및 건물은 Three.js로 표현한 자체 절차적 모델입니다.
- 로비 배경 `public/assets/textures/lobby.webp`와 베일 섬 이미지 `public/assets/textures/vale.webp`는 OpenAI 이미지 생성 도구로 제작했습니다.
- 로비 음악 `public/assets/sounds/vale.mp3`는 OpenAI Sound 도구로 이 게임을 위해 생성한 곡입니다.
- 다른 상용 게임의 모델, 로고, 음악이나 지도 파일을 사용하지 않았습니다.

## 외부 라이브러리 및 글꼴

실행 중 사용하는 의존성의 버전은 [package-lock.json](package-lock.json)에 기록했습니다. [배포용 저작권 고지와 라이선스 전문](public/THIRD_PARTY_NOTICES.txt)은 Vite 빌드 시 게임 첫 화면과 같은 경로의 `THIRD_PARTY_NOTICES.txt`로 복사됩니다.

| 용도 | 패키지와 출처 | 버전 | 라이선스 |
| --- | --- | --- | --- |
| 3D 렌더링 | [three](https://threejs.org/) | 0.180.0 | MIT |
| 물리 연산 | [@dimforge/rapier3d-compat](https://github.com/dimforge/rapier.js) | 0.19.3 | Apache-2.0 |
| UI 아이콘 | [lucide](https://lucide.dev/) | 0.544.0 | ISC, Feather에서 유래한 부분은 MIT |
| 영문 제목 | [@fontsource/anton](https://fontsource.org/fonts/anton) | 5.3.1 | SIL OFL 1.1 |
| 영문 및 숫자 | [@fontsource/barlow-condensed](https://fontsource.org/fonts/barlow-condensed) | 5.3.1 | SIL OFL 1.1 |
| 한국어 | [@fontsource-variable/noto-sans-kr](https://fontsource.org/fonts/noto-sans-kr) | 5.3.2 | SIL OFL 1.1 |

글꼴은 Fontsource가 배포한 웹폰트 파일을 사용합니다. 패키지의 저작권 고지와 이용 허락 조건을 유지하고 글꼴을 단독으로 판매하지 않습니다. 의존성이나 외부 파일을 업데이트할 때는 해당 버전의 조건과 배포용 고지 파일을 함께 점검하세요.
