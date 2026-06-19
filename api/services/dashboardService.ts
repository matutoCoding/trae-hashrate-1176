import dayjs from 'dayjs';
import type { DashboardStats, Appointment, DressBatch } from '../../shared/types';
import dataProvider from '../mockDataProvider';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const dashboardService = {
  async getDashboardStats(): Promise<DashboardStats> {
    await delay(300);

    const batches = dataProvider.getAllBatches();
    const customers = dataProvider.getAllCustomers();
    const appointments = dataProvider.getAllAppointments();
    const occupancies = dataProvider.getAllOccupancies();
    const recalls = dataProvider.getAllRecalls();

    const totalItems = batches.reduce((sum, b) => sum + b.items.length, 0);

    let availableItems = 0;
    let rentedItems = 0;
    let reservedItems = 0;
    let repairingItems = 0;
    let recalledItems = 0;

    batches.forEach((b) => {
      b.items.forEach((item) => {
        switch (item.status) {
          case 'available':
            availableItems++;
            break;
          case 'rented':
            rentedItems++;
            break;
          case 'reserved':
            reservedItems++;
            break;
          case 'repairing':
            repairingItems++;
            break;
          case 'recalled':
            recalledItems++;
            break;
        }
      });
    });

    const today = dayjs().startOf('day');
    const todayAppointments = appointments.filter((a) =>
      dayjs(a.startTime).isSame(today, 'day'),
    ).length;

    const pendingAppointments = appointments.filter(
      (a) => a.status === 'pending',
    ).length;

    const activeOccupancies = occupancies.filter(
      (o) => o.status === 'active',
    ).length;

    const activeRecalls = recalls.filter(
      (r) => r.status === 'pending' || r.status === 'in_progress',
    ).length;

    const completedRecalls = recalls.filter(
      (r) => r.status === 'completed',
    ).length;

    const thisMonthStart = dayjs().startOf('month');
    const thisMonthEnd = dayjs().endOf('month');
    const monthlyRevenue = appointments
      .filter((a) => {
        const apptTime = dayjs(a.startTime);
        return apptTime.isAfter(thisMonthStart) && apptTime.isBefore(thisMonthEnd) && a.status !== 'cancelled';
      })
      .reduce((sum, a) => sum + a.deposit, 0);

    const future30DaysStart = dayjs();
    const future30DaysEnd = dayjs().add(30, 'day');
    const totalDays = 30;
    let occupiedDays = 0;

    const activeOcc = occupancies.filter((o) => o.status === 'active');
    activeOcc.forEach((o) => {
      const occStart = dayjs(o.startTime);
      const occEnd = dayjs(o.endTime);
      const overlapStart = occStart.isAfter(future30DaysStart) ? occStart : future30DaysStart;
      const overlapEnd = occEnd.isBefore(future30DaysEnd) ? occEnd : future30DaysEnd;
      if (overlapStart.isBefore(overlapEnd)) {
        occupiedDays += overlapEnd.diff(overlapStart, 'day', true);
      }
    });

    const occupancyRate = totalItems > 0
      ? Math.min(100, Math.round((occupiedDays / (totalItems * totalDays)) * 100))
      : 0;

    const recentAppointments = [...appointments]
      .sort((a, b) => dayjs(b.startTime).valueOf() - dayjs(a.startTime).valueOf())
      .slice(0, 10);

    const lowStockWarnings: { batch: DressBatch; remaining: number }[] = [];
    batches.forEach((b) => {
      const available = b.items.filter((i) => i.status === 'available').length;
      if (b.status !== 'recalled' && b.status !== 'disposed' && available <= 1 && b.items.length > 0) {
        lowStockWarnings.push({ batch: b, remaining: available });
      }
    });

    const expiringBatches: { batch: DressBatch; daysUntilExpiry: number }[] = [];
    batches.forEach((b) => {
      const daysUntilExpiry = dayjs(b.expiryDate).diff(dayjs(), 'day');
      if (daysUntilExpiry <= 180 && daysUntilExpiry >= 0 && b.status !== 'recalled' && b.status !== 'disposed') {
        expiringBatches.push({ batch: b, daysUntilExpiry });
      }
    });
    expiringBatches.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

    return {
      totalBatches: batches.length,
      totalItems,
      availableItems,
      rentedItems,
      reservedItems,
      repairingItems,
      recalledItems,
      totalCustomers: customers.length,
      todayAppointments,
      pendingAppointments,
      activeOccupancies,
      activeRecalls,
      completedRecalls,
      monthlyRevenue,
      occupancyRate,
      recentAppointments,
      lowStockWarnings,
      expiringBatches,
    };
  },

  async getRecentAppointments(limit: number = 10): Promise<Appointment[]> {
    await delay(150);
    const appointments = dataProvider.getAllAppointments();
    return [...appointments]
      .sort((a, b) => dayjs(b.startTime).valueOf() - dayjs(a.startTime).valueOf())
      .slice(0, limit);
  },

  async getLowStockWarning(): Promise<{ batch: DressBatch; remaining: number }[]> {
    await delay(100);
    const batches = dataProvider.getAllBatches();
    const warnings: { batch: DressBatch; remaining: number }[] = [];

    batches.forEach((b) => {
      const available = b.items.filter((i) => i.status === 'available').length;
      if (b.status !== 'recalled' && b.status !== 'disposed' && available <= 1 && b.items.length > 0) {
        warnings.push({ batch: b, remaining: available });
      }
    });

    return warnings;
  },

  async getExpiringBatches(days: number = 180): Promise<{ batch: DressBatch; daysUntilExpiry: number }[]> {
    await delay(100);
    const batches = dataProvider.getAllBatches();
    const result: { batch: DressBatch; daysUntilExpiry: number }[] = [];

    batches.forEach((b) => {
      const daysUntilExpiry = dayjs(b.expiryDate).diff(dayjs(), 'day');
      if (daysUntilExpiry <= days && daysUntilExpiry >= 0 && b.status !== 'recalled' && b.status !== 'disposed') {
        result.push({ batch: b, daysUntilExpiry });
      }
    });

    result.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);
    return result;
  },

  async getMonthlyTrend(months: number = 6): Promise<{
    month: string;
    appointments: number;
    revenue: number;
    newCustomers: number;
  }[]> {
    await delay(150);
    const appointments = dataProvider.getAllAppointments();
    const customers = dataProvider.getAllCustomers();
    const trend: { month: string; appointments: number; revenue: number; newCustomers: number }[] = [];

    for (let i = months - 1; i >= 0; i--) {
      const monthStart = dayjs().subtract(i, 'month').startOf('month');
      const monthEnd = dayjs().subtract(i, 'month').endOf('month');
      const monthLabel = monthStart.format('YYYY-MM');

      const monthAppointments = appointments.filter((a) => {
        const t = dayjs(a.startTime);
        return t.isAfter(monthStart) && t.isBefore(monthEnd);
      });

      const monthCustomers = customers.filter((c) => {
        const t = dayjs(c.weddingDate);
        return t.isAfter(monthStart) && t.isBefore(monthEnd);
      });

      trend.push({
        month: monthLabel,
        appointments: monthAppointments.length,
        revenue: monthAppointments.reduce((sum, a) => sum + (a.status !== 'cancelled' ? a.deposit : 0), 0),
        newCustomers: monthCustomers.length,
      });
    }

    return trend;
  },
};
