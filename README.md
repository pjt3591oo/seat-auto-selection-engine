# 좌석 자동선택 알고리즘

등급 기반 좌석 자동선택 알고리즘 with 외톨이 좌석 방지 (Orphan Seat Prevention)

## 🎯 주요 기능

### 1. 등급 기반 우선순위
- VIP > R > S > A > B 순서로 우선 탐색
- 사용자 정의 선호 등급 지정 가능

### 2. 외톨이 좌석 방지 (핵심 기능!)
외톨이 좌석(Orphan Seat)이란?
```
예시: 7개 연속 좌석에서 가운데 3개를 선택하면
[O][O][●][●][●][O][O]  → 양쪽에 2개씩 외톨이 발생 (❌ 나쁨)

대신 이렇게 선택:
[●][●][●][O][O][O][O]  → 외톨이 0개 (✅ 좋음)
```

**외톨이가 발생하는 경우:**
- 선택한 좌석 양쪽에 1개씩 남아서 판매하기 어려운 경우
- 남은 좌석이 통로, 예약석, 또는 행 끝으로 막혀있는 경우

### 3. 다양한 탐색 전략
- `center`: 중앙 좌석 선호 (기본값)
- `front`: 앞쪽 좌석 선호
- `back`: 뒤쪽 좌석 선호
- `balanced`: 위치 무관, 순수 점수 기반

### 4. 좌석 분할 지원
- 단일 행에서 연속 좌석을 찾을 수 없을 때
- 여러 행에 걸쳐 좌석 조합 가능

## 📊 점수 계산 시스템

```typescript
총 점수 = 등급점수 + 위치점수 + 중앙정렬점수 - 외톨이페널티 - 통로페널티

- 등급 점수: VIP(1000) > R(800) > S(600) > A(400) > B(200)
- 위치 점수: 전략에 따라 0~500점
- 중앙 정렬: 행의 중앙에 가까울수록 최대 300점
- 외톨이 페널티: 외톨이 1개당 -1000점 (중요!)
- 통로 페널티: 통로 좌석 1개당 -50점
```

## 🚀 사용 방법

### 기본 사용

```typescript
import { SeatAutoSelector } from './seat-auto-selection';

// 1. 좌석 데이터 준비
const seats: Seat[] = [
  {
    id: 'A1-1',
    row: 'A1',
    number: 1,
    grade: 'A',
    x: 0,
    y: 0,
    isAvailable: true,
    isAisle: false
  },
  // ... 더 많은 좌석
];

// 2. 선택기 생성
const selector = new SeatAutoSelector(seats);

// 3. 좌석 선택
const selectedSeats = selector.selectSeats({
  requestCount: 4,              // 4석 선택
  preferredGrades: ['VIP', 'R'], // VIP 우선, 없으면 R
  strategy: 'center',            // 중앙 선호
  maxOrphanCount: 0,             // 외톨이 불허
});

if (selectedSeats) {
  console.log('선택됨:', selectedSeats.map(s => s.id));
} else {
  console.log('조건에 맞는 좌석을 찾을 수 없습니다.');
}
```

### 고급 옵션

```typescript
// 외톨이 1개까지 허용
const result1 = selector.selectSeats({
  requestCount: 6,
  maxOrphanCount: 1,  // 불가피한 경우 1개까지 허용
});

// 좌석 분할 허용 (여러 행)
const result2 = selector.selectSeats({
  requestCount: 10,
  allowSplit: true,   // 한 행에 없으면 여러 행에서 조합
  maxOrphanCount: 1,
});

// 앞쪽 좌석 선호
const result3 = selector.selectSeats({
  requestCount: 2,
  strategy: 'front',  // 무대에 가까운 좌석 우선
  preferredGrades: ['VIP'],
});
```

## 🧮 알고리즘 흐름

```
1. 등급 필터링
   └─> 선호 등급 순서대로 탐색

2. 행별 그룹화
   └─> 각 행의 좌석을 번호 순으로 정렬

3. 연속 좌석 그룹 탐색
   └─> 요청한 수만큼 연속된 가능 좌석 찾기

4. 외톨이 평가
   ├─> 선택 시 양쪽에 외톨이가 생기는지 확인
   ├─> 좌측: (선택-1)번 좌석의 좌측이 막혀있는가?
   └─> 우측: (선택+1)번 좌석의 우측이 막혀있는가?

5. 점수 계산
   ├─> 등급, 위치, 중앙정렬 점수 합산
   └─> 외톨이 수에 따라 큰 페널티 부여

6. 최적 선택
   └─> 외톨이 수가 허용 범위 내에서 최고 점수
```

## 🎨 외톨이 판단 로직

### 케이스 1: 정상 선택 (외톨이 0개)
```
[X][O][O][O][O][O][O][O][X]
         ↓ 3석 선택
[X][O][●][●][●][O][O][O][X]

왼쪽: [O][O] 2석 남음 → OK
오른쪽: [O][O][O] 3석 남음 → OK
외톨이: 0개 ✅
```

### 케이스 2: 외톨이 발생 (1개)
```
[X][O][O][O][O][O][O][X]
         ↓ 5석 선택
[X][O][●][●][●][●][●][X]

왼쪽: [O] 1석만 남음 (오른쪽이 선택됨) → 외톨이!
오른쪽: 없음 (행 끝)
외톨이: 1개 ⚠️
```

### 케이스 3: 외톨이 방지 (양쪽 고려)
```
[O][O][O][X][O][O][O][O][O]
         ↓ 3석 선택 시
         
옵션 A: [●][●][●][X][O][O][O][O][O]
  → 외톨이: 0개 ✅

옵션 B: [O][●][●][●][X][O][O][O][O]
  → 왼쪽 1개 외톨이 ⚠️

옵션 C: [O][O][O][X][●][●][●][O][O]
  → 외톨이: 0개 ✅

알고리즘은 A 또는 C를 선택 (점수 기반)
```

## 🧪 테스트 실행

```bash
# TypeScript 컴파일 및 실행
npx ts-node seat-auto-selection.test.ts

# 또는 Bun 사용
bun run seat-auto-selection.test.ts
```

## 📈 성능 특성

- **시간 복잡도**: O(n × m × k)
  - n: 전체 좌석 수
  - m: 평균 행당 좌석 수
  - k: 요청 좌석 수

- **공간 복잡도**: O(n)

- **최적화 포인트**:
  - 등급별 조기 종료 (좋은 등급에서 찾으면 하위 등급 탐색 안 함)
  - 행별 인덱싱으로 탐색 범위 축소
  - 외톨이 평가 시 인접 좌석만 확인

## 💡 실전 팁

### 1. 외톨이 허용 수 설정
```typescript
// 성수기 (좌석 부족): 외톨이 1-2개 허용
maxOrphanCount: 1  

// 비수기 (좌석 여유): 외톨이 불허
maxOrphanCount: 0
```

### 2. 등급 전략
```typescript
// 최고 등급만 검색
preferredGrades: ['VIP']

// 폴백 전략: VIP → R → S 순서
preferredGrades: ['VIP', 'R', 'S']

// 전체 등급 (자동 우선순위)
preferredGrades: undefined
```

### 3. 대량 예약 처리
```typescript
// 10석 이상은 분할 허용 권장
const result = selector.selectSeats({
  requestCount: 15,
  allowSplit: true,
  maxOrphanCount: 2,  // 분할 시 외톨이 증가 가능
});
```

## 🔧 커스터마이징

### 등급 우선순위 변경
```typescript
const GRADE_PRIORITY = {
  'VVIP': 120,  // 새로운 최고 등급
  'VIP': 100,
  'R': 80,
  // ...
};
```

### 점수 가중치 조정
```typescript
// 외톨이를 더 강하게 패널티
const orphanPenalty = orphanInfo.count * 2000; // 기본값: 1000

// 중앙 정렬을 더 중요하게
const centerBonus = this.calculateCenterBonus(group) * 2; // 기본값: 1배
```

### 통로 좌석 처리
```typescript
// 통로 좌석을 선호하는 경우
score += aisleCount * 100;  // 보너스로 변경

// 통로 좌석 무시
const aisleCount = 0;  // 페널티 제거
```

## 🐛 주의사항

1. **좌표 시스템**: x, y 좌표가 정확해야 위치 점수 계산이 올바릅니다.
2. **연속성**: `number` 필드가 실제 좌석 번호를 정확히 반영해야 합니다.
3. **통로 표시**: `isAisle` 플래그를 정확히 설정해야 외톨이 판단이 정확합니다.
4. **성능**: 좌석 수가 10,000개를 넘어가면 인덱싱 최적화를 고려하세요.

## 📦 의존성

- TypeScript 4.5+
- 외부 라이브러리 없음 (Vanilla TS)

## 🔗 통합 예제 (Seats.io)

```typescript
// Seats.io 데이터를 변환
import { SeatsioClient } from 'seatsio';

async function convertSeatsioToSelector(eventKey: string) {
  const client = new SeatsioClient(process.env.SEATSIO_SECRET_KEY);
  const chart = await client.events.retrieve(eventKey);
  
  const seats: Seat[] = [];
  
  for (const category of chart.categories) {
    for (const seat of category.seats) {
      seats.push({
        id: seat.label,
        row: seat.row,
        number: parseInt(seat.number),
        grade: category.label,
        x: seat.x,
        y: seat.y,
        isAvailable: seat.status === 'free',
        isAisle: seat.isAisle || false,
      });
    }
  }
  
  return new SeatAutoSelector(seats);
}
```