import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  Search,
  ChevronRight,
  Home,
  User,
  LogOut,
  Settings,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const routeTitles: Record<string, { title: string; parent?: { title: string; path: string } }> = {
  "/": { title: "仪表盘" },
  "/batches": { title: "礼服批次", parent: { title: "礼服管理", path: "/batches" } },
  "/recall": { title: "流向召回", parent: { title: "礼服管理", path: "/batches" } },
  "/schedule": { title: "礼服排期", parent: { title: "运营管理", path: "/schedule" } },
  "/occupation": { title: "占用管理", parent: { title: "运营管理", path: "/schedule" } },
};

function getBreadcrumbs(pathname: string) {
  const crumbs: { label: string; path?: string }[] = [{ label: "首页", path: "/" }];
  const routeInfo = routeTitles[pathname];
  if (routeInfo?.parent) {
    crumbs.push({ label: routeInfo.parent.title, path: routeInfo.parent.path });
  }
  if (routeInfo && pathname !== "/") {
    crumbs.push({ label: routeInfo.title });
  }
  return crumbs;
}

export default function Header() {
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const breadcrumbs = getBreadcrumbs(location.pathname);
  const currentTitle = routeTitles[location.pathname]?.title || "页面";

  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-rose-100 px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-4">
        <nav className="flex items-center gap-1 text-sm">
          {breadcrumbs.map((crumb, index) => (
            <div key={index} className="flex items-center gap-1">
              {index > 0 && (
                <ChevronRight className="w-4 h-4 text-gold-400 shrink-0" />
              )}
              {crumb.path ? (
                <Link
                  to={crumb.path}
                  className={cn(
                    "flex items-center gap-1.5 transition-colors",
                    index === breadcrumbs.length - 1
                      ? "text-brand-primary font-medium"
                      : "text-brand-text-muted hover:text-brand-primary"
                  )}
                >
                  {index === 0 && <Home className="w-3.5 h-3.5" />}
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-brand-primary font-medium">
                  {crumb.label}
                </span>
              )}
            </div>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="搜索礼服、订单..."
            className="pl-9 pr-4 py-2 rounded-xl bg-rose-50/50 border border-transparent focus:border-gold-300 focus:bg-white outline-none text-sm w-64 transition-all placeholder:text-gray-400"
          />
        </div>

        <button className="relative w-10 h-10 rounded-xl flex items-center justify-center text-brand-text-muted hover:bg-rose-50 hover:text-brand-primary transition-colors">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full" />
        </button>

        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl hover:bg-rose-50 transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-brand-gradient flex items-center justify-center shadow-card">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-sm font-medium text-brand-text">林婉清</div>
              <div className="text-[11px] text-brand-text-muted">运营主管</div>
            </div>
          </button>

          {showUserMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowUserMenu(false)}
              />
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-card-hover border border-rose-100 py-2 z-20 animate-fade-in">
                <button className="w-full px-4 py-2.5 flex items-center gap-3 text-sm text-brand-text hover:bg-rose-50 transition-colors">
                  <Settings className="w-4 h-4" />
                  个人设置
                </button>
                <div className="h-px bg-rose-50 my-1" />
                <button className="w-full px-4 py-2.5 flex items-center gap-3 text-sm text-rose-600 hover:bg-rose-50 transition-colors">
                  <LogOut className="w-4 h-4" />
                  退出登录
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
