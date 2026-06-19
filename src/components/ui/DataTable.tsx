import { cn } from "@/lib/utils";
import EmptyState from "./EmptyState";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { useState, useMemo } from "react";

export interface Column<T> {
  key: string;
  title: string;
  render?: (row: T, index: number) => React.ReactNode;
  accessor?: keyof T;
  width?: string;
  align?: "left" | "center" | "right";
  sortable?: boolean;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyField?: keyof T | ((row: T) => string);
  emptyTitle?: string;
  emptyDescription?: string;
  emptyType?: "default" | "search" | "data" | "calendar" | "result";
  pagination?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  showPageInfo?: boolean;
  rowClassName?: (row: T, index: number) => string;
  rowAttrs?: (row: T, index: number) => Record<string, string | number>;
  onRowClick?: (row: T, index: number) => void;
  selectable?: boolean;
  selectedKeys?: (string | number)[];
  onSelectionChange?: (keys: (string | number)[]) => void;
  loading?: boolean;
  striped?: boolean;
  hoverable?: boolean;
  className?: string;
  wrapperClassName?: string;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
}

type SortDirection = "asc" | "desc" | null;

export default function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  keyField = "id",
  emptyTitle,
  emptyDescription,
  emptyType = "default",
  pagination = true,
  pageSize: initialPageSize = 10,
  pageSizeOptions = [10, 20, 50, 100],
  showPageInfo = true,
  rowClassName,
  rowAttrs,
  onRowClick,
  selectable = false,
  selectedKeys = [],
  onSelectionChange,
  loading = false,
  striped = true,
  hoverable = true,
  className,
  wrapperClassName,
  headerExtra,
  footer,
}: DataTableProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const [localSelected, setLocalSelected] = useState<(string | number)[]>(selectedKeys);

  const resolvedSelected = onSelectionChange ? selectedKeys : localSelected;

  const getRowKey = (row: T, index: number): string | number => {
    if (typeof keyField === "function") return keyField(row);
    const val = row[keyField as string];
    return (val as string | number) ?? index;
  };

  const sortedData = useMemo(() => {
    if (!sortKey || !sortDirection) return data;
    const sorted = [...data].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (aVal === bVal) return 0;
      const cmp = aVal > bVal ? 1 : -1;
      return sortDirection === "asc" ? cmp : -cmp;
    });
    return sorted;
  }, [data, sortKey, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const pagedData = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, safeCurrentPage, pageSize]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDirection(sortDirection === "asc" ? "desc" : sortDirection === "desc" ? null : "asc");
      if (sortDirection === "desc") setSortKey(null);
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const toggleAllSelected = () => {
    const allKeys = sortedData.map((row, i) => getRowKey(row, i));
    const allSelected = allKeys.every((k) => resolvedSelected.includes(k));
    const newSelected = allSelected ? [] : allKeys;
    if (onSelectionChange) onSelectionChange(newSelected);
    else setLocalSelected(newSelected);
  };

  const toggleRowSelected = (key: string | number) => {
    const newSelected = resolvedSelected.includes(key)
      ? resolvedSelected.filter((k) => k !== key)
      : [...resolvedSelected, key];
    if (onSelectionChange) onSelectionChange(newSelected);
    else setLocalSelected(newSelected);
  };

  const changePage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const alignClass = (align?: string) =>
    align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left";

  const isEmpty = !loading && sortedData.length === 0;
  const allSelected = sortedData.length > 0 && sortedData.every((row, i) => resolvedSelected.includes(getRowKey(row, i)));

  return (
    <div className={cn("table-container", wrapperClassName)}>
      {headerExtra && (
        <div className="px-5 py-4 border-b border-rose-50 flex items-center justify-between gap-4 flex-wrap">
          {headerExtra}
        </div>
      )}

      <div className={cn("overflow-x-auto scrollbar-thin", className)}>
        <table className="w-full border-collapse">
          <thead className="table-header">
            <tr>
              {selectable && (
                <th className="table-th w-10">
                  <label className="inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-gold-300 text-brand-primary focus:ring-gold-400/50"
                      checked={allSelected}
                      onChange={toggleAllSelected}
                    />
                  </label>
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "table-th",
                    alignClass(col.align),
                    col.headerClassName
                  )}
                  style={{ width: col.width }}
                >
                  {col.sortable ? (
                    <button
                      onClick={() => handleSort(col.key)}
                      className={cn(
                        "inline-flex items-center gap-1.5 -ml-1 hover:text-brand-primary transition-colors",
                        sortKey === col.key && "text-brand-primary"
                      )}
                    >
                      {col.title}
                      {sortKey === col.key ? (
                        sortDirection === "asc" ? (
                          <ArrowUp className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 opacity-50" />
                      )}
                    </button>
                  ) : (
                    col.title
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="py-16"
                >
                  <div className="flex flex-col items-center justify-center gap-3">
                    <div className="w-10 h-10 rounded-full border-2 border-rose-200 border-t-brand-primary animate-spin" />
                    <span className="text-sm text-brand-text-muted">加载中...</span>
                  </div>
                </td>
              </tr>
            )}

            {isEmpty && !loading && (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="p-0"
                >
                  <EmptyState
                    type={emptyType}
                    title={emptyTitle}
                    description={emptyDescription}
                  />
                </td>
              </tr>
            )}

            {!loading &&
              pagedData.map((row, pageIndex) => {
                const globalIndex = (safeCurrentPage - 1) * pageSize + pageIndex;
                const key = getRowKey(row, globalIndex);
                const isSelected = resolvedSelected.includes(key);
                const attrs = rowAttrs?.(row, globalIndex) ?? {};
                return (
                  <tr
                    key={key}
                    className={cn(
                      "table-tr",
                      striped && globalIndex % 2 === 1 && "bg-rose-50/20",
                      hoverable && onRowClick && "cursor-pointer",
                      isSelected && "bg-gold-50/50 hover:bg-gold-50",
                      rowClassName?.(row, globalIndex)
                    )}
                    {...attrs}
                    onClick={() => onRowClick?.(row, globalIndex)}
                  >
                    {selectable && (
                      <td className="table-td w-10" onClick={(e) => e.stopPropagation()}>
                        <label className="inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-gold-300 text-brand-primary focus:ring-gold-400/50"
                            checked={isSelected}
                            onChange={() => toggleRowSelected(key)}
                          />
                        </label>
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "table-td",
                          alignClass(col.align),
                          col.className
                        )}
                      >
                        {col.render
                          ? col.render(row, globalIndex)
                          : col.accessor
                          ? (row[col.accessor as string] as React.ReactNode)
                          : (row[col.key] as React.ReactNode)}
                      </td>
                    ))}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {pagination && !isEmpty && (
        <div className="px-5 py-4 border-t border-rose-50 flex flex-wrap items-center justify-between gap-4 bg-rose-50/20">
          {showPageInfo && (
            <div className="text-sm text-brand-text-muted">
              共 <span className="font-semibold text-brand-text">{sortedData.length}</span> 条，
              第 <span className="font-semibold text-brand-text">{safeCurrentPage}</span> / {totalPages} 页
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            {pageSizeOptions.length > 0 && (
              <div className="flex items-center gap-2 mr-2">
                <span className="text-sm text-brand-text-muted">每页</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="select-field w-auto py-1.5 text-sm"
                >
                  {pageSizeOptions.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1">
              <button
                onClick={() => changePage(1)}
                disabled={safeCurrentPage === 1}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-white hover:text-brand-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => changePage(safeCurrentPage - 1)}
                disabled={safeCurrentPage === 1}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-white hover:text-brand-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1 mx-2">
                {getPageNumbers(safeCurrentPage, totalPages).map((page, i) =>
                  page === "..." ? (
                    <span
                      key={`ellipsis-${i}`}
                      className="w-8 h-8 flex items-center justify-center text-brand-text-muted"
                    >
                      ...
                    </span>
                  ) : (
                    <button
                      key={page}
                      onClick={() => changePage(page as number)}
                      className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center text-sm font-medium transition-colors",
                        page === safeCurrentPage
                          ? "bg-brand-gradient text-white shadow-card"
                          : "text-brand-text-muted hover:bg-white hover:text-brand-primary"
                      )}
                    >
                      {page}
                    </button>
                  )
                )}
              </div>

              <button
                onClick={() => changePage(safeCurrentPage + 1)}
                disabled={safeCurrentPage === totalPages}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-white hover:text-brand-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => changePage(totalPages)}
                disabled={safeCurrentPage === totalPages}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-brand-text-muted hover:bg-white hover:text-brand-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {footer && (
        <div className="px-5 py-4 border-t border-rose-50">
          {footer}
        </div>
      )}
    </div>
  );
}

function getPageNumbers(current: number, total: number): (number | "...")[] {
  const pages: (number | "...")[] = [];
  const delta = 2;
  const range: number[] = [];

  for (
    let i = Math.max(2, current - delta);
    i <= Math.min(total - 1, current + delta);
    i++
  ) {
    range.push(i);
  }

  pages.push(1);
  if (current - delta > 2) pages.push("...");
  pages.push(...range);
  if (current + delta < total - 1) pages.push("...");
  if (total > 1) pages.push(total);

  return pages;
}
