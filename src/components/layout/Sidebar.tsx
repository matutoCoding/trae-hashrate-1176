import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Recycle,
  CalendarDays,
  Layers,
  Sparkles,
  ChevronRight,
  PackagePlus,
  SearchCheck,
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  Combine,
  History,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface NavItem {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  group: string;
  subItems?: { to: string; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const navItems: NavItem[] = [
  {
    to: "/",
    icon: LayoutDashboard,
    label: "仪表盘",
    group: "概览",
  },
  {
    to: "/batches",
    icon: Package,
    label: "礼服批次",
    group: "礼服管理",
    subItems: [
      { to: "/batches", label: "批次列表", icon: ClipboardList },
      { to: "/batches/new", label: "到货入库", icon: PackagePlus },
    ],
  },
  {
    to: "/recalls",
    icon: Recycle,
    label: "流向召回",
    group: "礼服管理",
    subItems: [
      { to: "/recalls/search", label: "批号反查", icon: SearchCheck },
      { to: "/recalls/list", label: "召回管理", icon: AlertTriangle },
    ],
  },
  {
    to: "/schedule",
    icon: CalendarDays,
    label: "礼服排期",
    group: "运营管理",
    subItems: [
      { to: "/schedule", label: "档期日历", icon: CalendarClock },
      { to: "/schedule/appointments", label: "预约列表", icon: ClipboardList },
      { to: "/schedule/appointments/new", label: "新增预约", icon: PackagePlus },
    ],
  },
  {
    to: "/occupancy",
    icon: Layers,
    label: "占用管理",
    group: "运营管理",
    subItems: [
      { to: "/occupancy", label: "占用概览", icon: Combine },
      { to: "/occupancy/history", label: "操作历史", icon: History },
    ],
  },
];

const groups = ["概览", "礼服管理", "运营管理"];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    "/batches": true,
    "/recalls": true,
    "/schedule": true,
    "/occupancy": true,
  });
  const location = useLocation();

  const isActive = (to: string) => {
    if (to === "/") return location.pathname === "/";
    return location.pathname.startsWith(to);
  };

  const isSubItemActive = (to: string) => {
    return location.pathname === to || location.pathname.startsWith(to + "/");
  };

  const toggleExpand = (to: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpanded((prev) => ({ ...prev, [to]: !prev[to] }));
  };

  return (
    <aside
      className={cn(
        "h-screen bg-white border-r border-rose-100 flex flex-col transition-all duration-300 sticky top-0 z-30",
        collapsed ? "w-20" : "w-64"
      )}
    >
      <div className="h-16 flex items-center px-4 border-b border-rose-100 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center shadow-card shrink-0">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-serif text-lg font-semibold text-brand-primary leading-tight">
                纱之约
              </span>
              <span className="text-[10px] text-gold-600 tracking-wider">
                WEDDING RENTAL
              </span>
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 scrollbar-thin">
        {groups.map((group) => (
          <div key={group} className="mb-2">
            {!collapsed && (
              <div className="px-4 mb-2 mt-2">
                <span className="text-xs font-semibold text-gold-600 tracking-wider uppercase">
                  {group}
                </span>
              </div>
            )}
            <div className="space-y-0.5 px-2">
              {navItems
                .filter((item) => item.group === group)
                .map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.to);
                  const hasSub = item.subItems && item.subItems.length > 0;
                  const isExpanded = expanded[item.to] ?? true;

                  return (
                    <div key={item.to}>
                      {item.to === "/" || collapsed || !hasSub ? (
                        <NavLink
                          to={item.to}
                          className={cn(
                            "nav-item group relative",
                            active && "nav-item-active"
                          )}
                          title={collapsed ? item.label : undefined}
                        >
                          <Icon
                            className={cn(
                              "w-5 h-5 shrink-0",
                              active
                                ? "text-white"
                                : "text-brand-text-muted group-hover:text-brand-primary"
                            )}
                          />
                          {!collapsed && (
                            <span className="flex-1 truncate">{item.label}</span>
                          )}
                          {!collapsed && active && (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </NavLink>
                      ) : (
                        <div>
                          <div
                            className={cn(
                              "nav-item group relative",
                              active && !isSubItemActiveExact(item.to) && !isAnySubActive(item) && "nav-item-active",
                              isAnySubActive(item) && "bg-rose-50/70"
                            )}
                            onClick={(e) => hasSub && toggleExpand(item.to, e)}
                            role={hasSub ? "button" : undefined}
                          >
                            <Icon
                              className={cn(
                                "w-5 h-5 shrink-0",
                                active
                                  ? "text-brand-primary"
                                  : "text-brand-text-muted group-hover:text-brand-primary"
                              )}
                            />
                            <span
                              className={cn(
                                "flex-1 truncate",
                                active && "text-brand-primary font-medium"
                              )}
                            >
                              {item.label}
                            </span>
                            {hasSub && (
                              <ChevronDown
                                className={cn(
                                  "w-4 h-4 transition-transform duration-200 text-brand-text-muted",
                                  isExpanded && "rotate-180"
                                )}
                              />
                            )}
                          </div>

                          {hasSub && isExpanded && (
                            <div className="ml-3 mt-0.5 mb-1 pl-4 border-l-2 border-rose-100 space-y-0.5">
                              {item.subItems!.map((sub) => {
                                const SubIcon = sub.icon;
                                const subActive = isSubItemActive(sub.to);
                                return (
                                  <NavLink
                                    key={sub.to}
                                    to={sub.to}
                                    className={cn(
                                      "nav-item !py-2 !text-xs group",
                                      subActive &&
                                        "!bg-brand-gradient !text-white !shadow-card"
                                    )}
                                  >
                                    <SubIcon
                                      className={cn(
                                        "w-4 h-4 shrink-0",
                                        subActive
                                          ? "text-white"
                                          : "text-brand-text-muted group-hover:text-brand-primary"
                                      )}
                                    />
                                    <span className="flex-1 truncate">
                                      {sub.label}
                                    </span>
                                  </NavLink>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-rose-100 shrink-0">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center py-2 rounded-xl text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors"
          title={collapsed ? "展开菜单" : "收起菜单"}
        >
          <ChevronRight
            className={cn(
              "w-5 h-5 transition-transform duration-300",
              collapsed ? "rotate-0" : "rotate-180"
            )}
          />
        </button>
      </div>
    </aside>
  );
}

function isSubItemActiveExact(to: string) {
  return false;
}

function isAnySubActive(item: NavItem) {
  if (!item.subItems) return false;
  const path = typeof window !== "undefined" ? window.location.pathname : "";
  return item.subItems.some((s) => path === s.to || path.startsWith(s.to + "/"));
}
