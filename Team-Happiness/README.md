## 기존 해피니스 홈페이지 업데이트 v4

연습경기는 감독이 라인업에서 + 타순 추가를 누를 때마다 DH 한 명이 추가됩니다. 투수는 타순에서 제외 항목을 해제하면 투수도 타격합니다. 타순 줄이기는 마지막 DH 자리를 제거합니다. 리그경기는 9번까지입니다.

감독은 선수단에서 선수를 누르고 선수 정보 수정을 선택해 주·부 포지션 등을 저장할 수 있습니다. 최고 관리자의 직책은 감독이 바꿀 수 없고 다른 사람의 생년월일은 감독에게 공개되지 않습니다. 선수단 분류는 주 포지션 기준입니다. 등록 선수의 배번은 타자 라인업과 참불 명단에 이름보다 먼저 표시합니다. 게임원 자동 연동은 포함되지 않습니다.

기존 저장소 최상위에 Team-Happiness 폴더를 병합하세요. 아래 신규 설치 절차는 건너뜁니다.

경기·훈련 탭에서 일정을 선택하면 최고 관리자와 감독에게 경기 삭제 또는 훈련 삭제가 표시됩니다. 영구 삭제를 누르면 해당 일정 및 관련 기록이 사라지며 복구할 수 없습니다. 경기를 마칠 때는 경기 종료를 선택해 결과를 저장하세요.

# 천안 해피니스 야구단 | 구글 로그인 배포 안내

팀원은 구글 계정 하나만 사용합니다. 운영자가 컴퓨터에서 아래 순서로 처음 한 번 설정하세요. 기존 ChatGPT 사이트와 별개의 새 사이트이며 선수단과 경기 기록은 빈 상태로 시작합니다. 실제 가입을 받기 전까지 링크를 팀에 공유하지 마세요.

## 1. GitHub에 올리기

1. ZIP을 컴퓨터에서 풀고 [GitHub 새 저장소](https://github.com/new)에서 team-happiness를 만듭니다. 공개 범위는 Private을 권장합니다.
2. 저장소에서 Upload files 또는 uploading an existing file을 누릅니다.
3. 압축을 푼 폴더 **안의 파일과 폴더를 전부** 끌어 놓고 Commit changes를 누릅니다. ZIP 자체를 올리지 마세요.
4. 저장소 첫 화면에서 package.json, package-lock.json, netlify.toml, login.js, public, netlify, lib, tests가 바로 보여야 합니다. 점으로 시작하는 파일이 안 보여도 배포 설정은 netlify.toml에 포함돼 있습니다.

## 2. Netlify에 연결하기

1. [Netlify](https://app.netlify.com/)에서 Add new project → Import an existing project → GitHub → team-happiness를 선택합니다. GitHub에서 권한을 요청하면 이 저장소만 선택합니다.
2. Base directory는 비워 둡니다. Build command는 `npm run build`, Publish directory는 `public`, Functions directory는 `netlify/functions`입니다. netlify.toml에서 자동으로 읽습니다.
3. Deploy 후 프로젝트 이름을 team-happiness로 변경합니다. 이미 사용 중이면 team-happiness-cheonan 등 가능한 이름을 고릅니다. **실제 생성된 도메인**을 복사하세요.
4. 처음에는 설정 안내가 뜹니다. 아래 절차를 끝내야 로그인이 됩니다. 단순 파일 끌어놓기 배포나 index.html 더블클릭으로는 서버가 작동하지 않습니다.

## 3. Firebase에서 구글 로그인 켜기

1. [Firebase 콘솔](https://console.firebase.google.com/)에 장기간 사용할 개인 구글 계정으로 접속합니다. 프로젝트 추가 → Team Happiness → 만들기. Google 애널리틱스는 선택 사항입니다.
2. 프로젝트 개요에서 웹 아이콘 **</>** → 앱 닉네임 Happiness → 앱 등록을 누릅니다. Hosting 체크는 생략합니다.
3. 웹 앱의 firebaseConfig 중 **projectId**와 **apiKey** 두 값만 복사합니다. 따옴표와 쉼표는 빼세요. 나중에 톱니바퀴 → 프로젝트 설정 → 일반 → 내 앱 → SDK 설정 및 구성에서도 볼 수 있습니다. 서비스 계정 키 파일은 만들거나 올릴 필요가 없습니다.
4. 빌드 → Authentication → 시작하기 → 로그인 방법(Sign-in method) → Google → 사용 설정 → 지원 이메일 선택 → 저장. 다른 로그인 제공업체는 켤 필요 없습니다.
5. Authentication → 설정(Settings) → 승인된 도메인(Authorized domains) → 도메인 추가. 2단계의 실제 도메인만 입력합니다. 예를 들어 team-happiness.netlify.app 입니다. https:// 또는 끝의 /는 제외합니다. 기본 firebaseapp.com 도메인은 유지하세요.

## 4. Netlify 환경 변수 등록

Netlify 프로젝트 → Project configuration → Environment variables → Add a variable → Add a single variable에서 아래 두 줄을 각각 등록합니다. Functions에 적용되도록 지정하고 운영 환경(Production)에 적용합니다.

| Key | Value |
|---|---|
| CLUB_PROJECT_ID | Firebase의 projectId |
| CLUB_API_KEY | Firebase의 apiKey |

Deploys → Trigger deploy → Deploy project로 다시 배포합니다. 완료 후 실제 Netlify 주소를 Safari 또는 Chrome에서 엽니다.

## 5. 본인만 최고관리자로 지정

1. 본인 구글 계정으로 로그인합니다. 구단 설정 대기 중 화면에서 **내 UID**를 복사합니다. 이메일 주소가 아닙니다. 다른 사람의 UID를 입력하지 마세요.
2. Firebase 콘솔 → Authentication → Users에서 내 이메일에 해당하는 User UID와 일치하는지 확인합니다.
3. Netlify 환경 변수에 **CLUB_OWNER_UID**를 추가하고 복사한 본인의 UID를 붙여 넣습니다. 앞뒤 공백을 제외하고 대소문자를 지킵니다. 다시 배포합니다.
4. 같은 구글 계정으로 새로고침 → 선수 등록. 본인의 직책이 팀원이어도 최고관리자입니다. 지정되기 전에는 누구도 가입을 승인하거나 명단에 접근할 수 없습니다.
5. 다른 구글 계정으로 가입 신청을 시험합니다. 운영자는 우측 프로필 → 가입 신청 관리에서 직책을 확인하고 승인합니다. 희망 직책만으로 권한이 생기지 않습니다.

## 6. 팀원에게 보낼 안내

해피니스 팀 홈페이지에 접속해 Google로 로그인하고 선수 정보를 등록해 주세요. 가입 승인 후 경기·훈련 투표와 기록 입력을 할 수 있어요. 카카오톡에서 로그인 창이 안 뜨면 오른쪽 메뉴에서 Safari 또는 Chrome으로 열어 주세요. 개인 기기에서는 로그인 상태가 유지될 수 있어요. 공용 기기는 우측 프로필에서 꼭 로그아웃해 주세요.

## 운영과 업데이트

- 홈페이지 소유자와 감독은 가입 승인과 직책 변경을 할 수 있습니다. 감독 직책만 라인업을 작성하고 임시저장, 수정, 확정할 수 있습니다. 최고 관리자도 감독 직책이 없으면 확정본만 봅니다. 희망 직책은 가입 승인 시 승인자가 지정해야 적용됩니다. 교체가 입력된 경기의 선발 명단은 잠깁니다.
- Firebase Authentication이 구글 로그인을 처리합니다. Netlify Functions가 ID 토큰과 직책을 확인합니다. 선수·계좌·일정·기록은 Netlify Blobs의 team-happiness 저장소에, 선수 사진은 같은 저장소의 photos/에 보관합니다. Firestore나 Firebase Storage 설정은 필요하지 않습니다.
- 데이터는 해당 Netlify 프로젝트에 연결됩니다. 같은 프로젝트에서 GitHub 기본 브랜치를 업데이트하세요. 새 프로젝트로 재배포하면 기존 기록이 자동 이전되지 않습니다. 기존 프로젝트, 저장소와 Firebase 프로젝트를 삭제하지 마세요. 소스 ZIP에는 실데이터 및 백업이 없습니다.
- 휴대폰에서 다른 브라우저, 비공개 모드 또는 쿠키 삭제 뒤에는 다시 로그인할 수 있습니다. 로그인이 막히면 먼저 승인 도메인과 Google 제공업체 설정을 확인합니다. 도메인 변경 시 새 주소를 다시 승인하세요.
- Firebase 프로젝트나 관리자 UID를 가입 후 임의로 바꾸지 마세요. 연결된 계정의 권한이 변경됩니다. 팀원에게 GitHub·Netlify·Firebase 관리 권한을 공유할 필요가 없습니다.
- 팀 규모용으로 팀 기록을 하나의 JSON으로 읽고 변경 시 버전을 확인해 저장합니다. 새로고침 주기는 화면을 보고 있을 때 약 15초이며 작성 중에는 일부 갱신을 멈춥니다. 사용량과 비용은 각 서비스 대시보드에서 점검하세요.
- 개발용 Node.js 22 이상. npm ci → npm test → npm run build. 실제 배포 전 테스트는 로컬 모의 저장소를 사용합니다. firebase-admin은 구글 ID 토큰 검증에만 사용합니다.

[Firebase Google 로그인](https://firebase.google.com/docs/auth/web/google-signin?hl=ko) · [Netlify 환경 변수](https://docs.netlify.com/build/functions/environment-variables/) · [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/)
