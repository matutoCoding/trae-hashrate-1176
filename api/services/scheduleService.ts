import type { Appointment, Customer, OccupancyBlock } from '../../shared/types';
import dataProvider from '../mockDataProvider';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const scheduleService = {
  async getScheduleByDateRange(
    startDate: string,
    endDate: string,
    itemIds?: string[],
  ): Promise<{
    occupancyBlocks: OccupancyBlock[];
    appointments: Appointment[];
  }> {
    await delay(200);
    let occupancies = dataProvider.getOccupanciesByDateRange(startDate, endDate);
    let appointments = dataProvider.getAppointmentsByDateRange(startDate, endDate);

    if (itemIds && itemIds.length > 0) {
      occupancies = occupancies.filter((o) => itemIds.includes(o.itemId));
      appointments = appointments.filter((a) =>
        a.dressItems.some((di) => itemIds.includes(di.itemId)),
      );
    }

    return { occupancyBlocks: occupancies, appointments };
  },

  async getAllAppointments(): Promise<Appointment[]> {
    await delay(200);
    return dataProvider.getAllAppointments();
  },

  async getAppointmentById(id: string): Promise<Appointment | undefined> {
    await delay(150);
    return dataProvider.getAppointmentById(id);
  },

  async createAppointment(
    data: Omit<Appointment, 'id'> & { createOccupancy?: boolean },
  ): Promise<Appointment> {
    await delay(300);
    const { createOccupancy = false, ...appointmentData } = data;
    const appointment = dataProvider.createAppointment(appointmentData);

    if (createOccupancy && appointment.type === 'rental' && appointment.dressItems.length > 0) {
      const customers = dataProvider.getAllCustomers();
      const customer = customers.find((c) => c.id === appointment.customerId);
      const batches = dataProvider.getAllBatches();

      const newOccupancyIds: string[] = [];

      appointment.dressItems.forEach((item) => {
        const occupancy = dataProvider.createOccupancy({
          itemId: item.itemId,
          rfid: item.rfid,
          customerId: appointment.customerId,
          customerName: customer?.brideName || '',
          startTime: appointment.startTime,
          endTime: appointment.endTime,
          source: 'appointment',
          status: 'active',
          orderIds: [appointment.id],
        });

        newOccupancyIds.push(occupancy.id);

        for (const batch of batches) {
          const batchItem = batch.items.find((bi) => bi.id === item.itemId);
          if (batchItem) {
            dataProvider.updateBatchItem(batch.id, item.itemId, { status: 'rented', currentOrderId: appointment.id });
            break;
          }
        }
      });

      appointment.occupancyIds = newOccupancyIds;
      if (newOccupancyIds.length > 0) {
        appointment.occupancyId = newOccupancyIds[0];
      }

      dataProvider.updateAppointment(appointment.id, appointment);
    }

    return appointment;
  },

  async updateAppointment(id: string, updates: Partial<Appointment>): Promise<Appointment | undefined> {
    await delay(200);
    return dataProvider.updateAppointment(id, updates);
  },

  async cancelAppointment(id: string): Promise<Appointment | undefined> {
    await delay(200);
    const appointment = dataProvider.getAppointmentById(id);
    if (!appointment) return undefined;

    const allOccupancies = dataProvider.getAllOccupancies();
    const relatedOccupancies = allOccupancies.filter((o) =>
      o.orderIds.includes(appointment.id),
    );

    const batches = dataProvider.getAllBatches();
    const allAppointments = dataProvider.getAllAppointments();

    const dressItemIds = appointment.dressItems.map((d) => d.itemId);

    for (const occupancy of relatedOccupancies) {
      const remainingOrderIds = occupancy.orderIds.filter(
        (oid) => oid !== appointment.id,
      );

      if (remainingOrderIds.length === 0) {
        dataProvider.updateOccupancy(occupancy.id, { status: 'cancelled' });

        if (dressItemIds.includes(occupancy.itemId)) {
          const otherActiveOccForItem = allOccupancies.filter(
            (o) =>
              o.id !== occupancy.id &&
              o.itemId === occupancy.itemId &&
              o.status === 'active',
          );

          if (otherActiveOccForItem.length === 0) {
            for (const batch of batches) {
              const batchItem = batch.items.find(
                (bi) => bi.id === occupancy.itemId,
              );
              if (batchItem) {
                dataProvider.updateBatchItem(batch.id, occupancy.itemId, {
                  status: 'available',
                  currentOrderId: undefined,
                });
                break;
              }
            }
          } else {
            const nextOcc = otherActiveOccForItem[0];
            const nextOrderId = nextOcc.orderIds[0];
            for (const batch of batches) {
              const batchItem = batch.items.find(
                (bi) => bi.id === occupancy.itemId,
              );
              if (batchItem && batchItem.currentOrderId === appointment.id) {
                dataProvider.updateBatchItem(batch.id, occupancy.itemId, {
                  currentOrderId: nextOrderId,
                });
                break;
              }
            }
          }
        }
      } else {
        dataProvider.deleteOccupancy(occupancy.id);

        for (const oid of remainingOrderIds) {
          const relatedApt = allAppointments.find((a) => a.id === oid);
          if (relatedApt) {
            const newOcc = dataProvider.createOccupancy({
              itemId: occupancy.itemId,
              rfid: occupancy.rfid,
              customerId: occupancy.customerId,
              customerName: occupancy.customerName,
              startTime: relatedApt.startTime,
              endTime: relatedApt.endTime,
              source: occupancy.source === 'merged' ? 'split_part' : occupancy.source,
              status: 'active',
              orderIds: [oid],
            });

            if (relatedApt.occupancyIds) {
              const updatedIds = relatedApt.occupancyIds
                .filter((occId) => occId !== occupancy.id)
                .concat(newOcc.id);
              dataProvider.updateAppointment(oid, { occupancyIds: updatedIds });
            } else if (relatedApt.occupancyId === occupancy.id) {
              dataProvider.updateAppointment(oid, {
                occupancyId: newOcc.id,
                occupancyIds: [newOcc.id],
              });
            }
          }
        }

        dataProvider.createOccupancy({
          itemId: occupancy.itemId,
          rfid: occupancy.rfid,
          customerId: occupancy.customerId,
          customerName: occupancy.customerName,
          startTime: appointment.startTime,
          endTime: appointment.endTime,
          source: occupancy.source === 'merged' ? 'split_part' : occupancy.source,
          status: 'cancelled',
          orderIds: [appointment.id],
        });
      }
    }

    return dataProvider.updateAppointment(id, { status: 'cancelled' });
  },

  async deleteAppointment(id: string): Promise<boolean> {
    await delay(200);
    return dataProvider.deleteAppointment(id);
  },

  async getAllCustomers(): Promise<Customer[]> {
    await delay(150);
    return dataProvider.getAllCustomers();
  },

  async getCustomerById(id: string): Promise<Customer | undefined> {
    await delay(100);
    return dataProvider.getCustomerById(id);
  },

  async createCustomer(data: Omit<Customer, 'id'>): Promise<Customer> {
    await delay(200);
    return dataProvider.createCustomer(data);
  },

  async updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer | undefined> {
    await delay(200);
    return dataProvider.updateCustomer(id, updates);
  },

  async getAppointmentsByCustomer(customerId: string): Promise<Appointment[]> {
    await delay(150);
    return dataProvider.getAllAppointments().filter((a) => a.customerId === customerId);
  },

  async checkItemAvailability(
    itemId: string,
    startTime: string,
    endTime: string,
    excludeOccupancyId?: string,
  ): Promise<boolean> {
    await delay(100);
    const occupancies = dataProvider.getOccupanciesByItemId(itemId);
    const conflicts = occupancies.filter((o) => {
      if (excludeOccupancyId && o.id === excludeOccupancyId) return false;
      return o.startTime < endTime && o.endTime > startTime;
    });
    return conflicts.length === 0;
  },
};
