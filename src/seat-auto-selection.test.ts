/**
 * 좌석 자동선택 알고리즘 테스트 및 시각화
 */

import { SeatAutoSelector, Seat, SelectionOptions } from './seat-auto-selection';

// ========== 테스트 데이터 생성 ==========

/**
 * 실제 공연장을 모방한 좌석 데이터 생성
 */
function generateTestSeats(): Seat[] {
  const seats: Seat[] = [];
  
  // VIP석: 3행 x 10석
  for (let row = 1; row <= 3; row++) {
    for (let num = 1; num <= 10; num++) {
      seats.push({
        id: `VIP${row}-${num}`,
        row: `VIP${row}`,
        number: num,
        grade: 'VIP',
        x: num - 1,
        y: row - 1,
        isAvailable: Math.random() > 0.2, // 80% 확률로 가능
        isAisle: num === 1 || num === 10,
      });
    }
  }
  
  // R석: 5행 x 15석
  for (let row = 1; row <= 5; row++) {
    for (let num = 1; num <= 15; num++) {
      seats.push({
        id: `R${row}-${num}`,
        row: `R${row}`,
        number: num,
        grade: 'R',
        x: num - 1,
        y: row + 3,
        isAvailable: Math.random() > 0.3, // 70% 확률로 가능
        isAisle: num === 1 || num === 15,
      });
    }
  }
  
  // S석: 7행 x 20석
  for (let row = 1; row <= 7; row++) {
    for (let num = 1; num <= 20; num++) {
      seats.push({
        id: `S${row}-${num}`,
        row: `S${row}`,
        number: num,
        grade: 'S',
        x: num - 1,
        y: row + 8,
        isAvailable: Math.random() > 0.4, // 60% 확률로 가능
        isAisle: num === 1 || num === 10 || num === 20,
      });
    }
  }
  
  // A석: 10행 x 25석
  for (let row = 1; row <= 10; row++) {
    for (let num = 1; num <= 25; num++) {
      seats.push({
        id: `A${row}-${num}`,
        row: `A${row}`,
        number: num,
        grade: 'A',
        x: num - 1,
        y: row + 15,
        isAvailable: Math.random() > 0.5, // 50% 확률로 가능
        isAisle: num === 1 || num === 13 || num === 25,
      });
    }
  }
  
  return seats;
}

// ========== 시각화 함수 ==========

/**
 * 좌석 배치를 콘솔에 시각화
 */
function visualizeSeats(seats: Seat[], selectedSeats: Seat[] = [], title: string = '좌석 배치도'): void {
  const selectedIds = new Set(selectedSeats.map(s => s.id));
  const seatsByRow = new Map<string, Seat[]>();
  
  // 행별 그룹화
  for (const seat of seats) {
    const existing = seatsByRow.get(seat.row) || [];
    existing.push(seat);
    seatsByRow.set(seat.row, existing);
  }
  
  // 행 순서대로 정렬
  const sortedRows = Array.from(seatsByRow.entries()).sort((a, b) => {
    const aFirstSeat = a[1][0];
    const bFirstSeat = b[1][0];
    return aFirstSeat.y - bFirstSeat.y;
  });
  
  console.log(`\n===== ${title} =====`);
  if (selectedSeats.length > 0) {
    console.log('●: 선택됨, O: 가능, X: 불가능\n');
  } else {
    console.log('O: 가능, X: 불가능\n');
  }
  
  for (const [row, rowSeats] of sortedRows) {
    const sorted = [...rowSeats].sort((a, b) => a.number - b.number);
    const rowDisplay = sorted.map(seat => {
      if (selectedIds.has(seat.id)) return '●';
      return seat.isAvailable ? 'O' : 'X';
    }).join(' ');
    
    console.log(`${row.padEnd(6)}: ${rowDisplay}`);
  }
  
  console.log('\n');
}

/**
 * 선택 결과 상세 출력
 */
function printSelectionResult(
  seats: Seat[] | null,
  options: SelectionOptions,
  executionTime: number
): void {
  console.log('===== 선택 결과 =====');
  console.log(`요청 좌석 수: ${options.requestCount}석`);
  console.log(`선호 등급: ${options.preferredGrades?.join(', ') || '전체'}`);
  console.log(`탐색 전략: ${options.strategy || 'balanced'}`);
  console.log(`외톨이 허용: 최대 ${options.maxOrphanCount || 1}개`);
  console.log(`실행 시간: ${executionTime.toFixed(2)}ms`);
  
  if (seats) {
    console.log(`\n✅ 성공: ${seats.length}석 선택됨`);
    console.log('선택된 좌석:');
    
    // 행별로 그룹화하여 표시
    const byRow = new Map<string, Seat[]>();
    for (const seat of seats) {
      const existing = byRow.get(seat.row) || [];
      existing.push(seat);
      byRow.set(seat.row, existing);
    }
    
    for (const [row, rowSeats] of byRow) {
      const sorted = [...rowSeats].sort((a, b) => a.number - b.number);
      const numbers = sorted.map(s => s.number).join(', ');
      const grade = sorted[0].grade;
      console.log(`  ${row} (${grade}등급): ${numbers}번`);
    }
  } else {
    console.log('\n❌ 실패: 조건을 만족하는 좌석을 찾을 수 없습니다.');
  }
  
  console.log('\n');
}

// ========== 테스트 시나리오 ==========

function runTests(): void {
  console.log('🎭 좌석 자동선택 알고리즘 테스트\n');
  
  const seats = generateTestSeats();
  const selector = new SeatAutoSelector(seats);
  
  // 테스트 1: 2석 선택 (외톨이 불허)
  console.log('【테스트 1】2석 선택, VIP 선호, 외톨이 불허');
  let startTime = performance.now();
  const result1 = selector.selectSeats({
    requestCount: 2,
    preferredGrades: ['VIP', 'R'],
    strategy: 'center',
    maxOrphanCount: 0,
  });
  let endTime = performance.now();
  printSelectionResult(result1, {
    requestCount: 2,
    preferredGrades: ['VIP', 'R'],
    strategy: 'center',
    maxOrphanCount: 0,
  }, endTime - startTime);
  
  if (result1) {
    const relevantSeats = seats.filter(s => s.grade === result1[0].grade && s.row === result1[0].row);
    visualizeSeats(relevantSeats, [], '선택 전');
    visualizeSeats(relevantSeats, result1, '선택 후');
  }
  
  // 테스트 2: 4석 선택 (외톨이 1개 허용)
  console.log('【테스트 2】4석 선택, R등급, 중앙 선호, 외톨이 1개 허용');
  startTime = performance.now();
  const result2 = selector.selectSeats({
    requestCount: 4,
    preferredGrades: ['R'],
    strategy: 'center',
    maxOrphanCount: 1,
  });
  endTime = performance.now();
  printSelectionResult(result2, {
    requestCount: 4,
    preferredGrades: ['R'],
    strategy: 'center',
    maxOrphanCount: 1,
  }, endTime - startTime);
  
  if (result2) {
    const relevantSeats = seats.filter(s => s.grade === result2[0].grade && s.row === result2[0].row);
    visualizeSeats(relevantSeats, [], '선택 전');
    visualizeSeats(relevantSeats, result2, '선택 후');
  }
  
  // 테스트 3: 6석 선택, 앞쪽 선호
  console.log('【테스트 3】6석 선택, S등급, 앞쪽 선호');
  startTime = performance.now();
  const result3 = selector.selectSeats({
    requestCount: 6,
    preferredGrades: ['S'],
    strategy: 'front',
    maxOrphanCount: 0,
  });
  endTime = performance.now();
  printSelectionResult(result3, {
    requestCount: 6,
    preferredGrades: ['S'],
    strategy: 'front',
    maxOrphanCount: 0,
  }, endTime - startTime);
  
  // 테스트 4: 분할 허용 테스트
  console.log('【테스트 4】10석 선택, A등급, 분할 허용');
  startTime = performance.now();
  const result4 = selector.selectSeats({
    requestCount: 10,
    preferredGrades: ['A'],
    strategy: 'center',
    allowSplit: true,
    maxOrphanCount: 1,
  });
  endTime = performance.now();
  printSelectionResult(result4, {
    requestCount: 10,
    preferredGrades: ['A'],
    strategy: 'center',
    allowSplit: true,
    maxOrphanCount: 1,
  }, endTime - startTime);
  
  // 테스트 5: 극한 케이스 - 많은 좌석
  console.log('【테스트 5】20석 선택 (분할 필수)');
  startTime = performance.now();
  const result5 = selector.selectSeats({
    requestCount: 20,
    strategy: 'balanced',
    allowSplit: true,
    maxOrphanCount: 2,
  });
  endTime = performance.now();
  printSelectionResult(result5, {
    requestCount: 20,
    strategy: 'balanced',
    allowSplit: true,
    maxOrphanCount: 2,
  }, endTime - startTime);
}

// ========== 외톨이 시나리오 테스트 ==========

function testOrphanPrevention(): void {
  console.log('\n🚫 외톨이 좌석 방지 시나리오 테스트\n');
  
  // 특정 시나리오: 7석 중 가운데 선택 시
  const scenario1: Seat[] = [
    { id: '1', row: 'A', number: 1, grade: 'A', x: 0, y: 0, isAvailable: true },
    { id: '2', row: 'A', number: 2, grade: 'A', x: 1, y: 0, isAvailable: true },
    { id: '3', row: 'A', number: 3, grade: 'A', x: 2, y: 0, isAvailable: true },
    { id: '4', row: 'A', number: 4, grade: 'A', x: 3, y: 0, isAvailable: true },
    { id: '5', row: 'A', number: 5, grade: 'A', x: 4, y: 0, isAvailable: true },
    { id: '6', row: 'A', number: 6, grade: 'A', x: 5, y: 0, isAvailable: true },
    { id: '7', row: 'A', number: 7, grade: 'A', x: 6, y: 0, isAvailable: true },
  ];
  
  console.log('시나리오 1: 7석 중 3석 선택 (외톨이 불허)');
  const selector1 = new SeatAutoSelector(scenario1);
  
  const result = selector1.selectSeats({
    requestCount: 3,
    strategy: 'center',
    maxOrphanCount: 0, // 외톨이 불허
  });
  
  console.log('원본 좌석: 1 2 3 4 5 6 7');
  console.log('상태:      ○ ○ ○ ○ ○ ○ ○ (7석 모두 가능)\n');
  
  if (result) {
    const selected = result.map(s => s.number).sort((a, b) => a - b);
    const display = scenario1.map(s => 
      selected.includes(s.number) ? '●' : '○'
    ).join(' ');
    console.log('【선택 후】');
    console.log(`상태:      ${display}`);
    console.log('좌석 번호: 1 2 3 4 5 6 7\n');
    console.log(`✅ 선택됨: ${selected.join(', ')}번`);
    console.log('💡 이유: 양쪽에 외톨이가 생기지 않는 위치 선택');
    console.log('   (양 끝에서 시작하면 한쪽에 여유 좌석 확보)\n');
  }
  
  console.log('\n시나리오 2: 7석 중 5석 선택 (외톨이 1개 허용)');
  const result2 = selector1.selectSeats({
    requestCount: 5,
    strategy: 'center',
    maxOrphanCount: 1,
  });
  
  console.log('상태:      ○ ○ ○ ○ ○ ○ ○ (7석 모두 가능)\n');
  
  if (result2) {
    const selected = result2.map(s => s.number).sort((a, b) => a - b);
    const display = scenario1.map(s => 
      selected.includes(s.number) ? '●' : '○'
    ).join(' ');
    console.log('【선택 후】');
    console.log(`상태:      ${display}`);
    console.log('좌석 번호: 1 2 3 4 5 6 7\n');
    console.log(`✅ 선택됨: ${selected.join(', ')}번`);
    console.log('💡 이유: 한쪽만 외톨이가 생기는 선택 (1개는 허용됨)\n');
  }
  
  // 시나리오 3: 이미 외톨이가 존재하는 경우
  console.log('\n시나리오 3: 외톨이 해소 (이미 예약된 좌석 주변)');
  const scenario3: Seat[] = [
    { id: '1', row: 'B', number: 1, grade: 'B', x: 0, y: 0, isAvailable: false },
    { id: '2', row: 'B', number: 2, grade: 'B', x: 1, y: 0, isAvailable: true }, // 외톨이!
    { id: '3', row: 'B', number: 3, grade: 'B', x: 2, y: 0, isAvailable: false },
    { id: '4', row: 'B', number: 4, grade: 'B', x: 3, y: 0, isAvailable: false },
    { id: '5', row: 'B', number: 5, grade: 'B', x: 4, y: 0, isAvailable: true },
    { id: '6', row: 'B', number: 6, grade: 'B', x: 5, y: 0, isAvailable: true },
    { id: '7', row: 'B', number: 7, grade: 'B', x: 6, y: 0, isAvailable: true },
    { id: '8', row: 'B', number: 8, grade: 'B', x: 7, y: 0, isAvailable: true },
  ];
  
  console.log('【선택 전】');
  console.log('상태:      ✕ ○ ✕ ✕ ○ ○ ○ ○');
  console.log('좌석 번호: 1 2 3 4 5 6 7 8');
  console.log('          (2번이 외톨이 상태!)\n');
  
  const selector3 = new SeatAutoSelector(scenario3);
  const result3 = selector3.selectSeats({
    requestCount: 2,
    strategy: 'center',
    maxOrphanCount: 0,
  });
  
  if (result3) {
    const selected = result3.map(s => s.number).sort((a, b) => a - b);
    const display = scenario3.map(s => {
      if (!s.isAvailable) return '✕';
      if (selected.includes(s.number)) return '●';
      return '○';
    }).join(' ');
    console.log('【선택 후】');
    console.log(`상태:      ${display}`);
    console.log('좌석 번호: 1 2 3 4 5 6 7 8\n');
    console.log(`✅ 선택 추천: ${selected.join(', ')}번`);
    console.log('💡 최적 전략: 5-6번을 선택하여 7-8번을 연속으로 남김');
    console.log('   또는 6-7번을 선택하여 5번과 8번을 독립적으로 남김\n');
  }
}

// ========== 성능 벤치마크 ==========

function benchmark(): void {
  console.log('\n⚡ 성능 벤치마크\n');
  
  const sizes = [100, 500, 1000, 2000];
  
  for (const size of sizes) {
    // 대량의 좌석 생성
    const seats: Seat[] = [];
    for (let i = 0; i < size; i++) {
      seats.push({
        id: `S-${i}`,
        row: `R${Math.floor(i / 20)}`,
        number: i % 20,
        grade: ['VIP', 'R', 'S', 'A'][Math.floor(Math.random() * 4)],
        x: i % 20,
        y: Math.floor(i / 20),
        isAvailable: Math.random() > 0.3,
      });
    }
    
    const selector = new SeatAutoSelector(seats);
    const iterations = 10;
    const times: number[] = [];
    
    for (let i = 0; i < iterations; i++) {
      const start = performance.now();
      selector.selectSeats({
        requestCount: 4,
        strategy: 'center',
        maxOrphanCount: 1,
      });
      const end = performance.now();
      times.push(end - start);
    }
    
    const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);
    
    console.log(`좌석 수: ${size}`);
    console.log(`  평균: ${avgTime.toFixed(2)}ms`);
    console.log(`  최소: ${minTime.toFixed(2)}ms`);
    console.log(`  최대: ${maxTime.toFixed(2)}ms\n`);
  }
}

// ========== 실행 ==========

if (typeof performance === 'undefined') {
  // Node.js 환경
  (global as any).performance = {
    now: () => Date.now()
  };
}

console.log('╔═══════════════════════════════════════╗');
console.log('║  좌석 자동선택 알고리즘 - 테스트     ║');
console.log('╚═══════════════════════════════════════╝\n');

runTests();
testOrphanPrevention();
benchmark();

console.log('\n✅ 모든 테스트 완료!');