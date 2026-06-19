import { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Package,
  Filter,
} from 'lucide-react';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';

type BatchStatus = '待质检' | '在库' | '部分出库' | '已出库' | '已召回';

interface Batch {
  id: string;
  batchNo: string;
  style: string;
  styleNo: string;
  supplier: string;
  quantity: number;
  expiryDate: string;
  status: BatchStatus;
  inboundDate: string;
}

const mockBatches: Batch[] = [
  {
    id: '1',
    batchNo: 'B20260115001',
    style: '浪漫拖尾婚纱',
    styleNo: 'WS-0821',
    supplier: '苏州云锦婚纱有限公司',
    quantity: 12,
    expiryDate: '2027-06-15',
    status: '在库',
    inboundDate: '2026-01-15',
  },
  {
    id: '2',
    batchNo: 'B20260118002',
    style: '法式缎面礼服',
    styleNo: 'LF-1056',
    supplier: '上海优雅服饰有限公司',
    quantity: 8,
    expiryDate: '2027-01-18',
    status: '部分出库',
    inboundDate: '2026-01-18',
  },
  {
    id: '3',
    batchNo: 'B20260120003',
    style: '中式秀禾服',
    styleNo: 'XS-2001',
    supplier: '苏州锦绣嫁衣坊',
    quantity: 6,
    expiryDate: '2028-01-20',
    status: '待质检',
    inboundDate: '2026-01-20',
  },
  {
    id: '4',
    batchNo: 'B20260105004',
    style: '蕾丝鱼尾婚纱',
    styleNo: 'WS-0789',
    supplier: '广州梦纱婚纱有限公司',
    quantity: 10,
    expiryDate: '2026-12-05',
    status: '已出库',
    inboundDate: '2026-01-05',
  },
  {
    id: '5',
    batchNo: 'B20251220005',
    style: '香槟色晚礼服',
    styleNo: 'LF-0987',
    supplier: '深圳贵族服饰有限公司',
    quantity: 15,
    expiryDate: '2026-11-20',
    status: '已召回',
    inboundDate: '2025-12-20',
  },
  {
    id: '6',
    batchNo: 'B20260110006',
    style: '简约齐地纱',
    styleNo: 'WS-0756',
    supplier: '苏州云锦婚纱有限公司',
    quantity: 20,
    expiryDate: '2027-01-10',
    status: '在库',
    inboundDate: '2026-01-10',
  },
  {
    id: '7',
    batchNo: 'B20260112007',
    style: '复古公主裙',
    styleNo: 'WS-0812',
    supplier: '杭州典雅婚纱厂',
    quantity: 5,
    expiryDate: '2027-01-12',
    status: '在库',
    inboundDate: '2026-01-12',
  },
  {
    id: '8',
    batchNo: 'B20260122008',
    style: '星空晚礼服',
    styleNo: 'LF-1102',
    supplier: '上海优雅服饰有限公司',
    quantity: 9,
    expiryDate: '2028-01-22',
    status: '待质检',
    inboundDate: '2026-01-22',
  },
];

const statusOptions: { value: '' | BatchStatus; label: string }[] = [
  { value: '', label: '全部状态' },
  { value: '待质检', label: '待质检' },
  { value: '在库', label: '在库' },
  { value: '部分出库', label: '部分出库' },
  { value: '已出库', label: '已出库' },
  { value: '已召回', label: '已召回' },
];

function getStatusBadge(status: BatchStatus) {
  const styles: Record<BatchStatus, string> = {
    待质检: 'badge-warning',
    在库: 'badge-success',
    部分出库: 'badge-gold',
    已出库: 'badge-info',
    已召回: 'badge-danger',
  };
  return <span className={styles[status]}>{status}</span>;
}

const pageSizeOptions = [10, 20, 50];

export default function BatchList() {
  const [batchNoSearch, setBatchNoSearch] = useState('');
  const [styleSearch, setStyleSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | BatchStatus>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredBatches = useMemo(() => {
    return mockBatches.filter((batch) => {
      const matchBatchNo = batch.batchNo.toLowerCase().includes(batchNoSearch.toLowerCase());
      const matchStyle =
        batch.style.toLowerCase().includes(styleSearch.toLowerCase()) ||
        batch.styleNo.toLowerCase().includes(styleSearch.toLowerCase());
      const matchStatus = statusFilter === '' || batch.status === statusFilter;
      return matchBatchNo && matchStyle && matchStatus;
    });
  }, [batchNoSearch, styleSearch, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredBatches.length / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedBatches = filteredBatches.slice(startIndex, startIndex + pageSize);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-3">
            <Package className="w-8 h-8 text-brand-primary" />
            礼服批次管理
          </h1>
          <p className="page-subtitle">管理所有礼服批次的入库、质检与库存状态</p>
        </div>
        <Link to="/batch/create" className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          新增入库
        </Link>
      </div>

      <div className="card p-5 mb-6 animate-slide-up">
        <div className="flex items-center gap-2 mb-4 text-brand-primary font-medium">
          <Filter className="w-4 h-4" />
          搜索筛选
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-field-label">批号搜索</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="输入批号如 B20260115001"
                className="input-field pl-10"
                value={batchNoSearch}
                onChange={(e) => {
                  setBatchNoSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>
          <div>
            <label className="text-field-label">款式搜索</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="输入款式名称或款号"
                className="input-field pl-10"
                value={styleSearch}
                onChange={(e) => {
                  setStyleSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>
          <div>
            <label className="text-field-label">状态筛选</label>
            <select
              className="select-field"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as '' | BatchStatus);
                setCurrentPage(1);
              }}
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              className="btn-secondary w-full flex items-center justify-center gap-2"
              onClick={() => {
                setBatchNoSearch('');
                setStyleSearch('');
                setStatusFilter('');
                setCurrentPage(1);
              }}
            >
              重置筛选
            </button>
          </div>
        </div>
      </div>

      <div className="table-container animate-slide-up">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full">
            <thead className="table-header">
              <tr>
                <th className="table-th">批号</th>
                <th className="table-th">款式</th>
                <th className="table-th">供应商</th>
                <th className="table-th">数量</th>
                <th className="table-th">效期</th>
                <th className="table-th">状态</th>
                <th className="table-th">入库时间</th>
                <th className="table-th text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {paginatedBatches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="table-td text-center py-16">
                    <div className="flex flex-col items-center gap-3 text-brand-text-muted">
                      <Package className="w-12 h-12 opacity-30" />
                      <p>暂无匹配的批次记录</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedBatches.map((batch) => {
                  const isExpiringSoon = dayjs(batch.expiryDate).diff(dayjs(), 'month') <= 3;
                  const isExpired = dayjs(batch.expiryDate).isBefore(dayjs());
                  return (
                    <tr key={batch.id} className="table-tr">
                      <td className="table-td font-mono font-medium text-brand-primary">
                        {batch.batchNo}
                      </td>
                      <td className="table-td">
                        <div>
                          <div className="font-medium">{batch.style}</div>
                          <div className="text-xs text-brand-text-muted mt-0.5">
                            {batch.styleNo}
                          </div>
                        </div>
                      </td>
                      <td className="table-td">{batch.supplier}</td>
                      <td className="table-td">
                        <span className="font-semibold text-brand-primary">{batch.quantity}</span>
                        <span className="text-xs text-brand-text-muted ml-1">件</span>
                      </td>
                      <td className="table-td">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={
                              isExpired
                                ? 'text-rose-600'
                                : isExpiringSoon
                                  ? 'text-amber-600'
                                  : ''
                            }
                          >
                            {dayjs(batch.expiryDate).format('YYYY-MM-DD')}
                          </span>
                          {isExpired && <span className="badge-danger ml-1">已过期</span>}
                          {!isExpired && isExpiringSoon && (
                            <span className="badge-warning ml-1">临期</span>
                          )}
                        </div>
                      </td>
                      <td className="table-td">{getStatusBadge(batch.status)}</td>
                      <td className="table-td text-brand-text-muted">
                        {dayjs(batch.inboundDate).format('YYYY-MM-DD HH:mm')}
                      </td>
                      <td className="table-td text-right">
                        <Link
                          to={`/batch/${batch.id}`}
                          className="btn-ghost inline-flex items-center gap-1.5"
                        >
                          <Eye className="w-4 h-4" />
                          查看详情
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 border-t border-rose-50">
          <div className="flex items-center gap-4 text-sm text-brand-text-muted">
            <span>
              共 <span className="font-semibold text-brand-text">{filteredBatches.length}</span>{' '}
              条记录
            </span>
            <div className="flex items-center gap-2">
              <span>每页</span>
              <select
                className="select-field py-1.5 px-3 text-sm min-w-[80px]"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
              >
                {pageSizeOptions.map((size) => (
                  <option key={size} value={size}>
                    {size} 条
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              className="p-2 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              className="p-2 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {getPageNumbers().map((page, idx) =>
              typeof page === 'number' ? (
                <button
                  key={idx}
                  className={`min-w-[36px] h-9 rounded-lg text-sm font-medium transition-all ${
                    currentPage === page
                      ? 'bg-brand-gradient text-white shadow-card'
                      : 'hover:bg-rose-50 text-brand-text-muted'
                  }`}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ) : (
                <span key={idx} className="px-2 text-brand-text-muted">
                  {page}
                </span>
              ),
            )}

            <button
              className="p-2 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              className="p-2 rounded-lg hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
