# GitHub 운영 안내

## 초기 설정

1. 공개 `RoadInsight` 저장소에 이 프로젝트만 올립니다. 기존 작업 폴더 전체, API 시험 서버, 개인 검토메모는 올리지 않습니다.
2. Secrets에 `DATA_GO_KR_API_KEY`와 `EX_API_KEY`를 각각 등록합니다. Encoding/Decoding 키 중 하나를 입력할 수 있으며 수집기가 URL 인코딩을 한 번 적용합니다.
3. Actions의 **Collect API data for review**를 기본 브랜치에서 수동 실행합니다. 먼저 `odcloud`, 다음 `ex`를 권장합니다.
4. 전체 페이지 수집이 성공한 경우에만 artifact가 생성됩니다. `manifest.json`의 건수·페이지·기준 데이터 해시를 확인합니다. API 시험 당시 첫 페이지 성공과 전체 수집 성공은 다릅니다.
5. 전체 수동 수집을 확인한 후 Actions Variables의 `ENABLE_SCHEDULED_COLLECTION=true`로 세 수집 작업의 주간 자동 실행을 함께 제어합니다. 변수가 없거나 true가 아니면 예약 실행을 건너뛰며, 기본 브랜치의 수동 실행은 변수와 무관하게 허용합니다.
6. 사이트 공개 시 Settings → Pages → Source를 **GitHub Actions**로 선택하고, **Publish reviewed application**을 기본 브랜치에서 수동 실행합니다. 데이터 수집만으로 사이트가 배포되지는 않습니다. `github-pages` 환경의 승인자·허용 브랜치를 설정할 수 있습니다.

## 수집 결과 승인

1. `pending-review.json`은 전부 `pending`입니다. `rowRef`는 원문 행 참조이며 사업 ID가 아닙니다. 이름이 같아도 사업 범위·노선·공구가 확인되기 전에는 병합하지 않습니다.
2. 원문 행, 출처 데이터셋 날짜, 사업 범위, 기존 값, 제안 값, 단위·금액 종류, 기간의 정밀도를 대조합니다. 수집일을 자료 기준일이나 전체 검토일로 쓰지 않습니다.
3. 도급액(원) 원문 0은 `zero-meaning-unconfirmed`로 남깁니다. 빈값과 실제 0을 구분합니다. 공사비(백만원), 사업비(억원), 토공량(천㎥)을 혼동하지 않습니다. 날짜의 연·월 정보에 임의 일자를 붙이지 않습니다. 사업·노선 전체 수치를 개별 공구에 그대로 덮어쓰지 않습니다.
4. 본인 컴퓨터의 `관리자 실행.cmd`로 원문과 기존값을 대조하고 미리보기를 승인합니다. `data/approved-updates.json`에 경로·기존값·변경값을 명시하며 `data/data.json`·변경 이력·생성 화면을 함께 반영합니다. 기존 ID와 최초 업체 매핑은 유지합니다. [관리자 운영 안내](admin-review.md)를 참고하세요.
5. 신규 사업·노선·업체·발주계획은 개별 승인·중복 검증을 통과한 경우에만 고유 ID와 함께 추가합니다. 수집기가 자동 등록하지 않습니다. 되돌린 신규 ID도 재사용하지 않습니다. 관리자 도구는 자동 push·merge하지 않으며, 빌드·보존 검증을 통과한 변경을 별도 코드 검토 후 게시합니다.
6. 승인 후 웹 공개는 별도의 수동 배포 작업으로 진행합니다. artifact의 승인 상태를 바꾸는 것만으로 배포되지 않습니다.

## 일정과 범위

세 워크플로는 IANA 시간대 `timezone: Asia/Seoul`을 명시합니다. cron의 요일 1은 한국 월요일이며, UTC 요일로 다시 변환한 값을 cron에 중복 적용하지 않습니다.

| 워크플로 | 매주 한국시간 | cron (Asia/Seoul) | 같은 시각의 UTC |
|---|---|---|---|
| collect.yml | 월요일 06:10 | `10 6 * * 1` | 일요일 21:10 |
| collect-nara.yml | 월요일 06:40 | `40 6 * * 1` | 일요일 21:40 |
| collect-cals.yml | 월요일 07:10 | `10 7 * * 1` | 일요일 22:10 |

나라장터는 종료일 입력이 없으면 한국시간 어제를 기준으로 최근 7일을 조회합니다. CALS는 예약 실행의 빈 입력을 full로 처리하고 OSM 캐시 복구도 전체 수집 모드로 실행합니다. 세 작업의 `concurrency.group`은 roadinsight-public-osm으로 같고, `cancel-in-progress: false`와 `queue: max`로 지연·수동 실행이 겹쳐도 직렬로 대기합니다. 작업 시간차는 30분이며 실제 시작은 GitHub 예약·실행 대기 상황에 따라 늦어질 수 있습니다. 월초 별도 수집은 등록하지 않았습니다.

예약·수동 수집 모두 검토 대기 Artifact와 위치 캐시 복구 자료만 저장합니다. main 자동 커밋, 자동 승인, 공개 사이트 자동 배포를 실행하지 않습니다. [GitHub 시간대 문법](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#onschedule)과 [공유 대기열 문법](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)을 따릅니다.

현재 수집 대상은 2026-11-30 시험한 ODCloud 4종과 한국도로공사 직접 API 1종입니다. GitHub Actions에서 전체 수집한 888행(107·11·150·13·607)을 검토 대기 자료로 저장하고, 파일 해시와 기존 데이터 불변을 확인했습니다. EX API는 61페이지 수집을 확인했습니다. 이 건수는 사업 고유 건수가 아닌 원문 행 수입니다. ODCloud는 2026년 7~8월 자료를 제공하는 API이며 실시간 사업 상태를 보장하지 않습니다. 공급자가 새 데이터셋을 발행하면 주소와 필드를 다시 검증해야 합니다. 페이지 번호 무시·총건수 변경·인증 실패·필드 변경 시 실패 처리하고 부분 자료를 게시하지 않습니다.

GitHub 예약 작업은 지연될 수 있으며 공개 저장소는 장기간 활동이 없으면 예약 작업이 비활성화될 수 있습니다. 수집 시각은 실행 예정 시각입니다.

## 보안과 복구

- 키는 수집 단계의 환경변수로만 전달합니다. PR 검증과 Pages 배포에는 키를 주지 않습니다. 외부 포크 코드나 `pull_request_target`에서 Secrets를 사용하지 않습니다.
- 수집 작업 권한은 `contents: read`입니다. 자동 커밋이나 원본 변경은 하지 않습니다. 외부 Action은 확인한 전체 커밋 SHA로 고정했습니다.
- HTTPS 고정 주소만 호출하고 리다이렉트를 거부합니다. 응답 크기·시간·페이지 한도를 적용합니다. 키가 응답에 포함되면 결과 저장을 중단합니다. API 오류 본문과 요청 URL은 출력하지 않습니다.
- 사용자 화면에는 API 운영 안내·인증키 입력·JSON 백업 카드가 없습니다. API 키는 GitHub Secrets에서 관리합니다. 예전 버전에서 브라우저에 키를 저장했다면 해당 브라우저의 사이트 저장정보 관리에서 삭제합니다.
- 공개 사이트에는 허용 목록의 웹 파일만 업로드합니다. 소스 기준본, 테스트, 스냅샷, 대기 목록은 Pages에 포함되지 않습니다. 공개 Git 저장소 자체의 소스는 누구나 볼 수 있습니다.
- 키 노출 시 원래 제공기관에서 폐기·재발급하고 Secrets를 갱신합니다. 로그 마스킹만으로 이미 노출된 키가 안전해지는 것은 아닙니다.
- 잘못된 반영은 승인 변경 커밋을 되돌리고 다시 검증·배포합니다. 원본 기준본과 고유 ID를 임의로 수정하지 않습니다.

공식 문서: [Secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets), [예약 실행](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), [Pages 사용자 정의 작업](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
