import { useState } from "react";
import {
  Search,
  Package,
  Users,
  AlertTriangle,
  Send,
  X,
  Phone,
  Calendar,
  Tag,
  Sparkles,
  ChevronRight,
  History,
} from "lucide-react";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";

type RecallStatus = "pending" | "notified" | "confirmed" | "returned" | "processed";

interface AffectedOrder {
  id: string;
  coupleName: string;
  phone: string;
  weddingDate: string;
  rentalStart: string;
  rentalEnd: string;
  rfid: string;
  status: RecallStatus;
  orderNo: string;
}

interface BatchInfo {
  batchNo: string;
  dressName: string;
  totalQuantity: number;
  affectedQuantity: number;
  productionDate: string;
  supplier: string;
  issue: string;
}

const mockBatchInfo: BatchInfo = {
  batchNo: "WL2026-0615-A003",
  dressName: "塞纳河畔·抹胸拖尾主纱",
  totalQuantity: 12,
  affectedQuantity: 8,
  productionDate: "2026-06-15",
  supplier: "苏州云锦礼服织造厂",
  issue: "经检测该批次面料存在色牢度不达标问题，可能在穿着过程中掉色",
};

const mockAffectedOrders: AffectedOrder[] = [
  {
    id: "1",
    coupleName: "张明 & 李婷",
    phone: "138****5678",
    weddingDate: "2026-07-18",
    rentalStart: "2026-07-16",
    rentalEnd: "2026-07-20",
    rfid: "RF-20260718-0012",
    status: "pending",
    orderNo: "DD20260520001",
  },
  {
    id: "2",
    coupleName: "王浩 & 陈雪",
    phone: "139****2345",
    weddingDate: "2026-07-25",
    rentalStart: "2026-07-23",
    rentalEnd: "2026-07-27",
    rfid: "RF-20260725-0034",
    status: "notified",
    orderNo: "DD20260518015",
  },
  {
    id: "3",
    coupleName: "刘阳 & 赵悦",
    phone: "137****8901",
    weddingDate: "2026-08-02",
    rentalStart: "2026-07-31",
    rentalEnd: "2026-08-04",
    rfid: "RF-20260802-0056",
    status: "pending",
    orderNo: "DD20260601023",
  },
  {
    id: "4",
    coupleName: "周凯 & 吴思",
    phone: "136****4567",
    weddingDate: "2026-08-08",
    rentalStart: "2026-08-06",
    rentalEnd: "2026-08-10",
    rfid: "RF-20260808-0078",
    status: "confirmed",
    orderNo: "DD20260610045",
  },
  {
    id: "5",
    coupleName: "郑伟 & 孙丽",
    phone: "135****1234",
    weddingDate: "2026-08-15",
    rentalStart: "2026-08-13",
    rentalEnd: "2026-08-17",
    rfid: "RF-20260815-0090",
    status: "pending",
    orderNo: "DD20260615067",
  },
  {
    id: "6",
    coupleName: "黄磊 & 朱琳",
    phone: "134****7890",
    weddingDate: "2026-08-20",
    rentalStart: "2026-08-18",
    rentalEnd: "2026-08-22",
    rfid: "RF-20260820-0112",
    status: "returned",
    orderNo: "DD20260620089",
  },
  {
    id: "7",
    coupleName: "何俊 & 林芳",
    phone: "133****3456",
    weddingDate: "2026-08-28",
    rentalStart: "2026-08-26",
    rentalEnd: "2026-08-30",
    rfid: "RF-20260828-0134",
    status: "pending",
    orderNo: "DD20260625101",
  },
  {
    id: "8",
    coupleName: "马超 & 黄蓉",
    phone: "132****6789",
    weddingDate: "2026-09-05",
    rentalStart: "2026-09-03",
    rentalEnd: "2026-09-07",
    rfid: "RF-20260905-0156",
    status: "pending",
    orderNo: "DD20260630123",
  },
];

const statusConfig: Record<RecallStatus, { label: string; className: string }> = {
  pending: { label: "待通知", className: "badge-default" },
  notified: { label: "已通知", className: "badge-info" },
  confirmed: { label: "已确认", className: "badge-warning" },
  returned: { label: "已收回", className: "badge-success" },
  processed: { label: "已处理", className: "badge-gold" },
};

export default function RecallSearch() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [recallReason, setRecallReason] = useState("");
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSearch = () => {
    if (searchText.trim()) {
      setHasSearched(true);
    }
  };

  const handleSelectAll = () => {
    if (selectedOrders.length === mockAffectedOrders.length) {
      setSelectedOrders([]);
    } else {
      setSelectedOrders(mockAffectedOrders.map((o) => o.id));
    }
  };

  const handleSelectOrder = (id: string) => {
    setSelectedOrders((prev) =>
      prev.includes(id) ? prev.filter((o) => o !== id) : [...prev, id]
    );
  };

  const handleSubmitRecall = () => {
    if (!recallReason.trim()) return;
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setShowModal(false);
      navigate("/recall/list");
    }, 1500);
  };

  return (
    <div className="page-container bg-ivory-gradient min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="page-header">
          <div>
            <h1 className="page-title flex items-center gap-3">
              <Package className="w-8 h-8 text-brand-primary" />
              批号反查召回
            </h1>
            <p className="page-subtitle">
              输入生产批号查询受影响订单，一键发起批量召回
            </p>
          </div>
          <button
            onClick={() => navigate("/recall/list")}
            className="btn-secondary flex items-center gap-2"
          >
            <History className="w-4 h-4" />
            召回记录
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="card p-8 mb-8">
          <div className="relative max-w-3xl mx-auto">
            <div className="relative">
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="请输入生产批号，如：WL2026-0615-A003"
                className="w-full pl-6 pr-16 py-5 text-lg rounded-2xl border-2 border-rose-200 bg-white
                         focus:border-gold-400 focus:ring-4 focus:ring-gold-200/30
                         outline-none transition-all duration-300 placeholder:text-gray-400
                         shadow-card hover:shadow-card-hover"
              />
              <button
                onClick={handleSearch}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-12 h-12 rounded-xl
                         bg-brand-gradient text-white flex items-center justify-center
                         hover:shadow-card-hover hover:scale-105 transition-all duration-200
                         disabled:opacity-50"
                disabled={!searchText.trim()}
              >
                <Search className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              <span className="text-sm text-brand-text-muted">快速搜索：</span>
              {["WL2026-0615-A003", "WL2026-0610-B007", "WL2026-0601-C012"].map(
                (batch) => (
                  <button
                    key={batch}
                    onClick={() => {
                      setSearchText(batch);
                      setHasSearched(true);
                    }}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-rose-50 text-brand-primary
                             hover:bg-rose-100 transition-colors border border-rose-100"
                  >
                    {batch}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {hasSearched && (
          <div className="animate-slide-up space-y-8">
            <div className="card overflow-hidden">
              <div className="bg-gradient-to-r from-rose-500 via-rose-400 to-rose-300 px-6 py-4 text-white">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6" />
                  <span className="font-semibold">批次信息摘要</span>
                </div>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-2">
                  <div className="flex items-start gap-3 mb-2">
                    <Tag className="w-5 h-5 text-brand-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-brand-text-muted">生产批号</div>
                      <div className="font-serif text-xl font-semibold text-brand-text">
                        {mockBatchInfo.batchNo}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-gold-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-xs text-brand-text-muted">款式名称</div>
                      <div className="font-medium text-brand-text">
                        {mockBatchInfo.dressName}
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-brand-text-muted mb-1">生产数量</div>
                  <div className="text-2xl font-bold text-brand-primary">
                    {mockBatchInfo.totalQuantity}
                    <span className="text-sm font-normal text-brand-text-muted ml-1">件</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-brand-text-muted mb-1">
                    受影响数量
                  </div>
                  <div className="text-2xl font-bold text-rose-600 flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    {mockBatchInfo.affectedQuantity}
                    <span className="text-sm font-normal text-brand-text-muted">
                      件/单
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-brand-text-muted mb-1">生产日期</div>
                  <div className="font-medium text-brand-text">
                    {dayjs(mockBatchInfo.productionDate).format("YYYY年MM月DD日")}
                  </div>
                </div>
                <div className="lg:col-span-2">
                  <div className="text-xs text-brand-text-muted mb-1">供应商</div>
                  <div className="font-medium text-brand-text">
                    {mockBatchInfo.supplier}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-brand-text-muted mb-1">发现问题</div>
                  <div className="font-medium text-rose-600 text-sm">
                    {mockBatchInfo.issue}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4">
                <h2 className="font-serif text-xl font-semibold text-brand-text flex items-center gap-2">
                  <Users className="w-5 h-5 text-brand-primary" />
                  受影响订单
                </h2>
                <span className="badge badge-danger">
                  共 {mockAffectedOrders.length} 单
                </span>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={selectedOrders.length === mockAffectedOrders.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-rose-300 text-brand-primary
                             focus:ring-gold-400 cursor-pointer"
                  />
                  全选
                </label>
                <span className="text-sm text-brand-text-muted">
                  已选 {selectedOrders.length} 单
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {mockAffectedOrders.map((order) => {
                const status = statusConfig[order.status];
                const isSelected = selectedOrders.includes(order.id);
                return (
                  <div
                    key={order.id}
                    className={`card-hover p-5 cursor-pointer relative ${
                      isSelected ? "ring-2 ring-brand-primary ring-offset-2" : ""
                    }`}
                    onClick={() => handleSelectOrder(order.id)}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleSelectOrder(order.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-4 right-4 w-4 h-4 rounded border-rose-300 text-brand-primary
                               focus:ring-gold-400 cursor-pointer z-10"
                    />
                    <div className="flex items-start justify-between mb-4 pr-6">
                      <div>
                        <div className="font-serif text-lg font-semibold text-brand-text">
                          {order.coupleName}
                        </div>
                        <div className="text-xs text-brand-text-muted mt-0.5">
                          {order.orderNo}
                        </div>
                      </div>
                      <span className={status.className}>{status.label}</span>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-sm">
                        <Phone className="w-4 h-4 text-brand-primary flex-shrink-0" />
                        <span className="text-brand-text">{order.phone}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Calendar className="w-4 h-4 text-gold-500 flex-shrink-0" />
                        <span className="text-brand-text">
                          婚期：{dayjs(order.weddingDate).format("YYYY-MM-DD")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Calendar className="w-4 h-4 text-brand-text-muted flex-shrink-0" />
                        <span className="text-brand-text-muted">
                          租期：{dayjs(order.rentalStart).format("MM/DD")} ~{" "}
                          {dayjs(order.rentalEnd).format("MM/DD")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-sm pt-2 border-t border-rose-50">
                        <Tag className="w-4 h-4 text-gold-600 flex-shrink-0" />
                        <span className="font-mono text-xs text-gold-700 bg-gold-50 px-2 py-0.5 rounded">
                          {order.rfid}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="sticky bottom-0 pt-6 pb-4">
              <div className="card p-4 flex items-center justify-between flex-wrap gap-4 shadow-card-hover">
                <div className="text-sm text-brand-text-muted">
                  已选择 <span className="font-semibold text-brand-primary">{selectedOrders.length}</span> 个订单待发起召回
                </div>
                <button
                  onClick={() => setShowModal(true)}
                  disabled={selectedOrders.length === 0}
                  className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                  一键发起批量召回
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="card w-full max-w-lg animate-slide-up">
            <div className="flex items-center justify-between p-6 border-b border-rose-50">
              <h3 className="font-serif text-xl font-semibold text-brand-text flex items-center gap-2">
                <Send className="w-5 h-5 text-brand-primary" />
                发起批量召回
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-xl hover:bg-rose-50 text-brand-text-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-field-label">召回批次</label>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-rose-50 text-brand-primary font-medium">
                  {mockBatchInfo.batchNo}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-field-label">召回数量</label>
                </div>
                <div className="px-4 py-2.5 rounded-xl bg-gold-50 text-gold-700 font-medium">
                  {selectedOrders.length} 单 / {selectedOrders.length} 位客户
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-field-label">召回原因 <span className="text-rose-500">*</span></label>
                  <span className="text-xs text-brand-text-muted">
                    {recallReason.length}/500
                  </span>
                </div>
                <textarea
                  value={recallReason}
                  onChange={(e) =>
                    setRecallReason(e.target.value.slice(0, 500))
                  }
                  placeholder="请详细说明召回原因，如：面料色牢度检测不合格、刺绣工艺存在瑕疵等..."
                  rows={5}
                  className="input-field resize-none"
                />
                <p className="mt-2 text-xs text-brand-text-muted">
                  此原因将作为通知内容发送给客户，请务必描述清晰、措辞友好
                </p>
              </div>
            </div>
            <div className="p-6 border-t border-rose-50 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="btn-secondary"
                disabled={isSubmitting}
              >
                取消
              </button>
              <button
                onClick={handleSubmitRecall}
                disabled={!recallReason.trim() || isSubmitting}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    提交中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    确认发起
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
