/**
 * 좌석 자동선택 알고리즘
 * - 등급별 우선순위
 * - 외톨이 좌석 방지 (Orphan Seat Prevention)
 * - 다양한 탐색 전략
 */

// ========== 타입 정의 ==========

interface Seat {
  id: string;
  row: string;
  number: number;
  grade: string; // 'VIP', 'R', 'S', 'A' 등
  x: number; // 좌석 좌표
  y: number;
  isAvailable: boolean;
  isAisle?: boolean; // 통로 옆 좌석 여부
}

interface SeatGroup {
  seats: Seat[];
  score: number;
  hasOrphan: boolean;
  orphanCount: number;
}

interface SelectionOptions {
  requestCount: number; // 요청한 좌석 수
  preferredGrades?: string[]; // 선호 등급 (우선순위 순)
  strategy?: 'center' | 'front' | 'back' | 'balanced'; // 탐색 전략
  allowSplit?: boolean; // 좌석 분할 허용 여부
  maxOrphanCount?: number; // 허용 가능한 최대 외톨이 좌석 수
}

// ========== 등급 우선순위 설정 ==========

const GRADE_PRIORITY: Record<string, number> = {
  'VIP': 100,
  'R': 80,
  'S': 60,
  'A': 40,
  'B': 20,
};

// ========== 핵심 알고리즘 ==========

class SeatAutoSelector {
  private seats: Seat[];
  private seatMap: Map<string, Seat>; // 빠른 조회를 위한 맵

  constructor(seats: Seat[]) {
    this.seats = seats;
    this.seatMap = new Map(seats.map(s => [s.id, s]));
  }

  /**
   * 메인 선택 함수
   */
  selectSeats(options: SelectionOptions): Seat[] | null {
    const { requestCount, preferredGrades, strategy = 'center', allowSplit = false, maxOrphanCount = 1 } = options;

    // 1. 등급별로 사용 가능한 좌석 그룹화
    const seatsByGrade = this.groupSeatsByGrade(preferredGrades);

    // 2. 각 등급에서 최적의 좌석 조합 탐색
    for (const [grade, gradeSeats] of seatsByGrade) {
      const availableSeats = gradeSeats.filter(s => s.isAvailable);
      
      if (availableSeats.length < requestCount) continue;

      // 3. 행별로 그룹화
      const seatsByRow = this.groupSeatsByRow(availableSeats);

      // 4. 각 행에서 최적의 연속 좌석 찾기
      const candidates: SeatGroup[] = [];

      for (const [row, rowSeats] of seatsByRow) {
        const groups = this.findContinuousGroups(rowSeats, requestCount);
        
        for (const group of groups) {
          const orphanInfo = this.evaluateOrphanSeats(group, rowSeats);
          const score = this.calculateScore(group, strategy, orphanInfo);
          
          candidates.push({
            seats: group,
            score,
            hasOrphan: orphanInfo.count > 0,
            orphanCount: orphanInfo.count,
          });
        }
      }

      // 분할 허용 시, 여러 행에서 조합
      if (allowSplit && candidates.length === 0) {
        const splitGroups = this.findSplitGroups(availableSeats, requestCount, maxOrphanCount);
        candidates.push(...splitGroups);
      }

      // 5. 최적의 후보 선택
      const bestCandidate = this.selectBestCandidate(candidates, maxOrphanCount);
      
      if (bestCandidate) {
        return bestCandidate.seats;
      }
    }

    return null; // 적합한 좌석을 찾지 못함
  }

  /**
   * 등급별로 좌석 그룹화 (우선순위 순)
   */
  private groupSeatsByGrade(preferredGrades?: string[]): Map<string, Seat[]> {
    const grouped = new Map<string, Seat[]>();

    // 선호 등급이 지정된 경우
    if (preferredGrades && preferredGrades.length > 0) {
      for (const grade of preferredGrades) {
        const gradeSeats = this.seats.filter(s => s.grade === grade);
        if (gradeSeats.length > 0) {
          grouped.set(grade, gradeSeats);
        }
      }
      return grouped;
    }

    // 전체 등급을 우선순위 순으로 정렬
    const sortedGrades = Object.keys(GRADE_PRIORITY).sort(
      (a, b) => GRADE_PRIORITY[b] - GRADE_PRIORITY[a]
    );

    for (const grade of sortedGrades) {
      const gradeSeats = this.seats.filter(s => s.grade === grade);
      if (gradeSeats.length > 0) {
        grouped.set(grade, gradeSeats);
      }
    }

    return grouped;
  }

  /**
   * 행별로 좌석 그룹화
   */
  private groupSeatsByRow(seats: Seat[]): Map<string, Seat[]> {
    const grouped = new Map<string, Seat[]>();

    for (const seat of seats) {
      const existing = grouped.get(seat.row) || [];
      existing.push(seat);
      grouped.set(seat.row, existing);
    }

    // 각 행의 좌석을 번호순으로 정렬
    for (const [row, rowSeats] of grouped) {
      grouped.set(row, rowSeats.sort((a, b) => a.number - b.number));
    }

    return grouped;
  }

  /**
   * 연속된 좌석 그룹 찾기
   */
  private findContinuousGroups(rowSeats: Seat[], requestCount: number): Seat[][] {
    const groups: Seat[][] = [];
    const sortedSeats = [...rowSeats].sort((a, b) => a.number - b.number);

    for (let i = 0; i <= sortedSeats.length - requestCount; i++) {
      const group: Seat[] = [];
      let isContinuous = true;

      for (let j = 0; j < requestCount; j++) {
        const current = sortedSeats[i + j];
        
        // 연속성 확인
        if (j > 0) {
          const prev = sortedSeats[i + j - 1];
          if (current.number !== prev.number + 1) {
            isContinuous = false;
            break;
          }
        }

        if (!current.isAvailable) {
          isContinuous = false;
          break;
        }

        group.push(current);
      }

      if (isContinuous) {
        groups.push(group);
      }
    }

    return groups;
  }

  /**
   * 외톨이 좌석 평가
   */
  private evaluateOrphanSeats(selectedGroup: Seat[], allRowSeats: Seat[]): { count: number; positions: string[] } {
    const sortedRowSeats = [...allRowSeats].sort((a, b) => a.number - b.number);
    const selectedNumbers = new Set(selectedGroup.map(s => s.number));
    
    let orphanCount = 0;
    const orphanPositions: string[] = [];

    // 선택한 좌석 그룹의 양 끝 확인
    const minSelected = Math.min(...selectedGroup.map(s => s.number));
    const maxSelected = Math.max(...selectedGroup.map(s => s.number));

    // 왼쪽 외톨이 확인
    const leftNeighborIdx = sortedRowSeats.findIndex(s => s.number === minSelected - 1);
    if (leftNeighborIdx !== -1) {
      const leftNeighbor = sortedRowSeats[leftNeighborIdx];
      if (leftNeighbor.isAvailable) {
        // 왼쪽 이웃의 왼쪽이 없거나 예약됨 -> 외톨이
        const leftLeftIdx = sortedRowSeats.findIndex(s => s.number === minSelected - 2);
        if (leftLeftIdx === -1 || !sortedRowSeats[leftLeftIdx].isAvailable || sortedRowSeats[leftLeftIdx].isAisle) {
          orphanCount++;
          orphanPositions.push(`${leftNeighbor.row}-${leftNeighbor.number}`);
        }
      }
    }

    // 오른쪽 외톨이 확인
    const rightNeighborIdx = sortedRowSeats.findIndex(s => s.number === maxSelected + 1);
    if (rightNeighborIdx !== -1) {
      const rightNeighbor = sortedRowSeats[rightNeighborIdx];
      if (rightNeighbor.isAvailable) {
        // 오른쪽 이웃의 오른쪽이 없거나 예약됨 -> 외톨이
        const rightRightIdx = sortedRowSeats.findIndex(s => s.number === maxSelected + 2);
        if (rightRightIdx === -1 || !sortedRowSeats[rightRightIdx].isAvailable || sortedRowSeats[rightRightIdx].isAisle) {
          orphanCount++;
          orphanPositions.push(`${rightNeighbor.row}-${rightNeighbor.number}`);
        }
      }
    }

    return { count: orphanCount, positions: orphanPositions };
  }

  /**
   * 좌석 그룹 점수 계산
   */
  private calculateScore(
    group: Seat[],
    strategy: 'center' | 'front' | 'back' | 'balanced',
    orphanInfo: { count: number }
  ): number {
    let score = 0;

    // 1. 등급 점수
    const gradeScore = GRADE_PRIORITY[group[0].grade] || 0;
    score += gradeScore * 10;

    // 2. 위치 점수 (전략에 따라)
    const positionScore = this.calculatePositionScore(group, strategy);
    score += positionScore;

    // 3. 중앙 정렬 보너스 (행의 중앙에 가까울수록)
    const centerBonus = this.calculateCenterBonus(group);
    score += centerBonus;

    // 4. 외톨이 좌석 페널티 (매우 중요!)
    const orphanPenalty = orphanInfo.count * 1000; // 외톨이 1개당 -1000점
    score -= orphanPenalty;

    // 5. 통로 옆 좌석 페널티
    const aisleCount = group.filter(s => s.isAisle).length;
    score -= aisleCount * 50;

    return score;
  }

  /**
   * 위치 점수 계산 (전략별)
   */
  private calculatePositionScore(group: Seat[], strategy: string): number {
    const avgY = group.reduce((sum, s) => sum + s.y, 0) / group.length;
    
    // 전체 좌석의 Y 범위 구하기
    const allY = this.seats.map(s => s.y);
    const minY = Math.min(...allY);
    const maxY = Math.max(...allY);
    const range = maxY - minY;

    switch (strategy) {
      case 'front': // 앞쪽 선호
        return ((maxY - avgY) / range) * 500;
      
      case 'back': // 뒤쪽 선호
        return ((avgY - minY) / range) * 500;
      
      case 'center': // 중앙 선호
        const middle = (maxY + minY) / 2;
        return (1 - Math.abs(avgY - middle) / (range / 2)) * 500;
      
      case 'balanced':
      default:
        return 0;
    }
  }

  /**
   * 중앙 정렬 보너스 계산
   */
  private calculateCenterBonus(group: Seat[]): number {
    const avgX = group.reduce((sum, s) => sum + s.x, 0) / group.length;
    const row = group[0].row;
    const rowSeats = this.seats.filter(s => s.row === row);
    
    if (rowSeats.length === 0) return 0;

    const rowXValues = rowSeats.map(s => s.x);
    const rowCenter = (Math.max(...rowXValues) + Math.min(...rowXValues)) / 2;
    const maxDistance = (Math.max(...rowXValues) - Math.min(...rowXValues)) / 2;

    const distance = Math.abs(avgX - rowCenter);
    const centerScore = (1 - distance / maxDistance) * 300;

    return centerScore;
  }

  /**
   * 분할 좌석 그룹 찾기 (여러 행에서)
   */
  private findSplitGroups(seats: Seat[], requestCount: number, maxOrphanCount: number): SeatGroup[] {
    const groups: SeatGroup[] = [];
    const seatsByRow = this.groupSeatsByRow(seats);
    
    // 간단한 구현: 2개 행에서 분할
    const rows = Array.from(seatsByRow.keys());
    
    for (let i = 0; i < rows.length - 1; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        const row1Seats = seatsByRow.get(rows[i])!;
        const row2Seats = seatsByRow.get(rows[j])!;
        
        // 각 행에서 가능한 조합 시도
        for (let split = 1; split < requestCount; split++) {
          const count1 = split;
          const count2 = requestCount - split;
          
          const groups1 = this.findContinuousGroups(row1Seats, count1);
          const groups2 = this.findContinuousGroups(row2Seats, count2);
          
          for (const g1 of groups1) {
            for (const g2 of groups2) {
              const combined = [...g1, ...g2];
              const orphan1 = this.evaluateOrphanSeats(g1, row1Seats);
              const orphan2 = this.evaluateOrphanSeats(g2, row2Seats);
              const totalOrphans = orphan1.count + orphan2.count;
              
              if (totalOrphans <= maxOrphanCount) {
                const score = this.calculateScore(g1, 'balanced', orphan1) +
                             this.calculateScore(g2, 'balanced', orphan2) -
                             200; // 분할 페널티
                
                groups.push({
                  seats: combined,
                  score,
                  hasOrphan: totalOrphans > 0,
                  orphanCount: totalOrphans,
                });
              }
            }
          }
        }
      }
    }
    
    return groups;
  }

  /**
   * 최적의 후보 선택
   */
  private selectBestCandidate(candidates: SeatGroup[], maxOrphanCount: number): SeatGroup | null {
    if (candidates.length === 0) return null;

    // 외톨이 수가 허용 범위 내인 후보만 필터링
    const validCandidates = candidates.filter(c => c.orphanCount <= maxOrphanCount);
    
    if (validCandidates.length === 0) return null;

    // 점수가 가장 높은 후보 선택
    return validCandidates.reduce((best, current) => 
      current.score > best.score ? current : best
    );
  }
}

// ========== 사용 예제 ==========

function example() {
  // 샘플 좌석 데이터
  const sampleSeats: Seat[] = [
    // A등급 - 1행
    { id: 'A1-1', row: 'A1', number: 1, grade: 'A', x: 0, y: 0, isAvailable: true },
    { id: 'A1-2', row: 'A1', number: 2, grade: 'A', x: 1, y: 0, isAvailable: true },
    { id: 'A1-3', row: 'A1', number: 3, grade: 'A', x: 2, y: 0, isAvailable: false },
    { id: 'A1-4', row: 'A1', number: 4, grade: 'A', x: 3, y: 0, isAvailable: true },
    { id: 'A1-5', row: 'A1', number: 5, grade: 'A', x: 4, y: 0, isAvailable: true },
    { id: 'A1-6', row: 'A1', number: 6, grade: 'A', x: 5, y: 0, isAvailable: true },
    { id: 'A1-7', row: 'A1', number: 7, grade: 'A', x: 6, y: 0, isAvailable: true },
    
    // S등급 - 2행
    { id: 'S1-1', row: 'S1', number: 1, grade: 'S', x: 0, y: 1, isAvailable: true },
    { id: 'S1-2', row: 'S1', number: 2, grade: 'S', x: 1, y: 1, isAvailable: true },
    { id: 'S1-3', row: 'S1', number: 3, grade: 'S', x: 2, y: 1, isAvailable: true },
    { id: 'S1-4', row: 'S1', number: 4, grade: 'S', x: 3, y: 1, isAvailable: true },
    { id: 'S1-5', row: 'S1', number: 5, grade: 'S', x: 4, y: 1, isAvailable: true },
  ];

  const selector = new SeatAutoSelector(sampleSeats);

  // 사용 예제 1: 2장 선택, S등급 선호
  console.log('=== 예제 1: S등급 2장 ===');
  const result1 = selector.selectSeats({
    requestCount: 2,
    preferredGrades: ['S', 'A'],
    strategy: 'center',
    maxOrphanCount: 0, // 외톨이 좌석 불허
  });
  console.log('선택된 좌석:', result1?.map(s => s.id));

  // 사용 예제 2: 3장 선택, 외톨이 1개까지 허용
  console.log('\n=== 예제 2: A등급 3장, 외톨이 1개 허용 ===');
  const result2 = selector.selectSeats({
    requestCount: 3,
    preferredGrades: ['A'],
    strategy: 'center',
    maxOrphanCount: 1,
  });
  console.log('선택된 좌석:', result2?.map(s => s.id));
}

export { SeatAutoSelector, Seat, SelectionOptions, SeatGroup };