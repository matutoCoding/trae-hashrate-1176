import { useState, useRef, useCallback } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  PackagePlus,
  Upload,
  X,
  CheckCircle2,
  XCircle,
  FileText,
  ShieldCheck,
  Eye,
  Image as ImageIcon,
  ClipboardList,
  Building2,
  Tag,
  Ruler,
  Calendar,
  FileText as FileTextIcon,
} from 'lucide-react';
import dayjs from 'dayjs';
import { Link, useNavigate } from 'react-router-dom';
import useStore from '@/store/useStore';
import { useToast } from '@/hooks/useToast';
import type { QualityCheckItem } from '../../shared/types';

const sizeOptions = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '定制'];

const supplierOptions = [
  '苏州云锦婚纱有限公司',
  '上海优雅服饰有限公司',
  '苏州锦绣嫁衣坊',
  '广州梦纱婚纱有限公司',
  '深圳贵族服饰有限公司',
  '杭州典雅婚纱厂',
];

interface QualityItem {
  key: string;
  name: string;
  result: 'pass' | 'fail' | '';
  remark: string;
}

interface UploadedImage {
  id: string;
  url: string;
  name: string;
}

const initialQualityItems: QualityItem[] = [
  { key: 'appearance', name: '外观检查', result: '', remark: '' },
  { key: 'size', name: '尺寸检查', result: '', remark: '' },
  { key: 'fabric', name: '面料检查', result: '', remark: '' },
  { key: 'craft', name: '工艺检查', result: '', remark: '' },
  { key: 'hardware', name: '拉链/纽扣', result: '', remark: '' },
];

function generateBatchNo() {
  return `B${dayjs().format('YYYYMMDD')}${String(Math.floor(Math.random() * 900) + 100)}`;
}

export default function BatchCreate() {
  const navigate = useNavigate();
  const { createBatch } = useStore();
  const toast = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);

  const [batchNo, setBatchNo] = useState(generateBatchNo());
  const [style, setStyle] = useState('');
  const [styleNo, setStyleNo] = useState('');
  const [supplier, setSupplier] = useState('');
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [quantity, setQuantity] = useState<number>(0);
  const [inboundDate, setInboundDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [expiryDate, setExpiryDate] = useState(dayjs().add(1, 'year').format('YYYY-MM-DD'));
  const [remark, setRemark] = useState('');

  const [qualityItems, setQualityItems] = useState<QualityItem[]>(initialQualityItems);
  const [passedCount, setPassedCount] = useState<number>(0);
  const [failedCount, setFailedCount] = useState<number>(0);
  const [uploadedImages, setUploadedImages] = useState<UploadedImage[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const handleSizeToggle = (size: string) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size],
    );
  };

  const handleQualityChange = (key: string, field: 'result' | 'remark', value: string) => {
    setQualityItems((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, [field]: value } : item,
      ),
    );
  };

  const handleFiles = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newImages: UploadedImage[] = fileArray.map((file) => ({
      id: Math.random().toString(36).slice(2, 9),
      url: URL.createObjectURL(file),
      name: file.name,
    }));
    setUploadedImages((prev) => [...prev, ...newImages]);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files) {
        handleFiles(e.dataTransfer.files);
      }
    },
    [handleFiles],
  );

  const handleRemoveImage = (id: string) => {
    setUploadedImages((prev) => prev.filter((img) => img.id !== id));
  };

  const isStep1Valid =
    batchNo.trim() !== '' &&
    style.trim() !== '' &&
    styleNo.trim() !== '' &&
    supplier.trim() !== '' &&
    selectedSizes.length > 0 &&
    quantity > 0 &&
    inboundDate.trim() !== '' &&
    expiryDate.trim() !== '';

  const isStep2Valid =
    qualityItems.every((item) => item.result !== '') &&
    passedCount + failedCount === quantity &&
    passedCount >= 0 &&
    failedCount >= 0;

  const steps = [
    {
      step: 1,
      title: '基本信息',
      description: '填写批次与商品信息',
      icon: ClipboardList,
    },
    {
      step: 2,
      title: '质量验收',
      description: '质量检查与图片记录',
      icon: ShieldCheck,
    },
    {
      step: 3,
      title: '确认提交',
      description: '核对数据完成入库',
      icon: Eye,
    },
  ];

  const handleSubmit = async () => {
    if (!batchNo.trim()) {
      toast.error('校验失败', '批号不能为空');
      return;
    }
    if (!style.trim()) {
      toast.error('校验失败', '款式名称不能为空');
      return;
    }
    if (!supplier.trim()) {
      toast.error('校验失败', '请选择供应商');
      return;
    }
    if (!dayjs(expiryDate).isAfter(dayjs(inboundDate))) {
      toast.error('校验失败', '效期必须晚于入库日期');
      return;
    }
    if (passedCount <= 0) {
      toast.error('校验失败', '合格数量必须大于 0');
      return;
    }

    try {
      setSubmitting(true);

      const images = uploadedImages.map((img) => img.url);

      const defectRemarks = qualityItems
        .filter((item) => item.result === 'fail' && item.remark.trim())
        .map((item) => `${item.name}: ${item.remark}`)
        .join('; ');

      const qualityCheckItems: QualityCheckItem[] = [];
      const sizeCycle = [...selectedSizes];
      for (let i = 0; i < passedCount; i++) {
        const size = sizeCycle[i % sizeCycle.length] || sizeCycle[0] || 'M';
        qualityCheckItems.push({
          rfid: '',
          size,
          passed: true,
          defect: undefined,
        });
      }
      for (let i = 0; i < failedCount; i++) {
        const size = sizeCycle[(passedCount + i) % sizeCycle.length] || sizeCycle[0] || 'M';
        qualityCheckItems.push({
          rfid: '',
          size,
          passed: false,
          defect: defectRemarks || undefined,
        });
      }

      const created = await createBatch({
        batchNo,
        style,
        styleCode: styleNo,
        supplier,
        sizes: selectedSizes,
        quantity,
        qualityPassed: passedCount,
        qualityFailed: failedCount,
        expiryDate,
        receivedDate: inboundDate,
        remark,
        images,
        qualityCheckItems,
      });

      if (created) {
        toast.success(
          '批次创建成功',
          `批号 ${created.batchNo} 已入库，共 ${created.qualityPassed} 件合格`,
        );
        navigate('/batches');
      } else {
        toast.error('创建失败', '服务器未返回创建结果');
      }
    } catch (e: any) {
      toast.error('创建失败', e.message || '未知错误');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <Link to="/batches" className="btn-ghost p-2 -ml-2">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="page-title flex items-center gap-3">
              <PackagePlus className="w-8 h-8 text-brand-primary" />
              到货验收入库
            </h1>
          </div>
          <p className="page-subtitle ml-11">按步骤完成批次信息录入、质量检查，确认后入库</p>
        </div>
      </div>

      <div className="card p-6 mb-6 animate-slide-up">
        <div className="flex items-start justify-between relative">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            const isActive = currentStep === s.step;
            const isDone = currentStep > s.step;
            return (
              <div key={s.step} className="flex-1 relative">
                <div className="flex items-start gap-3 relative z-10">
                  <div
                    className={`${
                      isDone
                        ? 'step-done'
                        : isActive
                          ? 'step-active'
                          : 'step-pending'
                    } shrink-0`}
                  >
                    {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <div className="pt-1">
                    <div
                      className={`font-medium text-sm ${
                        isActive || isDone ? 'text-brand-text' : 'text-brand-text-muted'
                      }`}
                    >
                      {s.title}
                    </div>
                    <div className="text-xs text-brand-text-muted mt-0.5 hidden sm:block">
                      {s.description}
                    </div>
                  </div>
                </div>
                {idx < steps.length - 1 && (
                  <div className="absolute top-4 left-12 right-0 h-0.5 -mr-12">
                    <div
                      className={`h-full transition-all duration-500 ${
                        isDone ? 'bg-gold-400' : 'bg-gray-200'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {currentStep === 1 && (
        <div className="card p-6 animate-slide-up">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1 h-6 bg-brand-gradient rounded-full" />
            <h2 className="font-serif text-xl font-semibold text-brand-text">基本信息</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                批号 <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  className="input-field font-mono"
                  value={batchNo}
                  onChange={(e) => setBatchNo(e.target.value)}
                />
                <button
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-brand-primary hover:underline px-2 py-1"
                  onClick={() => setBatchNo(generateBatchNo())}
                >
                  自动生成
                </button>
              </div>
            </div>

            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                供应商 <span className="text-rose-500">*</span>
              </label>
              <select
                className="select-field"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
              >
                <option value="">请选择供应商</option>
                {supplierOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <FileTextIcon className="w-3.5 h-3.5" />
                款式名称 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="如：浪漫拖尾婚纱"
                className="input-field"
                value={style}
                onChange={(e) => setStyle(e.target.value)}
              />
            </div>

            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                款号 <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="如：WS-0821"
                className="input-field font-mono"
                value={styleNo}
                onChange={(e) => setStyleNo(e.target.value)}
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-field-label flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5" />
                尺码 <span className="text-rose-500">*</span>（可多选）
              </label>
              <div className="flex flex-wrap gap-2 mt-1">
                {sizeOptions.map((size) => {
                  const isSelected = selectedSizes.includes(size);
                  return (
                    <button
                      key={size}
                      type="button"
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                        isSelected
                          ? 'bg-brand-gradient text-white border-transparent shadow-card'
                          : 'bg-white text-brand-text-muted border-brand-border hover:border-gold-300 hover:text-brand-primary'
                      }`}
                      onClick={() => handleSizeToggle(size)}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <PackagePlus className="w-3.5 h-3.5" />
                入库数量 <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                placeholder="请输入数量"
                className="input-field"
                value={quantity || ''}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 0;
                  setQuantity(val);
                  setPassedCount(Math.min(passedCount, val));
                  setFailedCount(Math.min(failedCount, Math.max(0, val - passedCount)));
                }}
              />
            </div>

            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                入库日期 <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                className="input-field"
                value={inboundDate}
                onChange={(e) => setInboundDate(e.target.value)}
              />
            </div>

            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                效期 <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                className="input-field"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>

            <div>
              <label className="text-field-label">备注</label>
              <input
                type="text"
                placeholder="选填"
                className="input-field"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-rose-50">
            <Link to="/batches" className="btn-ghost">
              取消
            </Link>
            <button
              className="btn-primary flex items-center gap-2"
              onClick={() => setCurrentStep(2)}
              disabled={!isStep1Valid}
            >
              下一步
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <div className="card p-6 animate-slide-up">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1 h-6 bg-gold-gradient rounded-full" />
            <h2 className="font-serif text-xl font-semibold text-brand-text">质量验收</h2>
          </div>

          <div className="mb-6">
            <h3 className="font-medium text-brand-text mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand-primary" />
              质量检查项
            </h3>
            <div className="overflow-x-auto rounded-xl border border-rose-50">
              <table className="w-full">
                <thead className="table-header">
                  <tr>
                    <th className="table-th w-12">#</th>
                    <th className="table-th">检查项目</th>
                    <th className="table-th w-48">检查结果</th>
                    <th className="table-th">备注说明</th>
                  </tr>
                </thead>
                <tbody>
                  {qualityItems.map((item, idx) => (
                    <tr key={item.key} className="table-tr">
                      <td className="table-td text-brand-text-muted">{idx + 1}</td>
                      <td className="table-td font-medium">{item.name}</td>
                      <td className="table-td">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${
                              item.result === 'pass'
                                ? 'bg-green-50 text-green-700 border-green-200 shadow-sm'
                                : 'bg-white text-brand-text-muted border-brand-border hover:border-green-300'
                            }`}
                            onClick={() => handleQualityChange(item.key, 'result', 'pass')}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            通过
                          </button>
                          <button
                            type="button"
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${
                              item.result === 'fail'
                                ? 'bg-rose-50 text-rose-700 border-rose-200 shadow-sm'
                                : 'bg-white text-brand-text-muted border-brand-border hover:border-rose-300'
                            }`}
                            onClick={() => handleQualityChange(item.key, 'result', 'fail')}
                          >
                            <XCircle className="w-4 h-4" />
                            不通过
                          </button>
                        </div>
                      </td>
                      <td className="table-td">
                        <input
                          type="text"
                          placeholder="选填，说明问题或补充信息"
                          className="input-field py-2 text-sm"
                          value={item.remark}
                          onChange={(e) => handleQualityChange(item.key, 'remark', e.target.value)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                合格数量 <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                max={quantity}
                placeholder="合格数量"
                className="input-field border-green-200 focus:border-green-400 focus:ring-green-200/50"
                value={passedCount || ''}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 0;
                  const newPassed = Math.min(val, quantity);
                  setPassedCount(newPassed);
                  setFailedCount(Math.max(0, quantity - newPassed));
                }}
              />
            </div>
            <div>
              <label className="text-field-label flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5 text-rose-600" />
                不合格数量
              </label>
              <input
                type="number"
                min={0}
                max={quantity}
                placeholder="不合格数量"
                className="input-field border-rose-200 focus:border-rose-400 focus:ring-rose-200/50"
                value={failedCount || ''}
                onChange={(e) => {
                  const val = parseInt(e.target.value) || 0;
                  const newFailed = Math.min(val, quantity);
                  setFailedCount(newFailed);
                  setPassedCount(Math.max(0, quantity - newFailed));
                }}
              />
              {passedCount + failedCount !== quantity && quantity > 0 && (
                <p className="text-xs text-rose-500 mt-1.5">
                  合格数 + 不合格数 应等于入库数量 ({quantity})
                </p>
              )}
            </div>
          </div>

          <div className="mb-2">
            <h3 className="font-medium text-brand-text mb-3 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-brand-primary" />
              验收图片
            </h3>
            <div
              className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
                isDragging
                  ? 'border-brand-primary bg-rose-50/50'
                  : 'border-brand-border hover:border-gold-300 hover:bg-gold-50/30'
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                multiple
                onChange={(e) => e.target.files && handleFiles(e.target.files)}
              />
              <Upload className="w-10 h-10 text-gold-400 mx-auto mb-3" />
              <p className="font-medium text-brand-text mb-1">点击或拖拽图片到此区域上传</p>
              <p className="text-sm text-brand-text-muted">支持 JPG、PNG 格式，可上传多张</p>
            </div>

            {uploadedImages.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 mt-4">
                {uploadedImages.map((img) => (
                  <div
                    key={img.id}
                    className="relative rounded-xl overflow-hidden border border-rose-100 group aspect-square bg-rose-50"
                  >
                    <img
                      src={img.url}
                      alt={img.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all" />
                    <button
                      type="button"
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 text-rose-600 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center shadow-card"
                      onClick={() => handleRemoveImage(img.id)}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-between gap-3 mt-8 pt-6 border-t border-rose-50">
            <button
              className="btn-secondary flex items-center gap-2"
              onClick={() => setCurrentStep(1)}
            >
              <ArrowLeft className="w-4 h-4" />
              上一步
            </button>
            <button
              className="btn-primary flex items-center gap-2"
              onClick={() => setCurrentStep(3)}
              disabled={!isStep2Valid}
            >
              下一步
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <div className="card p-6 animate-slide-up">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-1 h-6 rounded-full" style={{ background: 'linear-gradient(135deg, #C9A961 0%, #EFD186 100%)' }} />
            <h2 className="font-serif text-xl font-semibold text-brand-text">信息确认</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl p-5 border border-rose-100 bg-gradient-to-br from-rose-50/50 to-white">
              <h3 className="font-semibold text-brand-text mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4 text-brand-primary" />
                基本信息
              </h3>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text-muted shrink-0">批号</dt>
                  <dd className="font-mono font-medium text-brand-primary">{batchNo}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text-muted shrink-0">款式</dt>
                  <dd className="font-medium text-brand-text text-right">{style}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text-muted shrink-0">款号</dt>
                  <dd className="font-mono text-brand-text">{styleNo}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text-muted shrink-0">供应商</dt>
                  <dd className="text-brand-text text-right">{supplier}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text-muted shrink-0">尺码</dt>
                  <dd className="text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      {selectedSizes.map((s) => (
                        <span key={s} className="badge-gold">
                          {s}
                        </span>
                      ))}
                    </div>
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text-muted shrink-0">入库数量</dt>
                  <dd className="font-semibold text-brand-primary">{quantity} 件</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text-muted shrink-0">入库日期</dt>
                  <dd className="text-brand-text">{inboundDate}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text-muted shrink-0">效期</dt>
                  <dd className="text-brand-text">{expiryDate}</dd>
                </div>
                {remark && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-brand-text-muted shrink-0">备注</dt>
                    <dd className="text-brand-text text-right">{remark}</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl p-5 border border-rose-100 bg-gradient-to-br from-gold-50/50 to-white">
                <h3 className="font-semibold text-brand-text mb-4 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-accent" />
                  验收结果
                </h3>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="rounded-xl bg-green-50 p-4 text-center border border-green-100">
                    <div className="text-2xl font-bold text-green-600">{passedCount}</div>
                    <div className="text-xs text-green-700 mt-0.5">合格</div>
                  </div>
                  <div className="rounded-xl bg-rose-50 p-4 text-center border border-rose-100">
                    <div className="text-2xl font-bold text-rose-600">{failedCount}</div>
                    <div className="text-xs text-rose-700 mt-0.5">不合格</div>
                  </div>
                </div>
                <div className="space-y-2">
                  {qualityItems.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between py-2 border-b border-rose-50 last:border-0"
                    >
                      <span className="text-sm text-brand-text">{item.name}</span>
                      <span
                        className={`badge ${
                          item.result === 'pass'
                            ? 'badge-success'
                            : item.result === 'fail'
                              ? 'badge-danger'
                              : 'badge-default'
                        }`}
                      >
                        {item.result === 'pass'
                          ? '通过'
                          : item.result === 'fail'
                            ? '不通过'
                            : '未检查'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl p-5 border border-rose-100">
                <h3 className="font-semibold text-brand-text mb-4 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-brand-primary" />
                  验收图片
                </h3>
                {uploadedImages.length === 0 ? (
                  <p className="text-sm text-brand-text-muted text-center py-4">未上传图片</p>
                ) : (
                  <div className="grid grid-cols-5 gap-2">
                    {uploadedImages.slice(0, 5).map((img) => (
                      <div
                        key={img.id}
                        className="aspect-square rounded-lg overflow-hidden bg-rose-50"
                      >
                        <img src={img.url} alt="" className="w-full h-full object-cover" />
                      </div>
                    ))}
                    {uploadedImages.length > 5 && (
                      <div className="aspect-square rounded-lg bg-rose-50 flex items-center justify-center text-sm font-medium text-brand-text-muted">
                        +{uploadedImages.length - 5}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-between gap-3 mt-8 pt-6 border-t border-rose-50">
            <button
              className="btn-secondary flex items-center gap-2"
              onClick={() => setCurrentStep(2)}
            >
              <ArrowLeft className="w-4 h-4" />
              返回修改
            </button>
            <button
              className="btn-primary flex items-center gap-2"
              onClick={handleSubmit}
              disabled={submitting}
            >
              <Check className="w-4 h-4" />
              {submitting ? '提交中...' : '确认入库'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
