/**
 * 좌석 자동선택 - 빠른 시작 예제
 */

import { SeatAutoSelector, Seat } from './seat-auto-selection';

// ========== 실전 예제 ==========

function quickStart() {
  console.log('🎫 좌석 자동선택 알고리즘 - 빠른 시작\n');

  // 1️⃣ 실제 공연장 좌석 데이터 (예: 소극장)
  const theaterSeats: Seat[] = [
    // VIP석 - 1행 (10석)
    ...Array.from({ length: 10 }, (_, i) => ({
      id: `VIP1-${i + 1}`,
      row: 'VIP1',
      number: i + 1,
      grade: 'VIP',
      x: i,
      y: 0,
      isAvailable: ![3, 4, 5].includes(i + 1), // 3,4,5번은 예약됨
      isAisle: i === 0 || i === 9,
    })),
    
    // R석 - 2행 (12석)
    ...Array.from({ length: 12 }, (_, i) => ({
      id: `R1-${i + 1}`,
      row: 'R1',
      number: i + 1,
      grade: 'R',
      x: i,
      y: 1,
      isAvailable: ![1, 7, 8].includes(i + 1), // 1,7,8번 예약됨
      isAisle: i === 0 || i === 11,
    })),
    
    // S석 - 3행 (15석)
    ...Array.from({ length: 15 }, (_, i) => ({
      id: `S1-${i + 1}`,
      row: 'S1',
      number: i + 1,
      grade: 'S',
      x: i,
      y: 2,
      isAvailable: true, // 모두 가능
      isAisle: i === 0 || i === 7 || i === 14,
    })),
  ];

  const selector = new SeatAutoSelector(theaterSeats);

  // ========== 시나리오별 테스트 ==========

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('📋 현재 좌석 현황\n');
  printSeatMap(theaterSeats);

  // 시나리오 1: 커플 좌석 (2석)
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('💑 시나리오 1: 커플 좌석 (2석, VIP 선호)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  console.log('\n【선택 전 배치도】');
  const vipSeats = theaterSeats.filter(s => s.grade === 'VIP');
  printSeatMap(vipSeats);
  
  const couple = selector.selectSeats({
    requestCount: 2,
    preferredGrades: ['VIP', 'R'],
    strategy: 'center',
    maxOrphanCount: 0,
  });

  if (couple) {
    console.log('\n✅ 선택 성공!');
    printSelection(couple);
    
    console.log('\n【선택 후 배치도】');
    printSeatMap(vipSeats, couple);
    
    analyzeSelection(couple, theaterSeats);
  }

  // 시나리오 2: 가족 좌석 (4석)
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('👨‍👩‍👧‍👦 시나리오 2: 가족 좌석 (4석, R등급)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  console.log('\n【선택 전 배치도】');
  const rSeats = theaterSeats.filter(s => s.grade === 'R');
  printSeatMap(rSeats);
  
  const family = selector.selectSeats({
    requestCount: 4,
    preferredGrades: ['R'],
    strategy: 'center',
    maxOrphanCount: 1, // 필요시 1개까지 허용
  });

  if (family) {
    console.log('\n✅ 선택 성공!');
    printSelection(family);
    
    console.log('\n【선택 후 배치도】');
    printSeatMap(rSeats, family);
    
    analyzeSelection(family, theaterSeats);
  }

  // 시나리오 3: 단체 좌석 (6석)
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('👥 시나리오 3: 단체 좌석 (6석, S등급)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  console.log('\n【선택 전 배치도】');
  const sSeats = theaterSeats.filter(s => s.grade === 'S');
  printSeatMap(sSeats);
  
  const group = selector.selectSeats({
    requestCount: 6,
    preferredGrades: ['S'],
    strategy: 'center',
    maxOrphanCount: 0,
  });

  if (group) {
    console.log('\n✅ 선택 성공!');
    printSelection(group);
    
    console.log('\n【선택 후 배치도】');
    printSeatMap(sSeats, group);
    
    analyzeSelection(group, theaterSeats);
  }

  // 시나리오 4: 외톨이 해소 전략
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🎯 시나리오 4: 외톨이 최소화 (3석, VIP)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  console.log('\n【선택 전 배치도】');
  printSeatMap(vipSeats);
  
  const strategic = selector.selectSeats({
    requestCount: 3,
    preferredGrades: ['VIP'],
    strategy: 'center',
    maxOrphanCount: 0, // 외톨이 절대 불허
  });

  if (strategic) {
    console.log('\n✅ 선택 성공!');
    printSelection(strategic);
    
    console.log('\n【선택 후 배치도】');
    printSeatMap(vipSeats, strategic);
    
    analyzeSelection(strategic, theaterSeats);
  }
}

// ========== 유틸리티 함수 ==========

function printSeatMap(seats: Seat[], selectedSeats: Seat[] = []): void {
  const byRow = new Map<string, Seat[]>();
  const selectedIds = new Set(selectedSeats.map(s => s.id));
  
  for (const seat of seats) {
    const existing = byRow.get(seat.row) || [];
    existing.push(seat);
    byRow.set(seat.row, existing);
  }

  // 행을 Y 좌표 순서로 정렬
  const sortedRows = Array.from(byRow.entries()).sort((a, b) => {
    return a[1][0].y - b[1][0].y;
  });

  for (const [row, rowSeats] of sortedRows) {
    const sorted = [...rowSeats].sort((a, b) => a.number - b.number);
    const display = sorted.map(s => {
      if (selectedIds.has(s.id)) return '●';
      return s.isAvailable ? '○' : '✕';
    }).join(' ');
    const grade = sorted[0].grade;
    
    console.log(`${row.padEnd(6)} [${grade}]: ${display}`);
  }
  
  if (selectedSeats.length > 0) {
    console.log('\n● = 선택됨, ○ = 가능, ✕ = 예약됨');
  } else {
    console.log('\n○ = 가능, ✕ = 예약됨');
  }
}

function printSelection(seats: Seat[]): void {
  const byRow = new Map<string, Seat[]>();
  
  for (const seat of seats) {
    const existing = byRow.get(seat.row) || [];
    existing.push(seat);
    byRow.set(seat.row, existing);
  }

  console.log('\n📍 선택된 좌석:');
  for (const [row, rowSeats] of byRow) {
    const sorted = [...rowSeats].sort((a, b) => a.number - b.number);
    const numbers = sorted.map(s => `${s.number}번`).join(', ');
    const grade = sorted[0].grade;
    console.log(`   ${row} [${grade}등급]: ${numbers}`);
  }
}

function analyzeSelection(selected: Seat[], allSeats: Seat[]): void {
  console.log('\n🔍 선택 분석:');
  
  // 1. 연속성 확인
  const isContinuous = checkContinuity(selected);
  console.log(`   연속 좌석: ${isContinuous ? '✅ 예' : '❌ 아니오 (분할됨)'}`);
  
  // 2. 등급 통일성
  const grades = new Set(selected.map(s => s.grade));
  console.log(`   등급: ${grades.size === 1 ? '✅ 통일' : '⚠️  혼합'} (${Array.from(grades).join(', ')})`);
  
  // 3. 외톨이 발생 여부
  const orphanInfo = analyzeOrphans(selected, allSeats);
  if (orphanInfo.count === 0) {
    console.log(`   외톨이: ✅ 없음 (완벽!)`);
  } else {
    console.log(`   외톨이: ⚠️  ${orphanInfo.count}개 발생`);
    console.log(`   위치: ${orphanInfo.positions.join(', ')}`);
  }
  
  // 4. 중앙도
  const centerScore = calculateCentrality(selected);
  console.log(`   중앙도: ${centerScore > 0.7 ? '✅' : centerScore > 0.4 ? '○' : '△'} ${(centerScore * 100).toFixed(0)}%`);
}

function checkContinuity(seats: Seat[]): boolean {
  if (seats.length <= 1) return true;
  
  const byRow = new Map<string, Seat[]>();
  for (const seat of seats) {
    const existing = byRow.get(seat.row) || [];
    existing.push(seat);
    byRow.set(seat.row, existing);
  }
  
  if (byRow.size > 1) return false; // 여러 행 = 비연속
  
  const sorted = [...seats].sort((a, b) => a.number - b.number);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].number !== sorted[i - 1].number + 1) {
      return false;
    }
  }
  
  return true;
}

function analyzeOrphans(selected: Seat[], allSeats: Seat[]): { count: number; positions: string[] } {
  const byRow = new Map<string, Seat[]>();
  for (const seat of allSeats) {
    const existing = byRow.get(seat.row) || [];
    existing.push(seat);
    byRow.set(seat.row, existing);
  }
  
  let totalOrphans = 0;
  const orphanPositions: string[] = [];
  
  const selectedByRow = new Map<string, Seat[]>();
  for (const seat of selected) {
    const existing = selectedByRow.get(seat.row) || [];
    existing.push(seat);
    selectedByRow.set(seat.row, existing);
  }
  
  for (const [row, selectedInRow] of selectedByRow) {
    const rowSeats = byRow.get(row)!.sort((a, b) => a.number - b.number);
    const selectedNumbers = new Set(selectedInRow.map(s => s.number));
    
    const minSelected = Math.min(...selectedInRow.map(s => s.number));
    const maxSelected = Math.max(...selectedInRow.map(s => s.number));
    
    // 왼쪽 외톨이
    const leftNeighbor = rowSeats.find(s => s.number === minSelected - 1);
    if (leftNeighbor?.isAvailable) {
      const leftLeft = rowSeats.find(s => s.number === minSelected - 2);
      if (!leftLeft || !leftLeft.isAvailable) {
        totalOrphans++;
        orphanPositions.push(`${row}-${leftNeighbor.number}`);
      }
    }
    
    // 오른쪽 외톨이
    const rightNeighbor = rowSeats.find(s => s.number === maxSelected + 1);
    if (rightNeighbor?.isAvailable) {
      const rightRight = rowSeats.find(s => s.number === maxSelected + 2);
      if (!rightRight || !rightRight.isAvailable) {
        totalOrphans++;
        orphanPositions.push(`${row}-${rightNeighbor.number}`);
      }
    }
  }
  
  return { count: totalOrphans, positions: orphanPositions };
}

function calculateCentrality(seats: Seat[]): number {
  const avgX = seats.reduce((sum, s) => sum + s.x, 0) / seats.length;
  
  // 해당 행의 중앙 계산
  const row = seats[0].row;
  // 간단한 추정: 행의 중앙은 대략 x 좌표의 중간
  const rowCenter = 7; // 일반적인 극장의 중앙
  
  const distance = Math.abs(avgX - rowCenter);
  const maxDistance = rowCenter; // 양 끝까지의 최대 거리
  
  return 1 - (distance / maxDistance);
}

// ========== 실행 ==========

if (typeof performance === 'undefined') {
  (global as any).performance = { now: () => Date.now() };
}

quickStart();

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('✨ 알고리즘 핵심 특징:');
console.log('   1. 외톨이 좌석 최소화 (판매 효율 극대화)');
console.log('   2. 등급별 우선순위 탐색');
console.log('   3. 중앙 좌석 선호');
console.log('   4. 연속 좌석 보장');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');