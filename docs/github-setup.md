# GitHub 운영 안내

## 초기 설정

1. 공개 `RoadInsight` 저장소에 이 프로젝트만 올립니다. 기존 작업 폴더 전체, API 시험 서버, 개인 검토메모는 올리지 않습니다.
2. Secrets에 `DATA_GO_KR_API_KEY`와 `EX_API_KEY`를 각각 등록합니다. Encoding/Decoding 키 중 하나를 입력할 수 있으며 수집기가 URL 인코딩을 한 번 적용합니다.
3. Actions의 **Collect API data for review**를 기본 브랜치에서 수동 실행합니다. 먼저 `odcloud`, 다음 `ex`를 권장합니다.
4. 전체 페이지 수집이 성공한 경우에만 artifact가 생성됩니다. `manifest.json`의 건수·페이지·기준 데이터 해시를 확인합니다. API 시험 당시 첫 페이지 성공과 전체 수집 성공은 다릅니다.
5. 전체 수동 수집을 확인한 후 Actions Variables에 `ENABLE_SCHEDULED_COLLECTION=true`를 등록하면 매주 월요일 오전 07:17(한국시간)에 수집합니다. 기본값은 비활성입니다. 정각의 혼잡을 피하기 위해 17분으로 설정했습니다.
6. 사이트 공개 시 Settings → Pages → Source를 **GitHub Actions**로 선택하고, **Publish reviewed application**을 기본 브랜치에서 수동 실행합니다. 데이터 수집만으로 사이트가 배포되지는 않습니다. `github-pages` 환경의 승인자·허용 브랜치를 설정할 수 있습니다.

## 수집 결과 승인

1. `pending-review.json`은 전부 `pending`입니다. `rowRef`는 원문 행 참조이며 사업 ID가 아닙니다. 이름이 같아도 사업 범위·노선·공구가 확인되기 전에는 병합하지 않습니다.
2. 원문 행, 출처 데이터셋 날짜, 사업 범위, 기존 값, 제안 값, 단위·금액 종류, 기간의 정밀도를 대조합니다. 수집일을 자료 기준일이나 전체 검토일로 쓰지 않습니다.
3. 도급액(원) 원문 0은 `zero-meaning-unconfirmed`로 남깁니다. 빈값과 실제 0을 구분합니다. 공사비(백만원), 사업비(억원), 토공량(천㎥)을 혼동하지 않습니다. 날짜의 연·월 정보에 임의 일자를 붙이지 않습니다. 사업·노선 전체 수치를 개별 공구에 그대로 덮어쓰지 않습니다.
4. 승인된 기존 사업 갱신은 `data/approved-updates.json`에 경로·기존값·변경값을 명시하고 `data/data.json`과 변경 이력을 함께 수정하는 PR로 만듭니다. 빌드와 보존 검증이 모두 통과한 변경만 병합합니다. 현재 보호 규칙은 신규 엔터티와 ID 변경을 차단합니다.
5. 신규 사업은 별도 검토 후 고유 ID·출처·등록 이력과 함께 승인합니다. 현 단계 수집기는 새 ID를 발급하거나 신규 사업을 등록하지 않습니다. 신규 등록을 허용할 보호 규칙·중복 검증은 후속 개발 대상입니다.
6. 승인 후 웹 공개는 별도의 수동 배포 작업으로 진행합니다. artifact의 승인 상태를 바꾸는 것만으로 배포되지 않습니다.

## 일정과 범위

현재 GitHub는 `timezone: Asia/Seoul`을 지원합니다. 월요일 07:17은 UTC 일요일 22:17입니다. 인수인계 예시의 UTC 월요일 22:00은 한국 화요일 07:00이며, UTC 매월 1일 23:00은 한국 매월 2일 08:00이므로 그대로 쓰지 않습니다. 월초 작업은 `timezone: Asia/Seoul`과 `0 8 1 * *`를 사용하면 날짜 혼동을 피할 수 있습니다. 현재 월초·나라장터·CALS 수집은 등록하지 않았습니다.

현재 수집 대상은 2026-11-30 시험한 ODCloud 4종과 한국도로공사 직접 API 1종입니다. ODCloud는 2026년 7~8월 자료를 제공하는 API이며 실시간 사업 상태를 보장하지 않습니다. 공급자가 새 데이터셋을 발행하면 주소와 필드를 다시 검증해야 합니다. EX API의 전체 페이지 동작은 Secrets 등록 후 수동 수집으로 확인해야 합니다. 페이지 번호 무시·총건수 변경·인증 실패·필드 변경 시 실패 처리하고 부분 자료를 게시하지 않습니다.

GitHub 예약 작업은 지연될 수 있으며 공개 저장소는 장기간 활동이 없으면 예약 작업이 비활성화될 수 있습니다. 수집 시각은 실행 예정 시각입니다.

## 보안과 복구

- 키는 수집 단계의 환경변수로만 전달합니다. PR 검증과 Pages 배포에는 키를 주지 않습니다. 외부 포크 코드나 `pull_request_target`에서 Secrets를 사용하지 않습니다.
- 수집 작업 권한은 `contents: read`입니다. 자동 커밋이나 원본 변경은 하지 않습니다. 외부 Action은 확인한 전체 커밋 SHA로 고정했습니다.
- HTTPS 고정 주소만 호출하고 리다이렉트를 거부합니다. 응답 크기·시간·페이지 한도를 적용합니다. 키가 응답에 포함되면 결과 저장을 중단합니다. API 오류 본문과 요청 URL은 출력하지 않습니다.
- 브라우저에는 인증키 입력·저장·직접 요청 기능이 없습니다. 예전 버전에서 이 브라우저에 저장한 키는 환경설정의 ‘이전 API 저장정보 삭제’로 제거할 수 있습니다. 다른 PC·브라우저의 저장정보는 각 환경에서 별도로 삭제합니다.
- 공개 사이트에는 허용 목록의 웹 파일만 업로드합니다. 소스 기준본, 테스트, 스냅샷, 대기 목록은 Pages에 포함되지 않습니다. 공개 Git 저장소 자체의 소스는 누구나 볼 수 있습니다.
- 키 노출 시 원래 제공기관에서 폐기·재발급하고 Secrets를 갱신합니다. 로그 마스킹만으로 이미 노출된 키가 안전해지는 것은 아닙니다.
- 잘못된 반영은 승인 변경 커밋을 되돌리고 다시 검증·배포합니다. 원본 기준본과 고유 ID를 임의로 수정하지 않습니다.

공식 문서: [Secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets), [예약 실행](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), [Pages 사용자 정의 작업](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
