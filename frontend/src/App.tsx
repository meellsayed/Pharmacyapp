import { useEffect, useRef, useState } from "react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "./store/authStore";
import { usePosStore, type PosItem } from "./store/posStore";
import api from "./api/axios";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutDashboard,
  LogOut,
  MoonStar,
  Package,
  Plus,
  Printer,
  RefreshCcw,
  Search,
  Settings,
  Shield,
  ShoppingCart,
  SunMedium,
  Trash2,
  Truck,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type Section = "dashboard" | "inventory" | "sales" | "pos" | "purchases" | "reports" | "users" | "admin" | "settings" | "login";
type Theme = "light" | "dark";
type DiscountMode = "percent" | "fixed";

type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  message?: string;
};

type AuthUser = {
  id: number;
  username: string;
  role: "admin" | "cashier";
  is_active?: boolean;
};

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

type DashboardStats = {
  todayRevenue: number;
  salesCount: number;
  lowStockAlerts: number;
  expiringSoon: number;
  totalMedicines: number;
  weeklyChart: Array<{ date: string; amount: number | string }>;
};

type Medicine = {
  id: number;
  name: string;
  barcode: string | null;
  category_id: number | null;
  category_name?: string | null;
  supplier_id: number | null;
  supplier_name?: string | null;
  buy_price: number | string;
  sell_price: number | string;
  quantity: number;
  min_quantity: number;
  expiry_date: string | null;
};

type Category = {
  id: number;
  name: string;
  description?: string | null;
};

type Supplier = {
  id: number;
  name: string;
  phone?: string | null;
  address?: string | null;
  notes?: string | null;
};

type User = {
  id: number;
  username: string;
  role: "admin" | "cashier";
  is_active: boolean;
  created_at?: string;
};

type Purchase = {
  id: number;
  supplier_name?: string;
  total_amount: number | string;
  created_at: string;
  notes?: string | null;
};

type SaleSummary = {
  id: number;
  cashier_name?: string;
  total_amount: number | string;
  discount: number | string;
  payment_method: "cash" | "card";
  created_at: string;
};

type SaleDetail = SaleSummary & {
  items: Array<{
    id?: number;
    medicine_name: string;
    medicine_barcode: string | null;
    quantity: number;
    price_at_sale: number | string;
  }>;
};

type ReportTopMedicine = {
  id: number;
  name: string;
  barcode: string | null;
  sold_quantity: number | string;
  revenue: number | string;
};

type ReportMedicine = Medicine;

type ToastState = {
  type: "success" | "error" | "info";
  message: string;
};

type MedicineDraft = {
  name: string;
  barcode: string;
  category_id: string;
  supplier_id: string;
  buy_price: string;
  sell_price: string;
  quantity: string;
  min_quantity: string;
  expiry_date: string;
};

type UserDraft = {
  username: string;
  password: string;
  role: "admin" | "cashier";
};

type PurchaseRow = {
  medicine_id: string;
  quantity: string;
  buy_price: string;
};

const moneyFormatter = new Intl.NumberFormat("ar-EG", {
  style: "currency",
  currency: "EGP",
  maximumFractionDigits: 2,
});

function fetchData<T>(url: string) {
  return api.get<ApiEnvelope<T>>(url).then((response) => response.data.data);
}

async function downloadFile(url: string, filename: string) {
  const response = await api.get(url, { responseType: "blob" });
  const contentType = String(response.headers["content-type"] || "application/octet-stream");
  const blob = new Blob([response.data], { type: contentType });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

function useDebouncedValue<T>(value: T, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedValue(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

function parseSection(pathname: string): Section {
  const value = pathname.replace(/^\/+/, "");
  const allowed: Section[] = ["dashboard", "inventory", "sales", "pos", "purchases", "reports", "users", "admin", "settings", "login"];
  return allowed.includes(value as Section) ? (value as Section) : "dashboard";
}

function formatMoney(value: number | string) {
  return moneyFormatter.format(Number(value) || 0);
}

function formatDate(value?: string | null) {
  if (!value) return "غير محدد";
  return new Date(value).toLocaleDateString("ar-EG");
}

function Modal({
  title,
  open,
  onClose,
  children,
  footer,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal-card" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header">
          <div>
            <p className="eyebrow">إدارة</p>
            <h3>{title}</h3>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) { 
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`input ${props.className ?? ""}`.trim()} />;
}

function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`input ${props.className ?? ""}`.trim()} />;
}

function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`input ${props.className ?? ""}`.trim()} />;
}

function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  return (
    <button {...props} className={`button button--${variant} ${className}`.trim()}>
      {children}
    </button>
  );
}

function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" | "info" }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

function Card({
  title,
  subtitle,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <p className="eyebrow">Pharmacy</p>
          <h2>{title}</h2>
          {subtitle ? <p className="muted">{subtitle}</p> : null}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

function StatCard({
  title,
  value,
  icon,
  tone = "blue",
  delta,
}: {
  title: string;
  value: string;
  icon: ReactNode;
  tone?: "blue" | "emerald" | "amber" | "rose";
  delta?: string;
}) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__icon">{icon}</div>
      <div className="stat-card__content">
        <p>{title}</p>
        <strong>{value}</strong>
        {delta ? <span>{delta}</span> : null}
      </div>
    </div>
  );
}

function TopBar({
  alertsCount,
  onToggleTheme,
  darkMode,
  onToggleAlerts,
  showAlerts,
  user,
  onLogout,
}: {
  alertsCount: number;
  onToggleTheme: () => void;
  darkMode: boolean;
  onToggleAlerts: () => void;
  showAlerts: boolean;
  user: AuthUser | null;
  onLogout: () => void;
}) {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">نظام إدارة الصيدلية</p>
        <h1>لوحة تشغيل متصلة بالمخزون والمبيعات</h1>
      </div>
      <div className="topbar__actions">
        <button type="button" className="chip chip--ghost" onClick={onToggleTheme}>
          {darkMode ? <SunMedium size={16} /> : <MoonStar size={16} />}
          <span>{darkMode ? "وضع فاتح" : "وضع داكن"}</span>
        </button>
        <button type="button" className="chip" onClick={onToggleAlerts}>
          <AlertTriangle size={16} />
          <span>التنبيهات</span>
          <Badge tone={alertsCount > 0 ? "warning" : "success"}>{alertsCount}</Badge>
        </button>
        <div className="user-pill">
          <Users size={16} />
          <span>{user?.username ?? "مستخدم"}</span>
          <Badge tone={user?.role === "admin" ? "info" : "neutral"}>{user?.role === "admin" ? "Admin" : "Cashier"}</Badge>
        </div>
        <Button variant="secondary" onClick={onLogout}>
          <LogOut size={16} />
          <span>خروج</span>
        </Button>
      </div>
      {showAlerts ? <div className="topbar__placeholder" /> : null}
    </header>
  );
}

function LoginScreen({ onLogin }: { onLogin: (user: AuthUser, accessToken: string, refreshToken: string) => void }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post<ApiEnvelope<LoginResponse>>("/auth/login", { username, password });
      return response.data.data;
    },
    onSuccess: (data) => {
      onLogin(data.user, data.accessToken, data.refreshToken);
    },
    onError: (loginError) => {
      setError(loginError instanceof Error ? loginError.message : "فشل تسجيل الدخول");
    },
  });

  return (
    <div className="login-screen">
      <div className="login-screen__art">
        <div className="login-glow login-glow--one" />
        <div className="login-glow login-glow--two" />
        <div className="login-card">
          <p className="eyebrow">Pharmacy Management System</p>
          <h1>واجهة تشغيل عربية واضحة وسريعة للصيدلية</h1>
          <p className="muted">
            Login / Inventory / POS / Reports في شاشة واحدة منظمة، مع RTL حقيقي وحالة داكنة.
          </p>
          <div className="login-mini-grid">
            <div>
              <strong>JWT</strong>
              <span>Refresh تلقائي</span>
            </div>
            <div>
              <strong>POS</strong>
              <span>بحث بالباركود</span>
            </div>
            <div>
              <strong>Reports</strong>
              <span>Dashboards & export</span>
            </div>
          </div>
        </div>
      </div>

      <form
        className="login-form card"
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          loginMutation.mutate();
        }}
      >
        <div>
          <p className="eyebrow">تسجيل الدخول</p>
          <h2>ادخل بحساب الإدارة أو الكاشير</h2>
          <p className="muted">البيانات الافتراضية: `admin / admin123`.</p>
        </div>
        <Field label="اسم المستخدم">
          <Input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="admin" autoComplete="username" />
        </Field>
        <Field label="كلمة المرور">
          <Input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="••••••••" autoComplete="current-password" />
        </Field>
        {error ? <div className="alert alert--danger">{error}</div> : null}
        <Button type="submit" disabled={loginMutation.isPending}>
          {loginMutation.isPending ? <RefreshCcw size={16} className="spin" /> : <Shield size={16} />}
          <span>{loginMutation.isPending ? "جاري الدخول..." : "دخول للنظام"}</span>
        </Button>
      </form>
    </div>
  );
}

function Sidebar({
  section,
  onNavigate,
  isAdmin,
}: {
  section: Section;
  onNavigate: (section: Section) => void;
  isAdmin: boolean;
}) {
  const items: Array<{ key: Section; label: string; icon: ReactNode; adminOnly?: boolean }> = [
    { key: "dashboard", label: "لوحة القيادة", icon: <LayoutDashboard size={18} />, adminOnly: true },
    { key: "inventory", label: "المخزون", icon: <Warehouse size={18} /> },
    { key: "sales", label: "المبيعات", icon: <BarChart3 size={18} /> },
    { key: "pos", label: "نقطة البيع", icon: <ShoppingCart size={18} /> },
    { key: "purchases", label: "المشتريات", icon: <Truck size={18} />, adminOnly: true },
    { key: "reports", label: "التقارير", icon: <BarChart3 size={18} />, adminOnly: true },
    { key: "users", label: "المستخدمون", icon: <Users size={18} />, adminOnly: true },
    { key: "admin", label: "التصنيفات والموردون", icon: <Building2 size={18} />, adminOnly: true },
    { key: "settings", label: "الإعدادات", icon: <Settings size={18} /> },
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand__mark">
          <Package size={20} />
        </div>
        <div>
          <strong>Pharmacy OS</strong>
          <span>RTL / Admin / POS</span>
        </div>
      </div>

      <nav className="sidebar__nav">
        {items
          .filter((item) => !item.adminOnly || isAdmin)
          .map((item) => (
            <button
              key={item.key}
              type="button"
              className={`sidebar__item ${section === item.key ? "sidebar__item--active" : ""}`}
              onClick={() => onNavigate(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
              {section === item.key ? <ChevronLeft size={16} /> : null}
            </button>
          ))}
      </nav>

      <div className="sidebar__footer">
        
        <div className="sidebar__status">
          <CheckCircle2 size={16} />
          <span>Connected</span>
          <span>v1.0.0</span>
        </div>
      </div>
    </aside>
  );
}

function AlertsPanel({
  lowStock,
  expiringSoon,
}: {
  lowStock: Medicine[];
  expiringSoon: Medicine[];
}) {
  return (
    <div className="alerts-panel card">
      <div className="card-head">
        <div>
          <p className="eyebrow">Alerts</p>
          <h2>المخزون الحرج</h2>
        </div>
      </div>
      <div className="alerts-list">
        <div>
          <h3>Low stock</h3>
          {lowStock.length === 0 ? <p className="muted">لا يوجد أصناف منخفضة حالياً.</p> : null}
          {lowStock.map((medicine) => (
            <div className="alert-row" key={medicine.id}>
              <span>{medicine.name}</span>
              <Badge tone="danger">{medicine.quantity}</Badge>
            </div>
          ))}
        </div>
        <div>
          <h3>Expiring soon</h3>
          {expiringSoon.length === 0 ? <p className="muted">لا يوجد أصناف منتهية خلال 30 يوم.</p> : null}
          {expiringSoon.map((medicine) => (
            <div className="alert-row" key={medicine.id}>
              <span>{medicine.name}</span>
              <Badge tone="warning">{formatDate(medicine.expiry_date)}</Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DashboardView({ notify }: { notify: (toast: ToastState | null) => void }) {
  const dashboardQuery = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => fetchData<DashboardStats>("/reports/dashboard"),
  });

  const topMedicinesQuery = useQuery({
    queryKey: ["top-medicines"],
    queryFn: () => fetchData<ReportTopMedicine[]>("/reports/top-medicines?limit=8"),
  });

  const lowStockQuery = useQuery({
    queryKey: ["low-stock"],
    queryFn: () => fetchData<Medicine[]>("/reports/low-stock"),
  });

  useEffect(() => {
    if (dashboardQuery.isError) {
      notify({ type: "error", message: "تعذر تحميل لوحة القيادة" });
    }
  }, [dashboardQuery.isError, notify]);

  const chartData = dashboardQuery.data?.weeklyChart.map((entry) => ({
    date: new Date(entry.date).toLocaleDateString("ar-EG", { weekday: "short" }),
    amount: Number(entry.amount) || 0,
  })) ?? [];

  const topMedicines = topMedicinesQuery.data ?? [];
  const lowStock = lowStockQuery.data ?? [];

  return (
    <div className="page-stack">
      <div className="hero-grid">
        <StatCard title="مبيعات اليوم" value={dashboardQuery.data ? formatMoney(dashboardQuery.data.todayRevenue) : "—"} icon={<BarChart3 size={18} />} tone="blue" />
        <StatCard title="فواتير اليوم" value={dashboardQuery.data ? String(dashboardQuery.data.salesCount) : "—"} icon={<ShoppingCart size={18} />} tone="emerald" />
        <StatCard title="تنبيهات المخزون" value={dashboardQuery.data ? String(dashboardQuery.data.lowStockAlerts) : "—"} icon={<AlertTriangle size={18} />} tone="rose" />
        <StatCard title="أصناف منتهية قريباً" value={dashboardQuery.data ? String(dashboardQuery.data.expiringSoon) : "—"} icon={<Clock3 size={18} />} tone="amber" />
      </div>

      <div className="content-grid content-grid--dashboard">
        <Card title="اتجاه الإيراد" subtitle="آخر 7 أيام">
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="date" />
                <YAxis tickFormatter={(value) => `${value}`} />
                <Tooltip formatter={(value) => formatMoney(Number(value))} />
                <Line type="monotone" dataKey="amount" stroke="var(--accent)" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <AlertsPanel lowStock={lowStock} expiringSoon={[]} />
      </div>

      <div className="content-grid content-grid--dashboard">
        <Card title="أفضل 8 أصناف مبيعاً" subtitle="Based on units sold">
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topMedicines}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => String(value)} />
                <Bar dataKey="sold_quantity" fill="var(--accent)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="ملخص سريع" subtitle="Status cards">
          <div className="summary-stack">
            <div className="summary-row">
              <span>إجمالي المخزون</span>
              <strong>{dashboardQuery.data?.totalMedicines ?? "—"}</strong>
            </div>
            <div className="summary-row">
              <span>الأصناف منخفضة</span>
              <strong>{dashboardQuery.data?.lowStockAlerts ?? "—"}</strong>
            </div>
            <div className="summary-row">
              <span>التنبيهات</span>
              <strong>{dashboardQuery.data?.expiringSoon ?? "—"}</strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function InventoryView({
  notify,
}: {
  notify: (toast: ToastState | null) => void;
}) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [form, setForm] = useState<MedicineDraft>({
    name: "",
    barcode: "",
    category_id: "",
    supplier_id: "",
    buy_price: "",
    sell_price: "",
    quantity: "0",
    min_quantity: "5",
    expiry_date: "",
  });

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: () => fetchData<Category[]>("/entities/categories"),
  });

  const suppliersQuery = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => fetchData<Supplier[]>("/entities/suppliers"),
  });

  const medicinesQuery = useQuery({
    queryKey: ["medicines", debouncedSearch, page],
    queryFn: () =>
      fetchData<{ medicines: Medicine[]; pagination: { total: number; page: number; limit: number } }>(
        `/medicines?q=${encodeURIComponent(debouncedSearch)}&page=${page}&limit=8`,
      ),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name,
        barcode: form.barcode.trim() || null,
        category_id: form.category_id ? Number(form.category_id) : null,
        supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
        buy_price: Number(form.buy_price),
        sell_price: Number(form.sell_price),
        quantity: Number(form.quantity),
        min_quantity: Number(form.min_quantity),
        expiry_date: form.expiry_date || null,
      };

      if (editingMedicine) {
        return api.put<ApiEnvelope<Medicine>>(`/medicines/${editingMedicine.id}`, payload);
      }
      return api.post<ApiEnvelope<Medicine>>("/medicines", payload);
    },
    onSuccess: async () => {
      notify({ type: "success", message: editingMedicine ? "تم تحديث الدواء" : "تم إضافة الدواء" });
      setModalOpen(false);
      setEditingMedicine(null);
      setForm({
        name: "",
        barcode: "",
        category_id: "",
        supplier_id: "",
        buy_price: "",
        sell_price: "",
        quantity: "0",
        min_quantity: "5",
        expiry_date: "",
      });
      await queryClient.invalidateQueries({ queryKey: ["medicines"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["low-stock"] });
    },
    onError: () => notify({ type: "error", message: "فشل حفظ الدواء" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => api.delete<ApiEnvelope<unknown>>(`/medicines/${id}`),
    onSuccess: async () => {
      notify({ type: "success", message: "تم حذف الدواء" });
      await queryClient.invalidateQueries({ queryKey: ["medicines"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["low-stock"] });
    },
  });

  const medicines = medicinesQuery.data?.medicines ?? [];
  const pagination = medicinesQuery.data?.pagination;

  return (
    <div className="page-stack">
      <Card
        title="المخزون"
        subtitle="بحث، تعديل، حذف، وإضافة جديدة"
        action={
          <Button
            onClick={() => {
              setEditingMedicine(null);
              setForm({
                name: "",
                barcode: "",
                category_id: "",
                supplier_id: "",
                buy_price: "",
                sell_price: "",
                quantity: "0",
                min_quantity: "5",
                expiry_date: "",
              });
              setModalOpen(true);
            }}
          >
            <Plus size={16} />
            <span>دواء جديد</span>
          </Button>
        }
      >
        <div className="toolbar">
          <label className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
              placeholder="البحث بالاسم أو الباركود"
            />
          </label>
          <div className="toolbar__meta">
            <Badge tone="info">{medicines.length} عنصر</Badge>
            <Badge tone="neutral">Page {pagination?.page ?? 1}</Badge>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>الدواء</th>
                <th>التصنيف</th>
                <th>المورد</th>
                <th>سعر البيع</th>
                <th>الكمية</th>
                <th>الانتهاء</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {medicines.map((medicine) => (
                <tr key={medicine.id}>
                  <td>
                    <strong>{medicine.name}</strong>
                    <div className="muted mono">{medicine.barcode || "بدون باركود"}</div>
                  </td>
                  <td>{medicine.category_name || "عام"}</td>
                  <td>{medicine.supplier_name || "—"}</td>
                  <td>{formatMoney(medicine.sell_price)}</td>
                  <td>
                    <Badge tone={medicine.quantity <= medicine.min_quantity ? "danger" : "success"}>{medicine.quantity}</Badge>
                  </td>
                  <td>{formatDate(medicine.expiry_date)}</td>
                  <td>
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-button"
                        onClick={() => {
                          setEditingMedicine(medicine);
                          setForm({
                            name: medicine.name,
                            barcode: medicine.barcode ?? "",
                            category_id: medicine.category_id ? String(medicine.category_id) : "",
                            supplier_id: medicine.supplier_id ? String(medicine.supplier_id) : "",
                            buy_price: String(medicine.buy_price),
                            sell_price: String(medicine.sell_price),
                            quantity: String(medicine.quantity),
                            min_quantity: String(medicine.min_quantity),
                            expiry_date: medicine.expiry_date ?? "",
                          });
                          setModalOpen(true);
                        }}
                      >
                        <Settings size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-button icon-button--danger"
                        onClick={() => {
                          if (window.confirm("حذف الدواء؟")) {
                            deleteMutation.mutate(medicine.id);
                          }
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!medicinesQuery.isLoading && medicines.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <Package size={32} />
                      <strong>لا توجد نتائج</strong>
                      <span>حاول تغيير كلمة البحث أو أضف دواء جديداً.</span>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <Button variant="secondary" onClick={() => setPage((value) => Math.max(value - 1, 1))} disabled={page === 1}>
            <ChevronRight size={16} />
            <span>السابق</span>
          </Button>
          <Badge tone="neutral">Page {pagination?.page ?? 1}</Badge>
          <Button
            variant="secondary"
            onClick={() => setPage((value) => value + 1)}
            disabled={pagination ? page * pagination.limit >= pagination.total : false}
          >
            <span>التالي</span>
            <ChevronLeft size={16} />
          </Button>
        </div>
      </Card>

      <Modal
        title={editingMedicine ? "تعديل دواء" : "إضافة دواء جديد"}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        footer={
          <div className="modal-footer__actions">
            <Button variant="secondary" type="button" onClick={() => setModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="button" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "جارٍ الحفظ..." : "حفظ"}
            </Button>
          </div>
        }
      >
        <div className="form-grid">
          <Field label="اسم الدواء">
            <Input value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} />
          </Field>
          <Field label="الباركود">
            <Input value={form.barcode} onChange={(event) => setForm((value) => ({ ...value, barcode: event.target.value }))} />
          </Field>
          <Field label="التصنيف">
            <Select value={form.category_id} onChange={(event) => setForm((value) => ({ ...value, category_id: event.target.value }))}>
              <option value="">عام</option>
              {categoriesQuery.data?.map((category) => (
                <option value={category.id} key={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="المورد">
            <Select value={form.supplier_id} onChange={(event) => setForm((value) => ({ ...value, supplier_id: event.target.value }))}>
              <option value="">بدون</option>
              {suppliersQuery.data?.map((supplier) => (
                <option value={supplier.id} key={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="سعر الشراء">
            <Input type="number" step="0.01" value={form.buy_price} onChange={(event) => setForm((value) => ({ ...value, buy_price: event.target.value }))} />
          </Field>
          <Field label="سعر البيع">
            <Input type="number" step="0.01" value={form.sell_price} onChange={(event) => setForm((value) => ({ ...value, sell_price: event.target.value }))} />
          </Field>
          <Field label="الكمية">
            <Input type="number" value={form.quantity} onChange={(event) => setForm((value) => ({ ...value, quantity: event.target.value }))} />
          </Field>
          <Field label="حد التنبيه">
            <Input type="number" value={form.min_quantity} onChange={(event) => setForm((value) => ({ ...value, min_quantity: event.target.value }))} />
          </Field>
          <Field label="تاريخ الانتهاء">
            <Input type="date" value={form.expiry_date} onChange={(event) => setForm((value) => ({ ...value, expiry_date: event.target.value }))} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}

function PosView({ notify }: { notify: (toast: ToastState | null) => void }) {
  const queryClient = useQueryClient();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [discountMode, setDiscountMode] = useState<DiscountMode>("percent");
  const [discountValue, setDiscountValue] = useState("0");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card">("cash");
  const [lastReceipt, setLastReceipt] = useState<{
    id: number;
    cashier: string;
    items: Array<{ name: string; quantity: number; price: number }>;
    subtotal: number;
    discount: number;
    total: number;
  } | null>(null);
  const debouncedSearch = useDebouncedValue(search, 300);
  const cart = usePosStore((state) => state.cart);
  const addItem = usePosStore((state) => state.addItem);
  const increase = usePosStore((state) => state.increase);
  const decrease = usePosStore((state) => state.decrease);
  const remove = usePosStore((state) => state.remove);
  const clearCart = usePosStore((state) => state.clear);
  const authUser = useAuthStore((state) => state.user);

  const medicinesQuery = useQuery({
    queryKey: ["pos-medicines", debouncedSearch],
    queryFn: () =>
      fetchData<{ medicines: Medicine[] }>(`/medicines?q=${encodeURIComponent(debouncedSearch)}&page=1&limit=12`),
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "F2") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const subtotal = cart.reduce((sum, item) => sum + Number(item.sell_price) * item.cartQuantity, 0);
  const discountAmount = discountMode === "percent" ? (subtotal * Number(discountValue || 0)) / 100 : Number(discountValue || 0);
  const total = Math.max(subtotal - discountAmount, 0);

  const saleMutation = useMutation({
    mutationFn: async () => {
      const items = cart.map((item) => ({
        medicine_id: item.id,
        quantity: item.cartQuantity,
      }));
      const response = await api.post<ApiEnvelope<{ id: number }>>("/sales", {
        items,
        discount: discountAmount,
        payment_method: paymentMethod,
        notes: "POS checkout",
      });
      return response.data.data;
    },
    onSuccess: async (data) => {
      setLastReceipt({
        id: data.id,
        cashier: authUser?.username ?? "—",
        items: cart.map((item) => ({
          name: item.name,
          quantity: item.cartQuantity,
          price: Number(item.sell_price),
        })),
        subtotal,
        discount: discountAmount,
        total,
      });
      clearCart();
      setDiscountValue("0");
      setDiscountMode("percent");
      notify({ type: "success", message: "تمت العملية بنجاح" });
      await queryClient.invalidateQueries({ queryKey: ["medicines"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["low-stock"] });
      window.setTimeout(() => window.print(), 120);
    },
    onError: () => notify({ type: "error", message: "فشل حفظ البيع" }),
  });

  const medicines = medicinesQuery.data?.medicines ?? [];

  return (
    <div className="page-stack">
      <Card title="نقطة البيع" subtitle="F2 للتركيز على البحث">
        <div className="pos-layout">
          <div className="pos-panel">
            <label className="search-box search-box--large">
              <Search size={16} />
              <input
                ref={searchInputRef}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="البحث باسم الدواء أو الباركود"
              />
            </label>

            <div className="medicine-grid">
              {medicines.map((medicine) => (
                <button
                  key={medicine.id}
                  type="button"
                  className="medicine-card"
                  onClick={() =>
                    addItem({
                      id: medicine.id,
                      name: medicine.name,
                      barcode: medicine.barcode,
                      sell_price: Number(medicine.sell_price),
                      quantity: medicine.quantity,
                    } satisfies PosItem)
                  }
                >
                  <strong>{medicine.name}</strong>
                  <span>{medicine.barcode || "بدون باركود"}</span>
                  <Badge tone={medicine.quantity <= medicine.min_quantity ? "warning" : "success"}>{medicine.quantity} متاح</Badge>
                  <em>{formatMoney(medicine.sell_price)}</em>
                </button>
              ))}
              {!medicinesQuery.isLoading && medicines.length === 0 ? (
                <div className="empty-state">
                  <Package size={28} />
                  <strong>لا توجد نتائج</strong>
                </div>
              ) : null}
            </div>
          </div>

          <div className="pos-cart">
            <div className="cart-head">
              <div>
                <p className="eyebrow">Cart</p>
                <h2>العناصر المختارة</h2>
              </div>
              <Badge tone="info">{cart.length}</Badge>
            </div>

            <div className="cart-items">
              {cart.map((item) => (
                <div key={item.id} className="cart-row">
                  <div>
                    <strong>{item.name}</strong>
                    <span>{formatMoney(item.sell_price)}</span>
                  </div>
                  <div className="qty-controls">
                    <button type="button" className="icon-button" onClick={() => decrease(item.id)}>
                      <ChevronRight size={14} />
                    </button>
                    <strong>{item.cartQuantity}</strong>
                    <button type="button" className="icon-button" onClick={() => increase(item.id)}>
                      <Plus size={14} />
                    </button>
                    <button type="button" className="icon-button icon-button--danger" onClick={() => remove(item.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
              {cart.length === 0 ? (
                <div className="empty-state">
                  <ShoppingCart size={28} />
                  <strong>السلة فارغة</strong>
                  <span>ابحث عن دواء ثم أضفه إلى السلة.</span>
                </div>
              ) : null}
            </div>

            <div className="checkout-panel">
              <div className="checkout-grid">
                <Field label="الخصم">
                  <Input type="number" value={discountValue} onChange={(event) => setDiscountValue(event.target.value)} />
                </Field>
                <Field label="نوع الخصم">
                  <Select value={discountMode} onChange={(event) => setDiscountMode(event.target.value as DiscountMode)}>
                    <option value="percent">نسبة %</option>
                    <option value="fixed">قيمة ثابتة</option>
                  </Select>
                </Field>
                <Field label="طريقة الدفع">
                  <Select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as "cash" | "card")}>
                    <option value="cash">نقدي</option>
                    <option value="card">بطاقة</option>
                  </Select>
                </Field>
              </div>

              <div className="receipt-sum">
                <div><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
                <div><span>Discount</span><strong>{formatMoney(discountAmount)}</strong></div>
                <div className="receipt-sum__total"><span>Total</span><strong>{formatMoney(total)}</strong></div>
              </div>

              <div className="checkout-actions">
                <Button variant="secondary" onClick={() => clearCart()} disabled={cart.length === 0}>
                  مسح السلة
                </Button>
                <Button
                  onClick={() => saleMutation.mutate()}
                  disabled={saleMutation.isPending || cart.length === 0}
                >
                  <Printer size={16} />
                  <span>{saleMutation.isPending ? "جارٍ الحفظ..." : "إتمام البيع"}</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {lastReceipt ? (
        <div className="print-receipt">
          <div className="receipt-sheet">
            <h2>Pharmacy Receipt</h2>
            <p>Sale #{lastReceipt.id}</p>
            <p>Cashier: {lastReceipt.cashier}</p>
            <div className="receipt-lines">
              {lastReceipt.items.map((item) => (
                <div key={`${item.name}-${item.quantity}`} className="receipt-line">
                  <span>
                    {item.name} x {item.quantity}
                  </span>
                  <strong>{formatMoney(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>
            <div className="receipt-totals">
              <div><span>Subtotal</span><strong>{formatMoney(lastReceipt.subtotal)}</strong></div>
              <div><span>Discount</span><strong>{formatMoney(lastReceipt.discount)}</strong></div>
              <div><span>Total</span><strong>{formatMoney(lastReceipt.total)}</strong></div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SalesView({ notify }: { notify: (toast: ToastState | null) => void }) {
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selectedSaleId, setSelectedSaleId] = useState<number | null>(null);

  const salesQuery = useQuery({
    queryKey: ["sales", page, from, to],
    queryFn: () =>
      fetchData<{ sales: SaleSummary[]; pagination: { total: number; page: number; limit: number } }>(
        `/sales?page=${page}&limit=10${from ? `&from=${encodeURIComponent(from)}` : ""}${to ? `&to=${encodeURIComponent(to)}` : ""}`,
      ),
  });

  const saleDetailQuery = useQuery({
    queryKey: ["sale-detail", selectedSaleId],
    queryFn: () => fetchData<SaleDetail>(`/sales/${selectedSaleId}`),
    enabled: selectedSaleId !== null,
  });

  useEffect(() => {
    if (salesQuery.isError) {
      notify({ type: "error", message: "تعذر تحميل سجل المبيعات" });
    }
  }, [salesQuery.isError, notify]);

  const exportMutation = useMutation({
    mutationFn: async () => {
      await downloadFile(
        `/export/sales?${from ? `from=${encodeURIComponent(from)}` : ""}${from && to ? "&" : ""}${to ? `to=${encodeURIComponent(to)}` : ""}`,
        `sales-${from || "all"}-${to || "all"}.xlsx`,
      );
    },
    onSuccess: () => notify({ type: "success", message: "تم تنزيل ملف Excel" }),
    onError: () => notify({ type: "error", message: "فشل تصدير المبيعات" }),
  });

  const sales = salesQuery.data?.sales ?? [];
  const pagination = salesQuery.data?.pagination;

  return (
    <div className="page-stack">
      <Card
        title="سجل المبيعات"
        subtitle="استعراض الفواتير والتفاصيل"
        action={
          <div className="row-actions">
            <Button variant="secondary" onClick={() => exportMutation.mutate()}>
              <Printer size={16} />
              <span>تصدير Excel</span>
            </Button>
          </div>
        }
      >
        <div className="toolbar">
          <div className="toolbar__meta">
            <Field label="من تاريخ">
              <Input type="date" value={from} onChange={(event) => { setPage(1); setFrom(event.target.value); }} />
            </Field>
            <Field label="إلى تاريخ">
              <Input type="date" value={to} onChange={(event) => { setPage(1); setTo(event.target.value); }} />
            </Field>
          </div>
          <div className="toolbar__meta">
            <Badge tone="info">{sales.length} فاتورة</Badge>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>رقم الفاتورة</th>
                <th>الكاشير</th>
                <th>الخصم</th>
                <th>الإجمالي</th>
                <th>الدفع</th>
                <th>التاريخ</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sales.map((sale) => (
                <tr key={sale.id}>
                  <td>#{sale.id}</td>
                  <td>{sale.cashier_name || "—"}</td>
                  <td>{formatMoney(sale.discount)}</td>
                  <td>{formatMoney(sale.total_amount)}</td>
                  <td>{sale.payment_method === "cash" ? "نقدي" : "بطاقة"}</td>
                  <td>{formatDate(sale.created_at)}</td>
                  <td>
                    <Button variant="secondary" onClick={() => setSelectedSaleId(sale.id)}>
                      التفاصيل
                    </Button>
                  </td>
                </tr>
              ))}
              {!salesQuery.isLoading && sales.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <ShoppingCart size={28} />
                      <strong>لا توجد مبيعات</strong>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <Button variant="secondary" onClick={() => setPage((value) => Math.max(value - 1, 1))} disabled={page === 1}>
            <ChevronRight size={16} />
            <span>السابق</span>
          </Button>
          <Badge tone="neutral">Page {pagination?.page ?? 1}</Badge>
          <Button variant="secondary" onClick={() => setPage((value) => value + 1)} disabled={pagination ? page * pagination.limit >= pagination.total : false}>
            <span>التالي</span>
            <ChevronLeft size={16} />
          </Button>
        </div>
      </Card>

      <Modal
        title={`تفاصيل الفاتورة ${selectedSaleId ? `#${selectedSaleId}` : ""}`}
        open={selectedSaleId !== null}
        onClose={() => setSelectedSaleId(null)}
      >
        {saleDetailQuery.data ? (
          <div className="stack">
            <div className="summary-row">
              <span>الكاشير</span>
              <strong>{saleDetailQuery.data.cashier_name || "—"}</strong>
            </div>
            <div className="summary-row">
              <span>طريقة الدفع</span>
              <strong>{saleDetailQuery.data.payment_method === "cash" ? "نقدي" : "بطاقة"}</strong>
            </div>
            <div className="summary-row">
              <span>التاريخ</span>
              <strong>{formatDate(saleDetailQuery.data.created_at)}</strong>
            </div>

            <div className="stack">
              {saleDetailQuery.data.items.map((item) => (
                <div className="detail-row" key={`${item.medicine_name}-${item.medicine_barcode ?? item.quantity}`}>
                  <div>
                    <strong>{item.medicine_name}</strong>
                    <p className="muted mono">{item.medicine_barcode || "بدون باركود"}</p>
                  </div>
                  <div>
                    <strong>{item.quantity} x {formatMoney(item.price_at_sale)}</strong>
                    <p className="muted">{formatMoney(Number(item.price_at_sale) * item.quantity)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <RefreshCcw size={24} className="spin" />
            <strong>جاري تحميل التفاصيل</strong>
          </div>
        )}
      </Modal>
    </div>
  );
}

function PurchasesView({ notify }: { notify: (toast: ToastState | null) => void }) {
  const queryClient = useQueryClient();
  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState<PurchaseRow[]>([{ medicine_id: "", quantity: "1", buy_price: "" }]);

  const suppliersQuery = useQuery({
    queryKey: ["purchase-suppliers"],
    queryFn: () => fetchData<Supplier[]>("/entities/suppliers"),
  });

  const medicinesQuery = useQuery({
    queryKey: ["purchase-medicines"],
    queryFn: () => fetchData<{ medicines: Medicine[] }>("/medicines?page=1&limit=200"),
  });

  const purchasesQuery = useQuery({
    queryKey: ["purchases"],
    queryFn: () => fetchData<{ purchases: Purchase[] }>("/purchases?page=1&limit=10"),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        supplier_id: Number(supplierId),
        notes,
        items: rows.map((row) => ({
          medicine_id: Number(row.medicine_id),
          quantity: Number(row.quantity),
          buy_price: Number(row.buy_price),
        })),
      };
      return api.post<ApiEnvelope<Purchase>>("/purchases", payload);
    },
    onSuccess: async () => {
      notify({ type: "success", message: "تم تسجيل عملية الشراء" });
      setSupplierId("");
      setNotes("");
      setRows([{ medicine_id: "", quantity: "1", buy_price: "" }]);
      await queryClient.invalidateQueries({ queryKey: ["purchases"] });
      await queryClient.invalidateQueries({ queryKey: ["medicines"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["low-stock"] });
    },
    onError: () => notify({ type: "error", message: "فشل حفظ المشتريات" }),
  });

  return (
    <div className="page-stack">
      <div className="content-grid content-grid--two">
        <Card title="تسجيل مشتريات" subtitle="Restock داخل transaction">
          <div className="stack">
            <Field label="المورد">
              <Select value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
                <option value="">اختر المورد</option>
                {suppliersQuery.data?.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="ملاحظات">
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
            </Field>

            <div className="stack">
              {rows.map((row, index) => (
                <div className="purchase-row" key={index}>
                  <Field label="الدواء">
                    <Select
                      value={row.medicine_id}
                      onChange={(event) =>
                        setRows((current) =>
                          current.map((item, itemIndex) => (itemIndex === index ? { ...item, medicine_id: event.target.value } : item)),
                        )
                      }
                    >
                      <option value="">اختر</option>
                      {medicinesQuery.data?.medicines.map((medicine) => (
                        <option key={medicine.id} value={medicine.id}>
                          {medicine.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="الكمية">
                    <Input
                      type="number"
                      value={row.quantity}
                      onChange={(event) =>
                        setRows((current) =>
                          current.map((item, itemIndex) => (itemIndex === index ? { ...item, quantity: event.target.value } : item)),
                        )
                      }
                    />
                  </Field>
                  <Field label="سعر الشراء">
                    <Input
                     type="number"
                      value={row.buy_price}
                      onChange={(event) =>
                        setRows((current) =>
                          current.map((item, itemIndex) => (itemIndex === index ? { ...item, buy_price: event.target.value } : item)),
                        )
                      }
                    />
                  </Field>
                  <button
                    type="button"
                    className="icon-button icon-button--danger purchase-row__remove"
                    onClick={() => setRows((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                    disabled={rows.length === 1}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="row-actions">
              <Button variant="secondary" type="button" onClick={() => setRows((current) => [...current, { medicine_id: "", quantity: "1", buy_price: "" }])}>
                <Plus size={16} />
                <span>إضافة صنف</span>
              </Button>
              <Button type="button" onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !supplierId}>
                {createMutation.isPending ? "جارٍ الحفظ..." : "حفظ المشتريات"}
              </Button>
            </div>
          </div>
        </Card>

        <Card title="سجل المشتريات" subtitle="أحدث العمليات">
          <div className="stack">
            {purchasesQuery.data?.purchases.map((purchase) => (
              <div className="detail-row" key={purchase.id}>
                <div>
                  <strong>#{purchase.id}</strong>
                  <p className="muted">{purchase.supplier_name || "—"}</p>
                </div>
                <div>
                  <strong>{formatMoney(purchase.total_amount)}</strong>
                  <p className="muted">{formatDate(purchase.created_at)}</p>
                </div>
              </div>
            ))}
            {!purchasesQuery.isLoading && (purchasesQuery.data?.purchases.length ?? 0) === 0 ? (
              <div className="empty-state">
                <Truck size={28} />
                <strong>لا توجد مشتريات</strong>
              </div>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ReportsView({ notify }: { notify: (toast: ToastState | null) => void }) {
  const profitQuery = useQuery({
    queryKey: ["profit-report"],
    queryFn: () => fetchData<{ totalProfit: number }>("/reports/profit"),
  });

  const topMedicinesQuery = useQuery({
    queryKey: ["reports-top-medicines"],
    queryFn: () => fetchData<ReportTopMedicine[]>("/reports/top-medicines?limit=6"),
  });

  const expiringQuery = useQuery({
    queryKey: ["reports-expiring"],
    queryFn: () => fetchData<ReportMedicine[]>("/reports/expiring?days=30"),
  });

  const lowStockQuery = useQuery({
    queryKey: ["reports-low-stock"],
    queryFn: () => fetchData<ReportMedicine[]>("/reports/low-stock"),
  });

  const exportSalesMutation = useMutation({
    mutationFn: async () => downloadFile("/export/sales", "sales.xlsx"),
    onSuccess: () => notify({ type: "success", message: "تم تنزيل ملف المبيعات" }),
    onError: () => notify({ type: "error", message: "فشل تصدير المبيعات" }),
  });

  const exportInventoryMutation = useMutation({
    mutationFn: async () => downloadFile("/export/inventory", "inventory.xlsx"),
    onSuccess: () => notify({ type: "success", message: "تم تنزيل ملف المخزون" }),
    onError: () => notify({ type: "error", message: "فشل تصدير المخزون" }),
  });

  useEffect(() => {
    if (profitQuery.isError) {
      notify({ type: "error", message: "تعذر تحميل التقارير" });
    }
  }, [profitQuery.isError, notify]);

  const summaryPie = [
    { name: "Low stock", value: lowStockQuery.data?.length ?? 0, color: "#ef4444" },
    { name: "Expiring", value: expiringQuery.data?.length ?? 0, color: "#f59e0b" },
    { name: "Healthy", value: Math.max((lowStockQuery.data?.length ?? 0) + (expiringQuery.data?.length ?? 0), 1), color: "#22c55e" },
  ];

  return (
    <div className="page-stack">
      <div className="hero-grid">
        <StatCard title="إجمالي الربح" value={profitQuery.data ? formatMoney(profitQuery.data.totalProfit) : "—"} icon={<BarChart3 size={18} />} tone="emerald" />
        <StatCard title="أصناف مبيعة" value={String(topMedicinesQuery.data?.length ?? 0)} icon={<Warehouse size={18} />} tone="blue" />
        <StatCard title="منتهية قريباً" value={String(expiringQuery.data?.length ?? 0)} icon={<Clock3 size={18} />} tone="amber" />
        <StatCard title="Low stock" value={String(lowStockQuery.data?.length ?? 0)} icon={<AlertTriangle size={18} />} tone="rose" />
      </div>

      <Card title="التصدير السريع" subtitle="Excel export from backend">
        <div className="row-actions">
          <Button variant="secondary" onClick={() => exportSalesMutation.mutate()} disabled={exportSalesMutation.isPending}>
            <Printer size={16} />
            <span>{exportSalesMutation.isPending ? "جارٍ التنزيل..." : "تصدير المبيعات"}</span>
          </Button>
          <Button variant="secondary" onClick={() => exportInventoryMutation.mutate()} disabled={exportInventoryMutation.isPending}>
            <Warehouse size={16} />
            <span>{exportInventoryMutation.isPending ? "جارٍ التنزيل..." : "تصدير المخزون"}</span>
          </Button>
        </div>
      </Card>

      <div className="content-grid content-grid--dashboard">
        <Card title="أفضل المبيعات" subtitle="Top medicines by unit sold">
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topMedicinesQuery.data ?? []}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => String(value)} />
                <Legend />
                <Bar dataKey="sold_quantity" fill="#2563eb" radius={[8, 8, 0, 0]} />
                <Bar dataKey="revenue" fill="#14b8a6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="صحة المخزون" subtitle="Low stock vs expiring">
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={summaryPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                  {summaryPie.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="content-grid content-grid--dashboard">
        <Card title="الأصناف الحرجة" subtitle="Low stock">
          <div className="stack">
            {lowStockQuery.data?.slice(0, 6).map((medicine) => (
              <div className="detail-row" key={medicine.id}>
                <span>{medicine.name}</span>
                <Badge tone="danger">{medicine.quantity}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card title="تنتهي خلال 30 يوم" subtitle="Expiring report">
          <div className="stack">
            {expiringQuery.data?.slice(0, 6).map((medicine) => (
              <div className="detail-row" key={medicine.id}>
                <span>{medicine.name}</span>
                <Badge tone="warning">{formatDate(medicine.expiry_date)}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function UsersView({ notify }: { notify: (toast: ToastState | null) => void }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<UserDraft>({ username: "", password: "", role: "cashier" });

  const usersQuery = useQuery({
    queryKey: ["users"],
    queryFn: () => fetchData<User[]>("/users"),
  });

  const createMutation = useMutation({
    mutationFn: async () => api.post<ApiEnvelope<User>>("/users", draft),
    onSuccess: async () => {
      notify({ type: "success", message: "تم إنشاء المستخدم" });
      setDraft({ username: "", password: "", role: "cashier" });
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["users"] });
    },
    onError: () => notify({ type: "error", message: "فشل إنشاء المستخدم" }),
  });

  const deactivateMutation = useMutation({
    mutationFn: async (id: number) => api.delete<ApiEnvelope<unknown>>(`/users/${id}`),
    onSuccess: async () => {
      notify({ type: "success", message: "تم تعطيل المستخدم" });
      await queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });

  return (
    <div className="page-stack">
      <Card title="المستخدمون" subtitle="صلاحيات الإدارة والكاشير" action={<Button onClick={() => setOpen(true)}><Plus size={16} /> <span>مستخدم جديد</span></Button>}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>الدور</th>
                <th>الحالة</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {usersQuery.data?.map((user) => (
                <tr key={user.id}>
                  <td>{user.username}</td>
                  <td>{user.role}</td>
                  <td>
                    <Badge tone={user.is_active ? "success" : "danger"}>{user.is_active ? "نشط" : "معطل"}</Badge>
                  </td>
                  <td>
                    <Button variant="secondary" onClick={() => deactivateMutation.mutate(user.id)} disabled={!user.is_active}>
                      تعطيل
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal title="إضافة مستخدم" open={open} onClose={() => setOpen(false)} footer={<div className="modal-footer__actions"><Button variant="secondary" onClick={() => setOpen(false)}>إلغاء</Button><Button onClick={() => createMutation.mutate()}>{createMutation.isPending ? "جارٍ الإنشاء..." : "إنشاء"}</Button></div>}>
        <div className="form-grid">
          <Field label="اسم المستخدم">
            <Input value={draft.username} onChange={(event) => setDraft((value) => ({ ...value, username: event.target.value }))} />
          </Field>
          <Field label="كلمة المرور">
            <Input type="password" value={draft.password} onChange={(event) => setDraft((value) => ({ ...value, password: event.target.value }))} />
          </Field>
          <Field label="الدور">
            <Select value={draft.role} onChange={(event) => setDraft((value) => ({ ...value, role: event.target.value as "admin" | "cashier" }))}>
              <option value="cashier">Cashier</option>
              <option value="admin">Admin</option>
            </Select>
          </Field>
        </div>
      </Modal>
    </div>
  );
}

function AdminView({ notify }: { notify: (toast: ToastState | null) => void }) {
  const queryClient = useQueryClient();
  const [categoryDraft, setCategoryDraft] = useState({ name: "", description: "" });
  const [supplierDraft, setSupplierDraft] = useState({ name: "", phone: "", address: "", notes: "" });

  const categoriesQuery = useQuery({
    queryKey: ["categories-admin"],
    queryFn: () => fetchData<Category[]>("/entities/categories"),
  });

  const suppliersQuery = useQuery({
    queryKey: ["suppliers-admin"],
    queryFn: () => fetchData<Supplier[]>("/entities/suppliers"),
  });

  const createCategoryMutation = useMutation({
    mutationFn: async () => api.post<ApiEnvelope<Category>>("/entities/categories", categoryDraft),
    onSuccess: async () => {
      notify({ type: "success", message: "تم إنشاء التصنيف" });
      setCategoryDraft({ name: "", description: "" });
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      await queryClient.invalidateQueries({ queryKey: ["categories-admin"] });
    },
  });

  const createSupplierMutation = useMutation({
    mutationFn: async () => api.post<ApiEnvelope<Supplier>>("/entities/suppliers", supplierDraft),
    onSuccess: async () => {
      notify({ type: "success", message: "تم إنشاء المورد" });
      setSupplierDraft({ name: "", phone: "", address: "", notes: "" });
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      await queryClient.invalidateQueries({ queryKey: ["suppliers-admin"] });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: number) => api.delete<ApiEnvelope<unknown>>(`/entities/categories/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      await queryClient.invalidateQueries({ queryKey: ["categories-admin"] });
    },
  });

  const deleteSupplierMutation = useMutation({
    mutationFn: async (id: number) => api.delete<ApiEnvelope<unknown>>(`/entities/suppliers/${id}`),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      await queryClient.invalidateQueries({ queryKey: ["suppliers-admin"] });
    },
  });

  return (
    <div className="page-stack">
      <div className="content-grid content-grid--two">
        <Card title="التصنيفات" subtitle="Create and delete">
          <div className="stack">
            <Field label="الاسم">
              <Input value={categoryDraft.name} onChange={(event) => setCategoryDraft((value) => ({ ...value, name: event.target.value }))} />
            </Field>
            <Field label="الوصف">
              <Input value={categoryDraft.description} onChange={(event) => setCategoryDraft((value) => ({ ...value, description: event.target.value }))} />
            </Field>
            <Button onClick={() => createCategoryMutation.mutate()} disabled={createCategoryMutation.isPending}>
              إضافة تصنيف
            </Button>
            <div className="stack">
              {categoriesQuery.data?.map((category) => (
                <div className="detail-row" key={category.id}>
                  <span>{category.name}</span>
                  <button type="button" className="icon-button icon-button--danger" onClick={() => deleteCategoryMutation.mutate(category.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="الموردون" subtitle="Create and delete">
          <div className="stack">
            <Field label="الاسم">
              <Input value={supplierDraft.name} onChange={(event) => setSupplierDraft((value) => ({ ...value, name: event.target.value }))} />
            </Field>
            <Field label="الهاتف">
              <Input value={supplierDraft.phone} onChange={(event) => setSupplierDraft((value) => ({ ...value, phone: event.target.value }))} />
            </Field>
            <Field label="العنوان">
              <Input value={supplierDraft.address} onChange={(event) => setSupplierDraft((value) => ({ ...value, address: event.target.value }))} />
            </Field>
            <Field label="ملاحظات">
              <Textarea rows={3} value={supplierDraft.notes} onChange={(event) => setSupplierDraft((value) => ({ ...value, notes: event.target.value }))} />
            </Field>
            <Button onClick={() => createSupplierMutation.mutate()} disabled={createSupplierMutation.isPending}>
              إضافة مورد
            </Button>
            <div className="stack">
              {suppliersQuery.data?.map((supplier) => (
                <div className="detail-row" key={supplier.id}>
                  <span>{supplier.name}</span>
                  <button type="button" className="icon-button icon-button--danger" onClick={() => deleteSupplierMutation.mutate(supplier.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function SettingsView({
  darkMode,
  onToggleTheme,
}: {
  darkMode: boolean;
  onToggleTheme: () => void;
}) {
  return (
    <div className="page-stack">
      <Card title="الإعدادات" subtitle="Theme, language, and app preferences">
        <div className="settings-grid">
          <div className="setting-card">
            <div>
              <p className="eyebrow">Theme</p>
              <h3>{darkMode ? "Dark mode" : "Light mode"}</h3>
              <p className="muted">تغيير الثيم يتم فوراً ويُحفظ محلياً.</p>
            </div>
            <Button variant="secondary" onClick={onToggleTheme}>
              {darkMode ? <SunMedium size={16} /> : <MoonStar size={16} />}
              <span>{darkMode ? "تحويل إلى فاتح" : "تحويل إلى داكن"}</span>
            </Button>
          </div>
        
        </div>
      </Card>
    </div>
  );
}

function AppShell() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const accessToken = useAuthStore((state) => state.accessToken);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const setAuth = useAuthStore((state) => state.setAuth);
  const logout = useAuthStore((state) => state.logout);
  const [darkMode, setDarkMode] = useState<Theme>(() => (localStorage.getItem("pharmacy-theme") as Theme) || "light");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const section = parseSection(location.pathname);

  useEffect(() => {
    document.documentElement.lang = "ar";
    document.documentElement.dir = "rtl";
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode === "dark");
    localStorage.setItem("pharmacy-theme", darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (!accessToken) {
      if (section !== "login") {
        navigate("/login", { replace: true });
      }
      return;
    }

    const allowedSection = authUser?.role === "admin" ? section : (["inventory", "sales", "pos", "settings"].includes(section) ? section : "pos");
    if (section === "login") {
      navigate(authUser?.role === "admin" ? "/dashboard" : "/pos", { replace: true });
      return;
    }

    if (allowedSection !== section) {
      navigate(`/${allowedSection}`, { replace: true });
    }
  }, [accessToken, authUser?.role, navigate, section]);

  useEffect(() => {
    if (toast) {
      const timer = window.setTimeout(() => setToast(null), 3000);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [toast]);

  const alertsQuery = useQuery({
    queryKey: ["alerts"],
    queryFn: () => fetchData<{ lowStock: Medicine[]; expiringSoon: Medicine[] }>("/medicines/alerts"),
    enabled: Boolean(accessToken),
    refetchInterval: 30000,
  });

  const isAdmin = authUser?.role === "admin";
  const navigationSection = isAdmin ? section : (["inventory", "sales", "pos", "settings"].includes(section) ? section : "pos");
  const effectiveSection = accessToken ? navigationSection : "login";

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await api.post("/auth/logout", { refreshToken });
      }
    } finally {
      logout();
      queryClient.clear();
      navigate("/login", { replace: true });
    }
  };

  if (!accessToken || effectiveSection === "login") {
    return <LoginScreen onLogin={(user, newAccessToken, newRefreshToken) => setAuth(user, newAccessToken, newRefreshToken)} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        section={effectiveSection}
        onNavigate={(nextSection) => {
          navigate(`/${nextSection}`);
        }}
        isAdmin={Boolean(isAdmin)}
      />

      <main className="main-column">
        <TopBar
          alertsCount={(alertsQuery.data?.lowStock.length ?? 0) + (alertsQuery.data?.expiringSoon.length ?? 0)}
          onToggleTheme={() => setDarkMode((value) => (value === "dark" ? "light" : "dark"))}
          darkMode={darkMode === "dark"}
          onToggleAlerts={() => setAlertsOpen((value) => !value)}
          showAlerts={alertsOpen}
          user={authUser}
          onLogout={handleLogout}
        />

        {alertsOpen ? (
          <div className="alerts-panel card">
            <div className="card-head">
              <div>
                <p className="eyebrow">Alerts</p>
                <h2>المخزون الحرج</h2>
              </div>
            </div>
            <div className="alerts-list">
              <div>
                <h3>Low stock</h3>
                {(alertsQuery.data?.lowStock ?? []).slice(0, 5).map((medicine) => (
                  <div className="alert-row" key={`low-${medicine.id}`}>
                    <span>{medicine.name}</span>
                    <Badge tone="danger">{medicine.quantity}</Badge>
                  </div>
                ))}
              </div>
              <div>
                <h3>Expiring soon</h3>
                {(alertsQuery.data?.expiringSoon ?? []).slice(0, 5).map((medicine) => (
                  <div className="alert-row" key={`exp-${medicine.id}`}>
                    <span>{medicine.name}</span>
                    <Badge tone="warning">{formatDate(medicine.expiry_date)}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div className="toast-zone">
          {toast ? <div className={`toast toast--${toast.type}`}>{toast.message}</div> : null}
        </div>

        <div className="main-column__content">
          {effectiveSection === "dashboard" ? <DashboardView notify={setToast} /> : null}
          {effectiveSection === "inventory" ? <InventoryView notify={setToast} /> : null}
          {effectiveSection === "sales" ? <SalesView notify={setToast} /> : null}
          {effectiveSection === "pos" ? <PosView notify={setToast} /> : null}
          {effectiveSection === "purchases" && isAdmin ? <PurchasesView notify={setToast} /> : null}
          {effectiveSection === "reports" && isAdmin ? <ReportsView notify={setToast} /> : null}
          {effectiveSection === "users" && isAdmin ? <UsersView notify={setToast} /> : null}
          {effectiveSection === "admin" && isAdmin ? <AdminView notify={setToast} /> : null}
          {effectiveSection === "settings" ? <SettingsView darkMode={darkMode === "dark"} onToggleTheme={() => setDarkMode((value) => (value === "dark" ? "light" : "dark"))} /> : null}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return <AppShell />;
}
