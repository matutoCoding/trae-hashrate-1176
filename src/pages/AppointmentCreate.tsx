import { useState, useMemo, useEffect } from 'react';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import minMax from 'dayjs/plugin/minMax';
import {
  UserPlus,
  User,
  Phone,
  CalendarHeart,
  MapPin,
  Shirt,
  Check,
  X,
  Sparkles,
  PartyPopper,
  Calendar,
  Clock,
  DollarSign,
  FileText,
  ChevronLeft,
  AlertCircle,
  Info,
  Link2,
  Tag,
  Save,
  ArrowLeft,
  Search,
  Filter,
  Ruler,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DressBatch, BatchItem, Customer, Appointment, OccupancyBlock } from '../../shared/types';
import { useToast } from '@/hooks/useToast';
import { useNavigate } from 'react-router-dom';
import useStore from '@/store/useStore';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(minMax);

type AptType = 'fitting' | 'rental';

interface CustomerForm {
  groomName: string;
  brideName: string;
  phone: string;
  weddingDate: string;
  address: string;
}

interface SelectedDress {
  item: BatchItem;
  batch: DressBatch;
  price: number;
  itemId: string;
  rfid: string;
  style: string;
  size: string;
}

interface MergeHint {
  visible: boolean;
  itemId: string;
  rfid: string;
  style: string;
  customerName: string;
  beforeStart: string;
  beforeEnd: string;
  newStart: string;
  newEnd: string;
  mergedStart: string;
  mergedEnd: string;
  gapDays: number;
}

interface ConflictInfo {
  dressItemId: string;
  rfid: string;
  style: string;
  size: string;
  conflictType: 'occupancy' | 'appointment';
  appointmentId?: string;
  appointmentNo?: string;
  customerName: string;
  customerId: string;
  startTime: string;
  endTime: string;
  overlapStart: string;
  overlapEnd: string;
}

const DRESS_PRICE_MAP: Record<string, number> = {
  '鱼尾拖尾婚纱': 2000,
  '蓬蓬裙主纱': 1800,
  '秀禾服中式礼服': 1500,
  '敬酒服（晚礼服）': 800,
  '法式轻纱礼服': 1800,
};

export default function AppointmentCreate() {
  const navigate = useNavigate();
  const toast = useToast();
  const batches = useStore((s) => s.batches);
  const customers = useStore((s) => s.customers);
  const occupancies = useStore((s) => s.occupancies);
  const appointments = useStore((s) => s.appointments);
  const loadBatches = useStore((s) => s.loadBatches);
  const loadCustomers = useStore((s) => s.loadCustomers);
  const loadSchedule = useStore((s) => s.loadSchedule);
  const createAppointment = useStore((s) => s.createAppointment);
  const createCustomer = useStore((s) => s.createCustomer);

  const [customer, setCustomer] = useState<CustomerForm>({
    groomName: '',
    brideName: '',
    phone: '',
    weddingDate: '',
    address: '',
  });
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [aptType, setAptType] = useState<AptType>('rental');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [deposit, setDeposit] = useState('');
  const [remark, setRemark] = useState('');
  const [selectedDresses, setSelectedDresses] = useState<SelectedDress[]>([]);
  const [dressStyleFilter, setDressStyleFilter] = useState('');
  const [dressSizeFilter, setDressSizeFilter] = useState('');
  const [mergeHints, setMergeHints] = useState<MergeHint[]>([]);
  const [conflicts, setConflicts] = useState<ConflictInfo[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadBatches();
    loadCustomers();
    loadSchedule(
      dayjs().subtract(3, 'month').format('YYYY-MM-DD'),
      dayjs().add(12, 'month').format('YYYY-MM-DD'),
    );
  }, [loadBatches, loadCustomers, loadSchedule]);

  const allAvailableItems = useMemo(() => {
    const items: (BatchItem & { batch: DressBatch })[] = [];
    batches.forEach((batch) => {
      batch.items.forEach((item) => {
        if (item.status === 'available' || item.status === 'reserved') {
          items.push({ ...item, batch });
        }
      });
    });
    return items;
  }, [batches]);

  const filteredItems = useMemo(() => {
    return allAvailableItems.filter((item) => {
      const matchStyle =
        dressStyleFilter === '' ||
        item.batch.style.toLowerCase().includes(dressStyleFilter.toLowerCase());
      const matchSize = dressSizeFilter === '' || item.size === dressSizeFilter;
      return matchStyle && matchSize;
    });
  }, [allAvailableItems, dressStyleFilter, dressSizeFilter]);

  const availableSizes = useMemo(() => {
    const sizes = new Set<string>();
    allAvailableItems.forEach((i) => sizes.add(i.size));
    return Array.from(sizes).sort();
  }, [allAvailableItems]);

  const handleSelectCustomer = (cust: Customer) => {
    setSelectedCustomerId(cust.id);
    setCustomer({
      groomName: cust.groomName,
      brideName: cust.brideName,
      phone: cust.phone,
      weddingDate: cust.weddingDate,
      address: cust.address,
    });
    toast.success('已选择客户', `${cust.brideName} & ${cust.groomName}`);
  };

  const handleToggleDress = (item: BatchItem & { batch: DressBatch }) => {
    const price = DRESS_PRICE_MAP[item.batch.style] || 1000;
    const exists = selectedDresses.find((d) => d.item.id === item.id);
    if (exists) {
      setSelectedDresses((prev) => prev.filter((d) => d.item.id !== item.id));
    } else {
      if (aptType === 'fitting' && selectedDresses.length >= 6) {
        toast.warning('选择限制', '试穿预约最多选择 6 件礼服');
        return;
      }
      setSelectedDresses((prev) => [
        ...prev,
        {
          item,
          batch: item.batch,
          price,
          itemId: item.id,
          rfid: item.rfid,
          style: item.batch.style,
          size: item.size,
        },
      ]);
    }
  };

  const handleRemoveDress = (itemId: string) => {
    setSelectedDresses((prev) => prev.filter((d) => d.item.id !== itemId));
  };

  useEffect(() => {
    if (!startDate || !endDate || selectedDresses.length === 0) {
      setConflicts([]);
      setMergeHints([]);
      return;
    }
    const hints: MergeHint[] = [];
    const detectedConflicts: ConflictInfo[] = [];
    const rangeStart = dayjs(`${startDate}T${startTime}`);
    const rangeEnd = dayjs(`${endDate}T${endTime}`);

    selectedDresses.forEach((sd) => {
      occupancies.forEach((occ) => {
        if (occ.itemId !== sd.item.id) return;
        if (occ.status !== 'active') return;
        const occStart = dayjs(occ.startTime);
        const occEnd = dayjs(occ.endTime);
        const overlapStart = rangeStart.isAfter(occStart) ? rangeStart : occStart;
        const overlapEnd = rangeEnd.isBefore(occEnd) ? rangeEnd : occEnd;
        if (overlapStart.isBefore(overlapEnd)) {
          const relatedApt = appointments.find((a) => occ.orderIds.includes(a.id));
          detectedConflicts.push({
            dressItemId: sd.item.id,
            rfid: sd.item.rfid,
            style: sd.batch.style,
            size: sd.item.size,
            conflictType: 'occupancy',
            appointmentId: relatedApt?.id,
            appointmentNo: relatedApt?.orderNo,
            customerName: occ.customerName,
            customerId: occ.customerId,
            startTime: occ.startTime,
            endTime: occ.endTime,
            overlapStart: overlapStart.toISOString(),
            overlapEnd: overlapEnd.toISOString(),
          });
          return;
        }
        const afterPrev = occEnd.add(1, 'day').isSame(rangeStart, 'day') ||
          (occEnd.isBefore(rangeStart, 'day') && rangeStart.diff(occEnd, 'day') <= 2);
        const beforeNext = rangeEnd.add(1, 'day').isSame(occStart, 'day') ||
          (rangeEnd.isBefore(occStart, 'day') && occStart.diff(rangeEnd, 'day') <= 2);
        if (afterPrev || beforeNext) {
          const isBefore = occEnd.isBefore(rangeStart, 'day');
          const gap = isBefore ? rangeStart.diff(occEnd, 'day') : occStart.diff(rangeEnd, 'day');
          hints.push({
            visible: true,
            itemId: sd.item.id,
            rfid: sd.item.rfid,
            style: sd.batch.style,
            customerName: occ.customerName,
            beforeStart: isBefore ? occStart.format('MM-DD') : rangeStart.format('MM-DD'),
            beforeEnd: isBefore ? occEnd.format('MM-DD') : rangeEnd.format('MM-DD'),
            newStart: isBefore ? rangeStart.format('MM-DD') : occStart.format('MM-DD'),
            newEnd: isBefore ? rangeEnd.format('MM-DD') : occEnd.format('MM-DD'),
            mergedStart: dayjs.min(occStart, rangeStart)!.format('MM-DD'),
            mergedEnd: dayjs.max(occEnd, rangeEnd)!.format('MM-DD'),
            gapDays: gap,
          });
        }
      });

      appointments.forEach((apt) => {
        if (apt.status !== 'confirmed' && apt.status !== 'pending') return;
        const hasItem = apt.dressItems.some((d) => d.itemId === sd.item.id);
        if (!hasItem) return;
        const aptStart = dayjs(apt.startTime);
        const aptEnd = dayjs(apt.endTime);
        const overlapStart = rangeStart.isAfter(aptStart) ? rangeStart : aptStart;
        const overlapEnd = rangeEnd.isBefore(aptEnd) ? rangeEnd : aptEnd;
        if (overlapStart.isBefore(overlapEnd)) {
          const alreadyListed = detectedConflicts.some(
            (c) => c.dressItemId === sd.item.id && c.appointmentId === apt.id,
          );
          if (!alreadyListed) {
            detectedConflicts.push({
              dressItemId: sd.item.id,
              rfid: sd.item.rfid,
              style: sd.batch.style,
              size: sd.item.size,
              conflictType: 'appointment',
              appointmentId: apt.id,
              appointmentNo: apt.orderNo,
              customerName: `${apt.customer.brideName || ''} & ${apt.customer.groomName || ''}`.trim(),
              customerId: apt.customerId,
              startTime: apt.startTime,
              endTime: apt.endTime,
              overlapStart: overlapStart.toISOString(),
              overlapEnd: overlapEnd.toISOString(),
            });
          }
        }
      });
    });

    setMergeHints(hints);
    setConflicts(detectedConflicts);
  }, [startDate, endDate, startTime, endTime, selectedDresses, occupancies, appointments]);

  const totalPrice = useMemo(() => {
    return selectedDresses.reduce((sum, d) => sum + d.price, 0);
  }, [selectedDresses]);

  const recommendedDeposit = useMemo(() => {
    if (aptType === 'fitting') return 200;
    return Math.ceil(totalPrice * 0.3);
  }, [aptType, totalPrice]);

  useEffect(() => {
    if (deposit === '' && recommendedDeposit > 0) {
      setDeposit(String(recommendedDeposit));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recommendedDeposit]);

  const handleMerge = (hint: MergeHint) => {
    toast.success(
      '档期合并建议',
      `${hint.style}（${hint.rfid}）建议与客户 ${hint.customerName} 的档期合并，跨度 ${hint.mergedStart} ~ ${hint.mergedEnd}`,
    );
  };

  const matchingCustomers = useMemo(() => {
    if (!customer.phone && !customer.brideName && !customer.groomName) return [];
    return customers.filter((c) => {
      const matchPhone = customer.phone && c.phone.includes(customer.phone);
      const matchBride = customer.brideName && c.brideName.includes(customer.brideName);
      const matchGroom = customer.groomName && c.groomName.includes(customer.groomName);
      return matchPhone || matchBride || matchGroom;
    }).slice(0, 5);
  }, [customer, customers]);

  const totalDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    return dayjs(endDate).diff(dayjs(startDate), 'day') + 1;
  }, [startDate, endDate]);

  const handleSubmit = async () => {
    if (!customer.brideName && !customer.groomName) {
      toast.error('信息不完整', '请填写新人姓名');
      return;
    }
    if (!customer.phone) {
      toast.error('信息不完整', '请填写联系电话');
      return;
    }
    if (!startDate || !endDate) {
      toast.error('信息不完整', '请选择预约时间段');
      return;
    }
    if (aptType === 'rental' && selectedDresses.length === 0) {
      toast.error('信息不完整', '租赁预约请至少选择 1 件礼服');
      return;
    }
    if (aptType === 'rental' && conflicts.length > 0) {
      toast.error(
        '档期冲突',
        `检测到 ${conflicts.length} 处档期冲突，请调整礼服或时间后再提交`,
      );
      return;
    }

    try {
      setSubmitting(true);

      let finalCustomerId = selectedCustomerId;
      let finalCustomerData = {
        ...customer,
        id: selectedCustomerId,
      };

      if (!selectedCustomerId) {
        const newCustomer = await createCustomer({
          groomName: customer.groomName,
          brideName: customer.brideName,
          phone: customer.phone,
          weddingDate: customer.weddingDate,
          address: customer.address,
        });
        if (!newCustomer) {
          toast.error('提交失败', '客户信息保存失败，请稍后重试');
          return;
        }
        finalCustomerId = newCustomer.id;
        finalCustomerData = {
          ...customer,
          id: newCustomer.id,
        };
      }

      const depositAmount = Number(deposit) || 0;
      const startDateTime = dayjs(startDate).hour(Number(startTime.split(':')[0])).minute(Number(startTime.split(':')[1])).toISOString();
      const endDateTime = dayjs(endDate).hour(Number(endTime.split(':')[0])).minute(Number(endTime.split(':')[1])).toISOString();

      const appointmentData = {
        type: aptType,
        customerId: finalCustomerId,
        customer: finalCustomerData,
        dressItems: selectedDresses.map((d) => ({
          itemId: d.itemId,
          rfid: d.rfid,
          style: d.style,
          size: d.size,
        })),
        startTime: startDateTime,
        endTime: endDateTime,
        status: 'confirmed' as const,
        deposit: depositAmount,
        remark,
        createOccupancy: aptType === 'rental',
      };

      const created = await createAppointment(appointmentData);

      if (created) {
        toast.success(
          '预约创建成功',
          `订单号 ${created.orderNo}；${aptType === 'rental' ? '礼服已锁定占用' : '试穿预约已排期'}`,
        );
        setTimeout(() => navigate('/schedule/appointments'), 800);
      } else {
        toast.error('提交失败', '预约创建失败，请稍后重试');
      }
    } catch (e) {
      toast.error('提交失败', (e as Error).message || '档期可能存在冲突，请调整后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container max-w-full">
      <div className="page-header">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl bg-white shadow-card border border-rose-50 flex items-center justify-center text-brand-text-muted hover:text-brand-primary hover:bg-rose-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="page-title flex items-center gap-3">
              <UserPlus className="w-8 h-8 text-brand-primary" />
              新增预约登记
            </h1>
            <p className="page-subtitle">
              录入客户信息、选择礼服与时间段，快速创建试穿或租赁预约
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-primary inline-flex items-center gap-2"
          >
            {submitting ? (
              <div className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            {submitting ? '保存中...' : '确认提交'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
        <div className="card p-6 animate-slide-up">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center shadow-sm">
                <User className="w-5 h-5 text-white" />
              </div>
              <h2 className="font-serif text-lg font-semibold text-brand-text">客户信息</h2>
            </div>
            {selectedCustomerId && (
              <span className="badge badge-success">
                <Check className="w-3 h-3" />
                老客户
              </span>
            )}
          </div>

          {matchingCustomers.length > 0 && !selectedCustomerId && (
            <div className="mb-5 p-3 rounded-xl bg-sky-50 border border-sky-100">
              <div className="flex items-center gap-2 text-sm text-sky-700 mb-2 font-medium">
                <Info className="w-4 h-4" />
                检测到匹配的历史客户，点击快速填充：
              </div>
              <div className="space-y-1.5">
                {matchingCustomers.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleSelectCustomer(c)}
                    className="w-full text-left px-3 py-2 rounded-lg bg-white hover:bg-sky-100/60 transition-colors border border-sky-100 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-brand-text">
                        {c.brideName} & {c.groomName}
                      </span>
                      <span className="text-xs text-brand-text-muted ml-2">{c.phone}</span>
                    </div>
                    <span className="text-xs text-sky-600 shrink-0">婚期 {dayjs(c.weddingDate).format('MM-DD')}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-field-label">
                <span className="text-rose-500 mr-0.5">*</span>新娘姓名
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="请输入新娘姓名"
                  className="input-field pl-10"
                  value={customer.brideName}
                  onChange={(e) => {
                    setCustomer((c) => ({ ...c, brideName: e.target.value }));
                    if (selectedCustomerId) setSelectedCustomerId('');
                  }}
                />
              </div>
            </div>
            <div>
              <label className="text-field-label">
                <span className="text-rose-500 mr-0.5">*</span>新郎姓名
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="请输入新郎姓名"
                  className="input-field pl-10"
                  value={customer.groomName}
                  onChange={(e) => {
                    setCustomer((c) => ({ ...c, groomName: e.target.value }));
                    if (selectedCustomerId) setSelectedCustomerId('');
                  }}
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="text-field-label">
                <span className="text-rose-500 mr-0.5">*</span>联系电话
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="tel"
                  placeholder="请输入手机号"
                  className="input-field pl-10"
                  value={customer.phone}
                  onChange={(e) => {
                    setCustomer((c) => ({ ...c, phone: e.target.value }));
                    if (selectedCustomerId) setSelectedCustomerId('');
                  }}
                />
              </div>
            </div>
            <div>
              <label className="text-field-label">
                <CalendarHeart className="w-3.5 h-3.5 inline -mt-0.5 mr-1 text-rose-500" />
                婚期
              </label>
              <input
                type="date"
                className="input-field"
                value={customer.weddingDate}
                onChange={(e) => setCustomer((c) => ({ ...c, weddingDate: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-field-label">联系地址</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="省/市/区/详细地址"
                  className="input-field pl-10"
                  value={customer.address}
                  onChange={(e) => setCustomer((c) => ({ ...c, address: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {customer.weddingDate && startDate && aptType === 'rental' && (
            <div className="mt-5 p-3 rounded-xl bg-gold-50 border border-gold-100 flex items-start gap-2">
              <CalendarHeart className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
              <div className="text-xs text-gold-700">
                婚期 <span className="font-semibold">{dayjs(customer.weddingDate).format('YYYY-MM-DD')}</span>
                {dayjs(startDate).isBefore(dayjs(customer.weddingDate), 'day') ? (
                  <>，建议取衣日 {dayjs(customer.weddingDate).subtract(2, 'day').format('MM-DD')} 前后</>
                ) : dayjs(startDate).isAfter(dayjs(customer.weddingDate), 'day') ? (
                  <span className="text-rose-600">，当前开始日期晚于婚期，请核对</span>
                ) : (
                  <>，当日取衣请提前确认</>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="card p-6 animate-slide-up" style={{ animationDelay: '50ms' }}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gold-gradient flex items-center justify-center shadow-sm">
                <Shirt className="w-5 h-5 text-white" />
              </div>
              <h2 className="font-serif text-lg font-semibold text-brand-text">选择礼服</h2>
              <span className="badge badge-gold ml-1">
                已选 {selectedDresses.length}
                {aptType === 'fitting' && ' / 6'}
                件
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
            <div className="md:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索款式名称"
                  className="input-field pl-10"
                  value={dressStyleFilter}
                  onChange={(e) => setDressStyleFilter(e.target.value)}
                />
              </div>
            </div>
            <div>
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <select
                  className="select-field pl-10"
                  value={dressSizeFilter}
                  onChange={(e) => setDressSizeFilter(e.target.value)}
                >
                  <option value="">全部尺码</option>
                  {availableSizes.map((s) => (
                    <option key={s} value={s}>{s} 码</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[440px] overflow-auto scrollbar-thin pr-1">
            {filteredItems.length === 0 ? (
              <div className="col-span-full py-12 text-center">
                <Shirt className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p className="text-sm text-brand-text-muted">暂无符合条件的礼服</p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const selected = selectedDresses.some((d) => d.item.id === item.id);
                const price = DRESS_PRICE_MAP[item.batch.style] || 1000;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleToggleDress(item)}
                    className={cn(
                      'text-left p-3 rounded-xl border-2 transition-all relative group',
                      selected
                        ? 'border-brand-primary bg-rose-50/50 shadow-card'
                        : 'border-brand-border bg-white hover:border-gold-300 hover:shadow-card',
                    )}
                  >
                    {selected && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-brand-primary flex items-center justify-center shadow-sm">
                        <Check className="w-3 h-3 text-white" />
                      </div>
                    )}
                    <div className={cn(
                      'w-full aspect-[4/3] rounded-lg mb-2 flex items-center justify-center',
                      selected ? 'bg-gradient-to-br from-rose-100 to-gold-100' : 'bg-gradient-to-br from-rose-50 to-gold-50',
                    )}>
                      <Shirt className={cn(
                        'w-10 h-10 transition-transform group-hover:scale-110',
                        selected ? 'text-brand-primary' : 'text-rose-300',
                      )} />
                    </div>
                    <div className="font-medium text-sm text-brand-text truncate">
                      {item.batch.style}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[10px] text-brand-text-muted font-mono truncate flex-1">
                        {item.rfid}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-600 shrink-0">
                        <Ruler className="w-3 h-3" />
                        {item.size}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-brand-text-muted">
                        <Tag className="w-3 h-3 inline -mt-0.5" />
                        {item.batch.batchNo.slice(-6)}
                      </span>
                      <span className="text-sm font-bold text-brand-primary">
                        ¥{price}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {selectedDresses.length > 0 && (
            <div className="mt-5 pt-4 border-t border-rose-50">
              <div className="text-sm font-medium text-brand-text mb-3">已选礼服清单</div>
              <div className="space-y-2">
                {selectedDresses.map((sd) => (
                  <div
                    key={sd.item.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-rose-50/50 border border-rose-100"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center shadow-sm shrink-0">
                      <Shirt className="w-4 h-4 text-brand-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-brand-text truncate">
                        {sd.batch.style}
                      </div>
                      <div className="text-[11px] text-brand-text-muted">
                        {sd.item.rfid} · {sd.item.size}码
                      </div>
                    </div>
                    <span className="text-sm font-bold text-brand-primary shrink-0">¥{sd.price}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveDress(sd.item.id);
                      }}
                      className="w-7 h-7 rounded-lg bg-white flex items-center justify-center text-brand-text-muted hover:bg-rose-100 hover:text-rose-600 transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-rose-100">
                <span className="text-sm text-brand-text-muted">礼服费用合计</span>
                <span className="font-serif text-xl font-bold text-brand-primary">¥{totalPrice.toLocaleString()}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card p-6 animate-slide-up" style={{ animationDelay: '100ms' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-sky-400 flex items-center justify-center shadow-sm">
              <Calendar className="w-5 h-5 text-white" />
            </div>
            <h2 className="font-serif text-lg font-semibold text-brand-text">时间段与其他</h2>
          </div>

          <div className="inline-flex rounded-xl p-1 bg-rose-50/60 border border-rose-100">
            <button
              onClick={() => setAptType('fitting')}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all',
                aptType === 'fitting'
                  ? 'bg-white shadow-card text-amber-600'
                  : 'text-brand-text-muted hover:text-brand-primary hover:bg-white/50',
              )}
            >
              <Sparkles className="w-4 h-4" />
              试穿预约
            </button>
            <button
              onClick={() => setAptType('rental')}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all',
                aptType === 'rental'
                  ? 'bg-white shadow-card text-rose-600'
                  : 'text-brand-text-muted hover:text-brand-primary hover:bg-white/50',
              )}
            >
              <PartyPopper className="w-4 h-4" />
              租赁订单
            </button>
          </div>
        </div>

        {conflicts.length > 0 && (
          <div className="mb-5 space-y-2">
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
              <span className="font-semibold text-rose-700">检测到 {conflicts.length} 处档期冲突</span>
            </div>
            {conflicts.map((cf, idx) => (
              <div
                key={idx} className="p-4 rounded-xl bg-gradient-to-r from-rose-50 to-rose-50/50 border border-rose-200">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-500 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="font-semibold text-brand-text">{cf.style}（{cf.rfid}，{cf.size}码）</span>
                      <span className={cn(
                        'text-[10px] px-1.5 py-0.5 rounded-md font-medium',
                        cf.conflictType === 'occupancy' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                      )}>
                        {cf.conflictType === 'occupancy' ? '已占用' : '已预约'}
                      </span>
                      {cf.appointmentNo && (
                        <span className="text-xs text-brand-text-muted font-mono">#{cf.appointmentNo}</span>
                      )}
                    </div>
                    <div className="text-sm text-brand-text-muted mb-1.5">
                      与 <span className="font-medium text-brand-text">{cf.customerName}</span> 的订单冲突
                    </div>
                    <div className="text-xs text-brand-text-muted mb-2.5">
                      对方档期：{dayjs(cf.startTime).format('YYYY-MM-DD HH:mm')} ~ {dayjs(cf.endTime).format('YYYY-MM-DD HH:mm')}
                      {(() => {
                        const dayDiff = dayjs(cf.overlapEnd).diff(dayjs(cf.overlapStart), 'day');
                        const hourDiff = dayjs(cf.overlapEnd).diff(dayjs(cf.overlapStart), 'hour');
                        return <span className="text-rose-500 mx-1">（重叠 {dayDiff > 0 ? dayDiff + ' 天' : hourDiff + ' 小时'}）</span>;
                      })()}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-white border border-rose-200 text-rose-400">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        我方 {dayjs(cf.overlapStart).format('MM-DD')} ~ {dayjs(cf.overlapEnd).format('MM-DD')} 重叠
                      </div>
                      {cf.appointmentId && (
                        <button
                          onClick={() => {
                            navigate(`/schedule/appointments?highlight=${cf.appointmentId}`);
                          }}
                          className="btn-ghost py-1 px-2.5 text-xs inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          查看冲突订单
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {mergeHints.length > 0 && (
          <div className="mb-5 space-y-2">
            {mergeHints.map((hint, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-gradient-to-r from-gold-50 to-amber-50 border border-gold-200"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gold-gradient flex items-center justify-center shrink-0 shadow-gold">
                    <Link2 className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-brand-text">检测到可合并的相邻档期</span>
                      <span className="badge badge-gold">节省空挡 {hint.gapDays} 天</span>
                    </div>
                    <div className="text-sm text-brand-text-muted mb-2">
                      <span className="font-medium">{hint.style}</span>（{hint.rfid}）：
                      现有客户 <span className="font-medium text-brand-text">{hint.customerName}</span>{' '}
                      {hint.beforeStart}~{hint.beforeEnd}，本次预约 {hint.newStart}~{hint.newEnd}，
                      可合并为 <span className="font-semibold text-brand-primary">{hint.mergedStart}~{hint.mergedEnd}</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-white border border-gold-200">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        现有档期 {hint.beforeStart}~{hint.beforeEnd}
                      </div>
                      <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-white border border-gold-200">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        间隔 {hint.gapDays} 天
                      </div>
                      <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-white border border-gold-200">
                        <span className="w-2 h-2 rounded-full bg-sky-400" />
                        新档期 {hint.newStart}~{hint.newEnd}
                      </div>
                      <ChevronLeft className="w-3 h-3 text-brand-text-muted rotate-180" />
                      <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-brand-primary text-white">
                        <Check className="w-3 h-3" />
                        合并后 {hint.mergedStart}~{hint.mergedEnd}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleMerge(hint)}
                    className="btn-secondary px-4 py-2 text-sm shrink-0"
                  >
                    建议合并
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div>
            <label className="text-field-label">
              <span className="text-rose-500 mr-0.5">*</span>开始日期
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="date"
                className="input-field pl-10"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="text-field-label">开始时间</label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="time"
                className="input-field pl-10"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="text-field-label">
              <span className="text-rose-500 mr-0.5">*</span>结束日期
            </label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="date"
                className="input-field pl-10"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="text-field-label">结束时间</label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="time"
                className="input-field pl-10"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
          </div>
        </div>

        {aptType === 'rental' && startDate && endDate && totalDays > 0 && (
          <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-rose-50 to-gold-50 border border-rose-100">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center">
                  <CalendarHeart className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="font-semibold text-brand-text">租赁周期</div>
                  <div className="text-sm text-brand-text-muted">
                    {dayjs(startDate).format('YYYY-MM-DD')} {startTime} ~{' '}
                    {dayjs(endDate).format('YYYY-MM-DD')} {endTime}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-serif text-3xl font-bold text-brand-primary">
                  {totalDays}
                  <span className="text-base font-normal text-brand-text-muted ml-1">天</span>
                </div>
                <div className="text-xs text-brand-text-muted">
                  共 {totalDays * selectedDresses.length} 件·天
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <label className="text-field-label">
              <DollarSign className="w-3.5 h-3.5 inline -mt-0.5 mr-1 text-gold-600" />
              {aptType === 'fitting' ? '试穿定金' : '押金金额'}（元）
            </label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="number"
                placeholder={`建议 ${recommendedDeposit} 元`}
                className="input-field pl-10 text-lg font-semibold text-brand-primary"
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {[
                aptType === 'fitting' ? 200 : Math.ceil(totalPrice * 0.2),
                aptType === 'fitting' ? 500 : Math.ceil(totalPrice * 0.3),
                aptType === 'fitting' ? 1000 : totalPrice,
              ].filter((v) => v > 0).map((v) => (
                <button
                  key={v}
                  onClick={() => setDeposit(String(v))}
                  className={cn(
                    'px-3 py-1 rounded-lg text-xs font-medium transition-colors border',
                    String(deposit) === String(v)
                      ? 'bg-brand-primary text-white border-brand-primary'
                      : 'bg-white text-brand-text-muted border-brand-border hover:border-gold-300 hover:text-gold-600',
                  )}
                >
                  ¥{v}
                </button>
              ))}
              <span className="text-xs text-brand-text-muted ml-auto">
                建议押金为费用的 20%~30%
              </span>
            </div>
          </div>

          <div>
            <label className="text-field-label">
              <FileText className="w-3.5 h-3.5 inline -mt-0.5 mr-1 text-rose-500" />
              备注
            </label>
            <textarea
              rows={4}
              placeholder="填写特殊要求、礼服修改、取/还衣说明等备注信息..."
              className="input-field resize-none"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-rose-50 flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-6 text-sm flex-wrap">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              <span className="text-brand-text-muted">
                提交后订单状态：
                <span className="badge badge-warning ml-1">已确认</span>
              </span>
            </div>
            <div className="text-brand-text-muted">
              创建时间：<span className="font-medium text-brand-text">{dayjs().format('YYYY-MM-DD HH:mm')}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-brand-text-muted">应付金额</div>
              <div className="font-serif text-2xl font-bold text-brand-primary">
                ¥{Number(deposit || 0).toLocaleString()}
              </div>
            </div>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-primary inline-flex items-center gap-2 px-8 py-3 text-base"
            >
              {submitting ? (
                <div className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
              ) : (
                <Save className="w-5 h-5" />
              )}
              {submitting ? '提交中...' : '确认提交预约'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
