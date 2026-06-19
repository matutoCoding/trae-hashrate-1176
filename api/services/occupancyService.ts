import dayjs from 'dayjs';
import type { OccupancyBlock, OccupancyAction, MergeRequest, SplitRequest } from '../../shared/types';
import dataProvider from '../mockDataProvider';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const areAdjacent = (
  block1: OccupancyBlock,
  block2: OccupancyBlock,
  maxGapHours: number = 24,
): boolean => {
  if (block1.itemId !== block2.itemId) return false;
  if (block1.customerId !== block2.customerId) return false;
  if (block1.status !== 'active' || block2.status !== 'active') return false;

  const end1 = dayjs(block1.endTime);
  const start1 = dayjs(block1.startTime);
  const end2 = dayjs(block2.endTime);
  const start2 = dayjs(block2.startTime);

  let gap: number;
  if (end1.isBefore(start2) || end1.isSame(start2)) {
    gap = start2.diff(end1, 'hour', true);
  } else if (end2.isBefore(start1) || end2.isSame(start1)) {
    gap = start1.diff(end2, 'hour', true);
  } else {
    return false;
  }

  return gap <= maxGapHours && gap >= 0;
};

export const checkMergeValidity = (
  blocks: OccupancyBlock[],
  maxGapHours: number = 24,
): { valid: boolean; error?: string } => {
  if (blocks.length < 2) {
    return { valid: false, error: '至少需要2个占用块才能合并' };
  }

  const firstItemId = blocks[0].itemId;
  const firstCustomerId = blocks[0].customerId;

  if (blocks.some((b) => b.itemId !== firstItemId)) {
    return { valid: false, error: '所有占用块必须属于同一件礼服（itemId 不一致）' };
  }
  if (blocks.some((b) => b.customerId !== firstCustomerId)) {
    return { valid: false, error: '所有占用块必须属于同一对新人（customerId 不一致）' };
  }
  if (blocks.some((b) => b.status !== 'active')) {
    return { valid: false, error: '只能合并活跃状态的占用块' };
  }

  const sorted = [...blocks].sort((a, b) =>
    dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf(),
  );

  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = sorted[i];
    const next = sorted[i + 1];
    const currEnd = dayjs(curr.endTime);
    const nextStart = dayjs(next.startTime);

    if (nextStart.isBefore(currEnd)) {
      return {
        valid: false,
        error: `第 ${i + 1} 段与第 ${i + 2} 段时间重叠，不允许合并（${currEnd.format(
          'MM-DD HH:mm',
        )} → ${nextStart.format('MM-DD HH:mm')} 重叠）`,
      };
    }

    const gap = nextStart.diff(currEnd, 'hour', true);
    if (gap > maxGapHours) {
      return {
        valid: false,
        error: `第 ${i + 1} 段与第 ${i + 2} 段相隔 ${gap.toFixed(1)} 小时，超过 ${maxGapHours} 小时最大间隔，不能合并`,
      };
    }
  }

  return { valid: true };
};

export const findAdjacentGroups = (
  occupancies: OccupancyBlock[],
  maxGapHours: number = 24,
): OccupancyBlock[][] => {
  const visited = new Set<string>();
  const groups: OccupancyBlock[][] = [];

  const traverse = (current: OccupancyBlock, group: OccupancyBlock[]) => {
    if (visited.has(current.id)) return;
    visited.add(current.id);
    group.push(current);

    occupancies.forEach((o) => {
      if (!visited.has(o.id) && areAdjacent(current, o, maxGapHours)) {
        traverse(o, group);
      }
    });
  };

  occupancies.forEach((o) => {
    if (!visited.has(o.id)) {
      const group: OccupancyBlock[] = [];
      traverse(o, group);
      if (group.length > 1) {
        groups.push(group);
      }
    }
  });

  return groups;
};

export const mergeOccupancies = (
  itemId: string,
  occupancyIds: string[],
  customerId: string,
  operator: string = '系统',
  remark: string = '',
): {
  mergedBlock: OccupancyBlock;
  mergedCount: number;
} => {
  const allOccupancies = dataProvider.getAllOccupancies();

  const notFoundIds = occupancyIds.filter(
    (id) => !allOccupancies.some((o) => o.id === id),
  );
  if (notFoundIds.length > 0) {
    throw new Error(
      `以下占用ID不存在：${notFoundIds.join(', ')}，请检查后重试`,
    );
  }

  const blocks = occupancyIds.map((id) => {
    const o = allOccupancies.find((occ) => occ.id === id);
    return o!;
  });

  const mismatchedItemIds = blocks.filter((b) => b.itemId !== itemId);
  if (mismatchedItemIds.length > 0) {
    const details = mismatchedItemIds
      .map((b) => `${b.id}（实际礼服: ${b.itemId}）`)
      .join('、');
    throw new Error(
      `传入的礼服ID（${itemId}）与占用块实际礼服不一致：${details}`,
    );
  }

  const mismatchedCustomerIds = blocks.filter((b) => b.customerId !== customerId);
  if (mismatchedCustomerIds.length > 0) {
    const details = mismatchedCustomerIds
      .map((b) => `${b.id}（实际客户: ${b.customerName}/${b.customerId}）`)
      .join('、');
    throw new Error(
      `传入的客户ID（${customerId}）与占用块实际客户不一致：${details}`,
    );
  }

  const validity = checkMergeValidity(blocks);
  if (!validity.valid) {
    throw new Error(validity.error || '合并校验失败');
  }

  const sortedBlocks = [...blocks].sort((a, b) =>
    dayjs(a.startTime).valueOf() - dayjs(b.startTime).valueOf(),
  );

  const beforeSnapshot = JSON.parse(JSON.stringify(sortedBlocks));

  const mergedStartTime = sortedBlocks[0].startTime;
  const mergedEndTime = sortedBlocks[sortedBlocks.length - 1].endTime;

  const allOrderIds = new Set<string>();
  sortedBlocks.forEach((b) => {
    b.orderIds.forEach((id) => allOrderIds.add(id));
  });

  dataProvider.bulkDeleteOccupancies(occupancyIds);

  const mergedBlock = dataProvider.createOccupancy({
    itemId,
    rfid: sortedBlocks[0].rfid,
    customerId,
    customerName: sortedBlocks[0].customerName,
    startTime: mergedStartTime,
    endTime: mergedEndTime,
    source: 'merged',
    mergedFrom: occupancyIds,
    status: 'active',
    orderIds: Array.from(allOrderIds),
  });

  const afterSnapshot = [JSON.parse(JSON.stringify(mergedBlock))];

  dataProvider.createOccupancyAction({
    type: 'merge',
    operator,
    timestamp: new Date().toISOString(),
    beforeSnapshot,
    afterSnapshot,
    remark: remark || `合并了${occupancyIds.length}个相邻占用块`,
  });

  return {
    mergedBlock,
    mergedCount: occupancyIds.length,
  };
};

export const splitOccupancy = (
  occupancyId: string,
  splitDate: string,
  cancelAfterSplit: boolean,
  refundAmount: number,
  reason: string,
  operator: string = '系统',
): {
  beforeBlock: OccupancyBlock;
  afterBlock: OccupancyBlock | null;
  refundProcessed: boolean;
} => {
  const originalBlock = dataProvider.getOccupancyById(occupancyId);
  if (!originalBlock) {
    throw new Error('占用块不存在');
  }

  if (originalBlock.status !== 'active') {
    throw new Error('只能拆分活跃状态的占用块');
  }

  const splitTime = dayjs(splitDate);
  const startTime = dayjs(originalBlock.startTime);
  const endTime = dayjs(originalBlock.endTime);

  if (splitTime.isBefore(startTime) || splitTime.isAfter(endTime)) {
    throw new Error('拆分日期必须在占用区间内');
  }

  if (splitTime.isSame(startTime) || splitTime.isSame(endTime)) {
    throw new Error('拆分日期不能与起止日期相同');
  }

  const beforeSnapshot = [JSON.parse(JSON.stringify(originalBlock))];

  const firstPartEnd = splitTime.toISOString();
  const secondPartStart = splitTime.toISOString();

  dataProvider.deleteOccupancy(occupancyId);

  const beforeBlock = dataProvider.createOccupancy({
    itemId: originalBlock.itemId,
    rfid: originalBlock.rfid,
    customerId: originalBlock.customerId,
    customerName: originalBlock.customerName,
    startTime: originalBlock.startTime,
    endTime: firstPartEnd,
    source: 'split_part',
    splitFrom: occupancyId,
    status: 'active',
    orderIds: [...originalBlock.orderIds],
  });

  let afterBlock: OccupancyBlock | null = null;
  if (!cancelAfterSplit) {
    afterBlock = dataProvider.createOccupancy({
      itemId: originalBlock.itemId,
      rfid: originalBlock.rfid,
      customerId: originalBlock.customerId,
      customerName: originalBlock.customerName,
      startTime: secondPartStart,
      endTime: originalBlock.endTime,
      source: 'split_part',
      splitFrom: occupancyId,
      status: 'active',
      orderIds: [...originalBlock.orderIds],
    });
  }

  const afterSnapshot: OccupancyBlock[] = [JSON.parse(JSON.stringify(beforeBlock))];
  if (afterBlock) {
    afterSnapshot.push(JSON.parse(JSON.stringify(afterBlock)));
  }

  const remarkParts = [reason];
  if (cancelAfterSplit) {
    remarkParts.push('后半段已取消');
  }
  if (refundAmount > 0) {
    remarkParts.push(`退款金额: ¥${refundAmount}`);
  }

  dataProvider.createOccupancyAction({
    type: 'split',
    operator,
    timestamp: new Date().toISOString(),
    beforeSnapshot,
    afterSnapshot,
    remark: remarkParts.join('，'),
  });

  return {
    beforeBlock,
    afterBlock,
    refundProcessed: refundAmount > 0,
  };
};

export const occupancyService = {
  async getAllOccupancies(): Promise<OccupancyBlock[]> {
    await delay(200);
    return dataProvider.getAllOccupancies();
  },

  async getOccupancyById(id: string): Promise<OccupancyBlock | undefined> {
    await delay(150);
    return dataProvider.getOccupancyById(id);
  },

  async getOccupanciesByItemId(itemId: string): Promise<OccupancyBlock[]> {
    await delay(150);
    return dataProvider.getOccupanciesByItemId(itemId);
  },

  async getOccupanciesByDateRange(
    startDate: string,
    endDate: string,
  ): Promise<OccupancyBlock[]> {
    await delay(150);
    return dataProvider.getOccupanciesByDateRange(startDate, endDate);
  },

  async createOccupancy(data: Omit<OccupancyBlock, 'id'>): Promise<OccupancyBlock> {
    await delay(200);
    return dataProvider.createOccupancy(data);
  },

  async updateOccupancy(
    id: string,
    updates: Partial<OccupancyBlock>,
  ): Promise<OccupancyBlock | undefined> {
    await delay(200);
    return dataProvider.updateOccupancy(id, updates);
  },

  async deleteOccupancy(id: string): Promise<boolean> {
    await delay(200);
    return dataProvider.deleteOccupancy(id);
  },

  async checkAdjacent(
    block1: OccupancyBlock,
    block2: OccupancyBlock,
    maxGapHours: number = 24,
  ): Promise<boolean> {
    await delay(50);
    return areAdjacent(block1, block2, maxGapHours);
  },

  async findAutoMergeCandidates(
    itemId?: string,
    maxGapHours: number = 24,
  ): Promise<OccupancyBlock[][]> {
    await delay(100);
    let occupancies = dataProvider.getAllOccupancies().filter((o) => o.status === 'active');
    if (itemId) {
      occupancies = occupancies.filter((o) => o.itemId === itemId);
    }
    return findAdjacentGroups(occupancies, maxGapHours);
  },

  async merge(params: MergeRequest & { operator?: string; remark?: string }): Promise<{
    mergedBlock: OccupancyBlock;
    mergedCount: number;
  }> {
    await delay(300);
    return mergeOccupancies(
      params.itemId,
      params.occupancyIds,
      params.customerId,
      params.operator,
      params.remark,
    );
  },

  async split(params: SplitRequest & { operator?: string }): Promise<{
    beforeBlock: OccupancyBlock;
    afterBlock: OccupancyBlock | null;
    refundProcessed: boolean;
  }> {
    await delay(300);
    return splitOccupancy(
      params.occupancyId,
      params.splitDate,
      params.cancelAfterSplit,
      params.refundAmount,
      params.reason,
      params.operator,
    );
  },

  async getOccupancyHistory(): Promise<OccupancyAction[]> {
    await delay(150);
    return dataProvider.getAllOccupancyActions();
  },

  async getOccupancyStats(): Promise<{
    total: number;
    active: number;
    completed: number;
    cancelled: number;
    mergedCount: number;
    splitCount: number;
  }> {
    await delay(100);
    const occupancies = dataProvider.getAllOccupancies();
    const actions = dataProvider.getAllOccupancyActions();

    const stats = {
      total: occupancies.length,
      active: 0,
      completed: 0,
      cancelled: 0,
      mergedCount: 0,
      splitCount: 0,
    };

    occupancies.forEach((o) => {
      if (o.status === 'active') stats.active++;
      else if (o.status === 'completed') stats.completed++;
      else if (o.status === 'cancelled') stats.cancelled++;
    });

    actions.forEach((a) => {
      if (a.type === 'merge') stats.mergedCount++;
      else if (a.type === 'split') stats.splitCount++;
    });

    return stats;
  },
};
