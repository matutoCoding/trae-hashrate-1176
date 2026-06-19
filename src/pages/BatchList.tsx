import { useState, useMemo, useEffect } from 'react';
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
import useStore from '@/store/useStore';
import type { DressBatch } from '../../shared/types';

type BatchStatus = '待质检' | '在库' | '部分出库' | '已出库' | '已召回';

function mapStatus(status: DressBatch['status']): BatchStatus {
  switch (status) {
    case 'in_stock':
      return '在库';
    case 'partial_rented':
      return '部分出库';
    case 'rented_out':
      return '已出库';
    case 'recalled':
      return '已召回';
    case 'disposed':
      return '已召回';
    default:
      return '在库';
  }
}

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
  const { batches, loadBatches, loading } = useStore();
  const [batchNoSearch, setBatchNoSearch] = useState('');
  const [styleSearch, setStyleSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | BatchStatus>('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  const filteredBatches = useMemo(() => {
    return batches.filter((batch) => {
      const matchBatchNo = batch.batchNo.toLowerCase().includes(batchNoSearch.toLowerCase());
      const matchStyle =
        batch.style.toLowerCase().includes(styleSearch.toLowerCase()) ||
        batch.styleCode.toLowerCase().includes(styleSearch.toLowerCase());
      const batchStatus = mapStatus(batch.status);
      const matchStatus = statusFilter === '' || batchStatus === statusFilter;
      return matchBatchNo && matchStyle && matchStatus;
    });
  }, [batches, batchNoSearch, styleSearch, statusFilter]);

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

  if (loading.batches) {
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
          <Link to="/batches/new" className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            新增入库
          </Link>
        </div>

        <div className="card p-5 mb-6 animate-slide-up">
          <div className="h-8 w-40 bg-rose-50 rounded animate-pulse mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 w-20 bg-rose-50 rounded animate-pulse" />
                <div className="h-10 w-full bg-rose-50 rounded animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        <div className="table-container animate-slide-up">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-header">
                <tr>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <th key={i} className="table-th">
                      <div className="h-4 w-20 bg-rose-50 rounded animate-pulse mx-auto" />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[1, 2, 3, 4, 5].map((i) => (
                  <tr key={i} className="table-tr">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((j) => (
                      <td key={j} className="table-td">
                        <div className="h-4 w-full bg-rose-50 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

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
        <Link to="/batches/new" className="btn-primary flex items-center gap-2">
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
                <th className="table-th">总数</th>
                <th className="table-th">质检结果</th>
                <th className="table-th">效期</th>
                <th className="table-th">状态</th>
                <th className="table-th">入库时间</th>
                <th className="table-th text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {paginatedBatches.length === 0 ? (
                <tr>
                  <td colSpan={9} className="table-td text-center py-16">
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
                  const batchStatus = mapStatus(batch.status);
                  return (
                    <tr key={batch.id} className="table-tr">
                      <td className="table-td font-mono font-medium text-brand-primary">
                        {batch.batchNo}
                      </td>
                      <td className="table-td">
                        <div>
                          <div className="font-medium">{batch.style}</div>
                          <div className="text-xs text-brand-text-muted mt-0.5">
                            {batch.styleCode}
                          </div>
                        </div>
                      </td>
                      <td className="table-td">{batch.supplier}</td>
                      <td className="table-td">
                        <span className="font-semibold text-brand-primary">{batch.quantity}</span>
                        <span className="text-xs text-brand-text-muted ml-1">件</span>
                      </td>
                      <td className="table-td">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-emerald-600 font-medium">合格 {batch.qualityPassed}</span>
                          <span className="text-gray-300">/</span>
                          <span className={batch.qualityFailed > 0 ? 'text-rose-500 font-medium' : 'text-brand-text-muted'}>
                            不合格 {batch.qualityFailed}
                          </span>
                        </div>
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
                      <td className="table-td">{getStatusBadge(batchStatus)}</td>
                      <td className="table-td text-brand-text-muted">
                        {dayjs(batch.receivedDate).format('YYYY-MM-DD HH:mm')}
                      </td>
                      <td className="table-td text-right">
                        <Link
                          to={`/batches/${batch.id}`}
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
