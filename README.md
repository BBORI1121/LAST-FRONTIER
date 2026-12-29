# LAST-FRONTIER
3D Battle Royale Game

**LAST FRONTIER**는 브라우저에서 실행되는 한국어 3D 생존 게임입니다. PC용 최신 Chrome 또는 Edge와 WebGL 2, 키보드와 마우스를 권장합니다.

## 처음 플레이하기

게임 페이지에서 오른쪽 위 닉네임을 눌러 이름을 정하세요. 캐릭터 탭에서 정찰병의 장비 색을 바꾸고 마우스로 돌려볼 수 있습니다. 음악은 브라우저의 자동 재생 제한에 따라 첫 클릭 후 재생됩니다.

**게임 시작**을 누르면 베일 항구로 들어갑니다. 마우스 고정 요청이 나오면 허용하세요. 고정이 지원되지 않으면 드래그로 시점을 바꿀 수 있습니다. Esc로 잠시 멈추고 설정이나 조작법을 열 수 있습니다.

| 동작 | 입력 |
| --- | --- |
| 이동 및 달리기 | W A S D, Shift |
| 점프, 앉기, 엎드리기 | Space, C, Z |
| 1인칭과 3인칭 전환 | V |
| 좌우 기울이기 | Q, E |
| 조준 | 마우스 오른쪽 |
| 문 열고 닫기 | F |
| 일시정지, 메뉴 | Esc |

## 개발 환경

플레이할 때는 따로 설치할 필요가 없습니다. 아래는 Codex 클라우드에서 프로젝트를 수정할 때 사용하는 명령입니다.

- Node.js 24에서 `npm ci`로 잠금 파일에 지정된 패키지를 설치합니다.
- `npm run dev`로 Vite 개발 서버를 실행합니다.
- `npm test`로 로직을 검사합니다. 개발 서버가 실행 중일 때 별도 세션에서 `npm run test:browser`로 Playwright 검사를 진행합니다. Chromium 경로는 CHROME_PATH, 테스트할 주소는 GAME_URL로 지정할 수 있습니다.
- `npm run build`는 TypeScript 검사 후 dist 디렉터리에 배포본을 생성합니다. `npm run preview`로 배포본을 확인합니다.

## GitHub Pages 자동 배포

저장소 설정에서 Pages의 Source를 GitHub Actions로 지정합니다. main에 변경이 올라가면 테스트와 빌드가 성공한 경우에만 dist가 배포됩니다. Vite의 상대 경로를 사용해 저장소 이름이 주소에 포함되어도 동작합니다.

[버튼별 상세 안내](docs/GITHUB.md) · [개발 범위](ROADMAP.md) · [변경 이력](CHANGELOG.md) · [라이선스](ASSET_LICENSES.md)
