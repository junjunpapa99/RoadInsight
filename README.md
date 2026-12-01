# RoadInsight

도로사업 이력·발주계획·업체 실적을 조회하는 정적 웹 애플리케이션입니다. PC와 모바일 화면을 지원합니다.

**[RoadInsight 웹사이트 열기](https://junjunpapa99.github.io/RoadInsight/)** · [공개 배포 확인·운영 방법](docs/deployment.md)

## 실행과 검증

Node.js 22 이상이 필요합니다. 별도 패키지 설치는 필요하지 않습니다.

`npm`이 없는 환경에서는 `node scripts/check.cjs`로 빌드와 전체 검증을 실행하고 `node scripts/package-pages.cjs`로 배포 파일을 준비할 수 있습니다.

```sh
npm run build
npm test
npm run pages
```

로컬에서는 `index.html`을 열 수 있습니다. `_site`는 배포할 파일만 모은 결과물입니다. 다시 생성하려면 이전 `_site`를 직접 삭제합니다.

## 데이터와 인증키

- 승인된 원본은 `data/data.json`입니다. 빌드는 원본 기준본과 `data/approved-updates.json`의 승인된 변경만 허용합니다.
- 현재 수록: 구간 874건, 노선 131개, 업체 357곳, 업체 식별값 375개, 발주계획·공고 14건. [기존 검토 대기 처리](docs/bulk-review-20261130.md) · [CALS 연결·신규 사업 반영](docs/cals-api.md) · [CALS 검토 대기 845행 처리](docs/cals-pending-review-20261130.md)
- 인증키는 GitHub **Settings → Secrets and variables → Actions → Secrets**에만 등록합니다.
- `DATA_GO_KR_API_KEY`: 공공데이터포털 ODCloud 4개 데이터셋.
- `EX_API_KEY`: 한국도로공사 공사현황 API.
- `CALS_API_KEY`: 건설CALS 도로 공사정보. [수동 연결 시험·전체 수집과 검토 절차](docs/cals-api.md)
- 웹 화면, 저장소 파일, `.env`, URL 예시, 로그에 실제 키를 입력하지 않습니다.

수집은 **Secrets → Actions → 검토 대기 → 본인 컴퓨터의 관리자 검토·승인 → 게시 검증** 순서입니다. 수집기는 원본을 바꾸지 않습니다. `관리자 실행.cmd`로 자료 승인·환경설정·데이터 품질관리를 엽니다. 공개 조회 화면에서는 관리자 기능을 제공하지 않습니다. [관리자 운영 안내](docs/admin-review.md)와 [GitHub 운영 안내](docs/github-setup.md)를 참고하세요.

세 수집 작업은 저장소 변수 `ENABLE_SCHEDULED_COLLECTION=true`일 때 매주 월요일 한국시간 06:10(공공데이터·도로공사), 06:40(나라장터 최근 7일), 07:10(CALS full)에 예약 실행합니다. 변수와 무관한 수동 실행도 제공하며, 공유 OSM 대기열에서 직렬로 실행합니다. [시간대·실행 제어](docs/github-setup.md#일정과-범위)를 참고하세요.

조달청 자료는 **Collect Nara road queries for review**에서 최근 완료된 한국 날짜 7일·‘도로’ 검색 조건의 전체 페이지를 수집합니다. 발주계획은 조회 종료일의 발주년월 조건도 적용합니다. 기존 **Check Nara procurement APIs**는 첫 5행 표본 시험으로 남겨 구분합니다. 같은 `DATA_GO_KR_API_KEY`를 사용하며 자동 데이터 반영은 하지 않습니다. [조달청 전체 페이지 수집](docs/nara-full-collection.md)과 [표본 시험](docs/nara-api-check.md)을 참고하세요.

새 출처 행 후보의 위치는 별도 지도 키 없이 Nominatim·OSRM으로 보완해 검토 대기에 저장합니다. 원문 시·종점, 불명확 지명, 공구 범위, 공개 서버 한도와 캐시 복구 규칙은 [좌표·경로 자동 검토 안내](docs/automatic-geo-review.md)를 참고하세요.

## 파일 구성

| 경로 | 역할 |
|---|---|
| `src/`, `css/`, `assets/` | 화면 소스와 로고·지도 라이브러리 |
| `admin/`, `scripts/review/` | 로컬 관리자 화면·인증·원문 가져오기·승인·복구; Pages 제외 |
| `data/` | 승인된 데이터와 정확한 변경 기록 |
| `baseline/` | 보존 검증용 이전 기준본 |
| `scripts/` | 빌드·보존 검증·수집·배포 파일 준비 |
| `config/api-sources.json` | 시험한 공개 API 주소와 필드 정의 |
| `tests/` | 데이터 보존·화면 코드·수집 안전성 검증 |
| `.github/workflows/` | 검증, 수집, 수동 배포 작업 |
| `collection-output/` | 수집 스냅샷과 검토 대기 자료; Git 제외 |
| `.review-state/` | 본인용 임시 접속 정보·검토 기록·반영 전 백업; Git·Pages 제외 |
| `_site/` | 승인된 웹 파일만 포함하는 배포 결과; Git 제외 |

공개 저장소에서는 소스 코드와 승인된 내장 데이터가 공개됩니다. 검토 대기 artifact도 비밀 저장소로 취급하지 않습니다. 수집 자료의 출처별 이용조건을 확인한 뒤 공개 반영합니다.
