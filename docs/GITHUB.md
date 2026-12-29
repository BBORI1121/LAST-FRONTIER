# GitHub Pages에서 게임 열기

이 설정은 처음 한 번만 하면 됩니다. 이후에는 `main` 브랜치에 변경 사항을 저장할 때마다 GitHub가 게임을 검사하고 배포합니다. PC에 개발 프로그램을 설치하거나 명령어를 입력할 필요가 없습니다.

이 프로젝트는 [BBORI1121/LAST-FRONTIER](https://github.com/BBORI1121/LAST-FRONTIER)에 파일이 올라가 있습니다. 해당 저장소를 사용하는 경우에는 **[Pages 설정 열기](https://github.com/BBORI1121/LAST-FRONTIER/settings/pages)**를 누르고 3번부터 진행하세요. 1번과 2번은 사본을 새 저장소에 배포할 때만 필요합니다.

## 1. 저장소 준비하기

이미 GitHub 저장소에서 `src`, `index.html`, `package.json`, `.github/workflows/deploy.yml`이 보이면 **3번**으로 이동하세요.

1. GitHub에 로그인하고 [새 저장소 만들기](https://github.com/new)를 엽니다.
2. **Repository name**에 `last-frontier`를 입력합니다. 같은 이름을 이미 사용한다면 다른 이름을 선택해도 됩니다.
3. 코드를 누구나 볼 수 있어도 괜찮을 때만 **Public**을 선택합니다. GitHub Free 계정의 Pages는 공개 저장소를 지원합니다. 비공개 저장소의 Pages 지원 여부는 요금제에 따라 다르며, 게임 주소는 별도로 공개될 수 있습니다.
4. **Add README**, **Add .gitignore**, **Add license**는 꺼 두고 **Create repository**를 누릅니다. 기본 브랜치는 `main`을 사용합니다.

## 2. 프로젝트 파일 올리기

### Codex가 업로드하도록 연결하기

GitHub 연결이 끊긴 경우 ChatGPT의 **설정 → 플러그인 → GitHub**에서 로그인하거나 다시 연결합니다. GitHub 권한 화면에서 **Only select repositories**를 선택한 경우 방금 만든 저장소를 추가하고 **Save** 또는 **Install**을 누릅니다. Codex에 저장소 주소를 알려 주고 현재 작업을 올려 달라고 요청합니다. 계정 비밀번호와 토큰은 채팅에 입력하지 마세요.

### 브라우저로 직접 올려야 할 때

1. 프로젝트 소스 ZIP 파일을 내려받고 압축을 풉니다. `index.html`과 `package.json`이 보이는 폴더를 엽니다.
2. 빈 저장소에서 **uploading an existing file**을 누릅니다. 이미 파일이 있다면 **Add file → Upload files**를 누릅니다.
3. 폴더 안의 **파일과 하위 폴더 전체**를 선택해서 업로드 영역으로 드래그합니다. `index.html`이 곧바로 저장소 첫 화면에 오도록 합니다. ZIP 파일, 상위 폴더, `.git`, `node_modules`, `dist`, 비밀키나 비밀번호는 올리지 마세요.
4. **Commit changes**를 누릅니다. 저장소의 **Code** 탭에서 `src`, `public`, `package-lock.json`, `index.html`과 `.github/workflows/deploy.yml`을 확인합니다. 첫 배포는 Pages 설정 전이라 실패할 수 있습니다. 아래 3번에서 다시 실행할 수 있습니다.

**점으로 시작하는 파일이 안 보이면** Windows 파일 탐색기에서는 **보기 → 표시 → 숨긴 항목**을 켭니다. Mac Finder에서는 **⌘ + Shift + .** 키를 누릅니다. `.github` 폴더와 `.gitignore` 파일까지 확인합니다. 브라우저가 숨긴 파일을 건너뛰었다면 다음 방법을 사용하세요.

1. 저장소 **Code → Add file → Create new file**을 누릅니다.
2. **Name your file**에 `.github/workflows/deploy.yml`을 입력합니다. 슬래시를 입력하면 폴더가 만들어집니다.
3. 압축을 푼 프로젝트의 [deploy.yml](../.github/workflows/deploy.yml)을 메모장 같은 기본 텍스트 편집기로 열고 전체 내용을 그대로 복사해 붙여 넣습니다. **Commit changes… → Commit changes**를 누릅니다.
4. `.gitignore`도 누락됐다면 같은 방식으로 이름을 `.gitignore`로 입력하고 [원본 파일](../.gitignore)을 복사합니다.

## 3. Pages를 켜고 배포하기

1. 저장소 상단 **Settings**를 누르고 왼쪽의 **Pages**로 이동합니다. 창이 좁아 **Settings**가 보이지 않으면 상단의 **…** 메뉴도 확인하세요.
2. **Build and deployment → Source**에서 **GitHub Actions**를 선택합니다. 이 프로젝트에 배포 파일이 이미 있으므로 템플릿을 추가할 필요가 없습니다.
3. 상단 **Actions** 탭에서 **Deploy LAST FRONTIER**를 고르고 오른쪽 **Run workflow**를 누릅니다. 브랜치가 `main`인지 확인하고 초록색 **Run workflow**를 누릅니다.
4. 새 실행을 열고 **build**와 **deploy** 옆에 초록색 체크가 나타날 때까지 기다립니다. **deploy** 아래에 표시된 URL을 누르거나 **Settings → Pages → Visit site**를 눌러 게임을 엽니다. 이 주소를 즐겨찾기에 추가하면 다음부터 바로 플레이할 수 있습니다.

## 문제가 생겼을 때

| 화면에 보이는 증상 | 확인할 곳 |
| --- | --- |
| **Settings**나 **Pages**가 없음 | 저장소 관리자 권한과 계정의 Pages 지원 여부를 확인합니다. |
| **Actions**가 비활성화됨 | **Settings → Actions → General**에서 GitHub가 제공하는 공식 Actions 실행을 허용합니다. 조직에서 관리하는 경우 관리자에게 문의합니다. |
| **Run workflow**가 없음 | 저장소 기본 브랜치가 `main`이고 그 안에 `.github/workflows/deploy.yml`이 있는지 확인합니다. |
| **build**가 빨간색 | 실패한 실행에서 **build**를 열고 빨간 단계의 메시지를 확인합니다. 저장소 첫 화면에 `package.json`, `package-lock.json`, `public`, `src`가 있는지 확인하세요. |
| **deploy**가 회색이고 skipped로 표시됨 | Pages를 켜기 전에 시작한 실행입니다. 3번의 설정 후 새 워크플로를 실행하세요. |
| **deploy**가 빨간색 | **Settings → Pages → Source**가 **GitHub Actions**인지 확인한 뒤 **Run workflow**를 다시 누릅니다. |
| 404 또는 이전 화면 | **Settings → Pages → Visit site**의 실제 주소를 사용합니다. 첫 배포 후 반영에 몇 분 걸릴 수 있습니다. 최신 **deploy**가 성공하면 새로고침합니다. |

이 워크플로는 Node.js 24 환경에서 잠금 파일의 의존성을 설치하고 단위 테스트가 있으면 실행합니다. TypeScript 검사와 Vite 빌드가 성공하고 게임 첫 화면과 라이선스 파일이 만들어져야 `dist` 폴더가 게시됩니다. 브라우저 조작 테스트는 클라우드에서 별도로 실행합니다. GitHub가 실행할 때 발급하는 단기 권한을 사용하므로 별도의 비밀키를 추가할 필요가 없습니다.

[GitHub 공식 Pages 설정 안내](https://docs.github.com/ko/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
