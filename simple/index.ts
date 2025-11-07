interface Seat {
  id: string;
  grade: string;
  row: number;
  seatNumber: number;
  x: number;  // 좌석 x 좌표
  y: number;  // 좌석 y 좌표
  isAvailable: boolean;
}

interface SeatScore extends Seat {
  score: number;
  details: {
    centerScore: number;
    rowScore: number;
    distanceScore: number;
  };
}

interface AllocationConfig {
  weights: {
    center: number;      // 중앙 배치 가중치 (0-1)
    frontRow: number;    // 앞열 선호 가중치 (0-1)
    distance: number;    // 무대 거리 가중치 (0-1)
  };
  stagePosition: { x: number; y: number };
}

type SeatGrade = 'VIP' | 'R석' | 'S석' | 'A석';

class SeatAllocationEngine {
  private config: AllocationConfig;

  constructor(config: AllocationConfig) {
    this.config = config;
  }

  /**
   * 메인 할당 함수 - 연속 좌석만 반환
   */
  allocateSeats(
    availableSeats: Seat[],
    gradePreference: SeatGrade[],
    quantity: number
  ): SeatScore[] | null {
    // 1. 등급별로 필터링
    for (const grade of gradePreference) {
      const gradeSeats = availableSeats.filter(
        seat => seat.grade === grade && seat.isAvailable
      );

      if (gradeSeats.length < quantity) {
        continue; // 이 등급은 인원수가 부족하므로 다음 등급 시도
      }

      // 2. 모든 좌석에 점수 부여
      const scoredSeats = gradeSeats.map(seat =>
        this.calculateSeatScore(seat, availableSeats)
      );

      // 3. 연속된 좌석 그룹 찾기
      const consecutiveGroups = this.findConsecutiveSeats(scoredSeats, quantity);

      if (consecutiveGroups.length > 0) {
        // 4. 최적 그룹 선택
        const bestGroup = this.selectBestGroup(consecutiveGroups);
        return bestGroup;
      }
    }

    // 모든 등급에서 연속 좌석을 찾지 못함
    return null;
  }

  /**
   * 연속된 좌석 그룹 찾기 (엄격한 연속성 보장)
   */
  private findConsecutiveSeats(
    seats: SeatScore[],
    quantity: number
  ): SeatScore[][] {
    const groups: SeatScore[][] = [];

    // 행별로 그룹화
    const seatsByRow = this.groupSeatsByRow(seats);

    // 각 행에서 연속된 좌석 찾기
    for (const [row, rowSeats] of Object.entries(seatsByRow)) {
      // 사용 가능한 좌석만 필터링하고 좌석 번호로 정렬
      const availableSeats = rowSeats
        .filter(s => s.isAvailable)
        .sort((a, b) => a.seatNumber - b.seatNumber);

      // 슬라이딩 윈도우로 연속된 그룹 찾기
      for (let i = 0; i <= availableSeats.length - quantity; i++) {
        const potentialGroup = availableSeats.slice(i, i + quantity);
        
        // 엄격한 연속성 검증
        if (this.isStrictlyConsecutive(potentialGroup)) {
          groups.push(potentialGroup);
        }
      }
    }

    return groups;
  }

  /**
   * 엄격한 연속성 검증
   * - 모든 좌석이 같은 행에 있어야 함
   * - 좌석 번호가 1씩 증가해야 함
   */
  private isStrictlyConsecutive(seats: SeatScore[]): boolean {
    if (seats.length === 0) return false;
    if (seats.length === 1) return true;

    const firstRow = seats[0].row;

    for (let i = 1; i < seats.length; i++) {
      // 같은 행이 아니면 연속 아님
      if (seats[i].row !== firstRow) {
        return false;
      }

      // 좌석 번호가 정확히 1 차이나지 않으면 연속 아님
      if (seats[i].seatNumber !== seats[i - 1].seatNumber + 1) {
        return false;
      }
    }

    return true;
  }

  /**
   * 행별로 좌석 그룹화
   */
  private groupSeatsByRow(seats: SeatScore[]): Record<number, SeatScore[]> {
    return seats.reduce((acc, seat) => {
      if (!acc[seat.row]) {
        acc[seat.row] = [];
      }
      acc[seat.row].push(seat);
      return acc;
    }, {} as Record<number, SeatScore[]>);
  }

  /**
   * 최적의 좌석 그룹 선택
   */
  private selectBestGroup(groups: SeatScore[][]): SeatScore[] {
    if (groups.length === 0) {
      throw new Error('선택할 수 있는 그룹이 없습니다.');
    }

    // 각 그룹의 평균 점수와 최소 점수 계산
    const scoredGroups = groups.map(group => {
      const scores = group.map(s => s.score);
      const avgScore = scores.reduce((sum, s) => sum + s, 0) / scores.length;
      const minScore = Math.min(...scores); // 그룹 내 최악의 좌석 점수
      
      return {
        group,
        avgScore,
        minScore,
        // 평균 점수를 우선하되, 최소 점수도 고려 (80:20 비율)
        finalScore: avgScore * 0.8 + minScore * 0.2,
      };
    });

    // 최종 점수로 정렬
    scoredGroups.sort((a, b) => b.finalScore - a.finalScore);

    return scoredGroups[0].group;
  }

  /**
   * 좌석 선호도 점수 계산
   */
  calculateSeatScore(seat: Seat, allSeats: Seat[]): SeatScore {
    const { weights, stagePosition } = this.config;

    // 1. 중앙 배치 점수
    const rowSeats = allSeats.filter(s => s.row === seat.row);
    const centerScore = this.calculateCenterScore(seat, rowSeats);

    // 2. 열 점수
    const maxRow = Math.max(...allSeats.map(s => s.row));
    const rowScore = 1 - (seat.row - 1) / maxRow;

    // 3. 무대 거리 점수
    const distanceScore = this.calculateDistanceScore(seat, stagePosition);

    // 가중 평균 계산
    const totalWeight = weights.center + weights.frontRow + weights.distance;
    const finalScore = (
      centerScore * weights.center +
      rowScore * weights.frontRow +
      distanceScore * weights.distance
    ) / totalWeight;

    return {
      ...seat,
      score: finalScore,
      details: {
        centerScore,
        rowScore,
        distanceScore,
      },
    };
  }

  private calculateCenterScore(seat: Seat, rowSeats: Seat[]): number {
    if (rowSeats.length === 0) return 0;

    const seatNumbers = rowSeats.map(s => s.seatNumber).sort((a, b) => a - b);
    const minSeat = seatNumbers[0];
    const maxSeat = seatNumbers[seatNumbers.length - 1];
    const centerSeat = (minSeat + maxSeat) / 2;

    const distance = Math.abs(seat.seatNumber - centerSeat);
    const maxDistance = (maxSeat - minSeat) / 2;

    return maxDistance > 0 ? 1 - (distance / maxDistance) : 1;
  }

  private calculateDistanceScore(
    seat: Seat,
    stagePosition: { x: number; y: number }
  ): number {
    const distance = Math.sqrt(
      Math.pow(seat.x - stagePosition.x, 2) +
      Math.pow(seat.y - stagePosition.y, 2)
    );

    const maxDistance = 1000;
    return Math.max(0, 1 - distance / maxDistance);
  }
}
// 테스트 케이스
function testConsecutiveAllocation() {
  /*
    O O X O
    O O O O
    O X O O
     stage
  */
  const testSeats: Seat[] = [
    // 1열 - 띄엄띄엄 좌석 (연속 아님)
    { id: 's-1-1', grade: 'VIP', row: 1, seatNumber: 1, x: 100, y: 100, isAvailable: true },
    { id: 's-1-2', grade: 'VIP', row: 1, seatNumber: 2, x: 150, y: 100, isAvailable: false }, // reserved
    { id: 's-1-3', grade: 'VIP', row: 1, seatNumber: 3, x: 200, y: 100, isAvailable: true },
    { id: 's-1-4', grade: 'VIP', row: 1, seatNumber: 4, x: 250, y: 100, isAvailable: true },
    
    // 2열 - 완벽한 연속 좌석
    { id: 's-2-3', grade: 'VIP', row: 2, seatNumber: 3, x: 200, y: 200, isAvailable: true },
    { id: 's-2-4', grade: 'VIP', row: 2, seatNumber: 4, x: 250, y: 200, isAvailable: true },
    { id: 's-2-5', grade: 'VIP', row: 2, seatNumber: 5, x: 300, y: 200, isAvailable: true },
    { id: 's-2-6', grade: 'VIP', row: 2, seatNumber: 6, x: 350, y: 200, isAvailable: true },
    
    // 3열 - 일부 연속
    { id: 's-3-1', grade: 'R석', row: 3, seatNumber: 1, x: 100, y: 300, isAvailable: true },
    { id: 's-3-2', grade: 'R석', row: 3, seatNumber: 2, x: 150, y: 300, isAvailable: true },
    { id: 's-3-3', grade: 'R석', row: 3, seatNumber: 3, x: 200, y: 300, isAvailable: false }, // reserved
    { id: 's-3-4', grade: 'R석', row: 3, seatNumber: 4, x: 250, y: 300, isAvailable: true },
  ];

  const engine = new SeatAllocationEngine({
    weights: { center: 0.4, frontRow: 0.4, distance: 0.2 },
    stagePosition: { x: 250, y: 0 },
  });

  console.log('=== 테스트 1: 2명 연속 좌석 (VIP) ===');
  const result1 = engine.allocateSeats(testSeats, ['VIP'], 2);
  if (result1) {
    console.log('✅ 할당 성공:', result1.map(s => `${s.row}열-${s.seatNumber}번`));
    console.log('연속성 검증:', isConsecutive(result1) ? '✅ 연속' : '❌ 비연속');
  } else {
    console.log('❌ 할당 실패: 연속 좌석 없음');
  }

  console.log('\n=== 테스트 2: 4명 연속 좌석 (VIP) ===');
  const result2 = engine.allocateSeats(testSeats, ['VIP'], 4);
  if (result2) {
    console.log('✅ 할당 성공:', result2.map(s => `${s.row}열-${s.seatNumber}번`));
    console.log('연속성 검증:', isConsecutive(result2) ? '✅ 연속' : '❌ 비연속');
  } else {
    console.log('❌ 할당 실패: 4명이 앉을 연속 좌석 없음');
  }

  console.log('\n=== 테스트 3: 3명 연속 좌석 (R, VIP석) ===');
  const result3 = engine.allocateSeats(testSeats, ['R석', 'VIP'], 3);
  if (result3) {
    console.log('✅ 할당 성공:', result3.map(s => `${s.row}열-${s.seatNumber}번`));
    console.log('연속성 검증:', isConsecutive(result3) ? '✅ 연속' : '❌ 비연속');
  } else {
    console.log('❌ 할당 실패: 3명이 앉을 연속 좌석 없음 (3번 좌석이 예약됨)');
  }

  console.log('\n=== 테스트 4: 3명 연속 좌석 (R) ===');
  const result4 = engine.allocateSeats(testSeats, ['R석'], 3);
  if (result4) {
    console.log('✅ 할당 성공:', result4.map(s => `${s.row}열-${s.seatNumber}번`));
    console.log('연속성 검증:', isConsecutive(result4) ? '✅ 연속' : '❌ 비연속');
  } else {
    console.log('❌ 할당 실패: 3명이 앉을 연속 좌석 없음 (3번 좌석이 예약됨)');
  }
}

// 연속성 검증 헬퍼 함수
function isConsecutive(seats: SeatScore[]): boolean {
  if (seats.length <= 1) return true;
  
  const sorted = [...seats].sort((a, b) => a.seatNumber - b.seatNumber);
  const firstRow = sorted[0].row;
  
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].row !== firstRow) return false;
    if (sorted[i].seatNumber !== sorted[i - 1].seatNumber + 1) return false;
  }
  
  return true;
}

// 테스트 실행
testConsecutiveAllocation();