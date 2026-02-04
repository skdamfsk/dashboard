"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

// ==================================
// Types
// ==================================
export interface Transaction {
  id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  label: string;
  date: string; // YYYY-MM-DD
  isInvisible?: boolean;
}

export interface FixedExpense {
  id: string;
  label: string;
  amount: number;
  cadence: "monthly" | "weekly";
}

export interface Debt {
  id: string;
  name: string;
  balance: number;
  total: number;
  dueDate?: string; // YYYY-MM-DD
  urgency: number; // 1-10
  emotionalPressure: number; // 1-10
  status: "active" | "at_risk" | "paid";
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: number;
  date: string; // YYYY-MM-DD
}

export interface RoadmapMonth {
  id: string;
  month: string; // e.g. "Feb"
  aggressiveness: number; // 1-10
  incomeTarget: number;
  expenseTarget: number;
  debtPaymentTarget: number;
  status: "planned" | "on_track" | "at_risk" | "complete";
}

export interface ChecklistItem {
  id: string;
  title: string;
  category: "Money" | "Debt" | "Trading" | "Personal";
  done: boolean;
}

export interface Habit {
  id: string;
  title: string;
  cadence: "daily" | "weekly";
  streak: number;
  completedToday: boolean;
}

export interface WeeklyReviewLog {
  id: string;
  date: string; // YYYY-MM-DD
  answers: string[];
}

// ==================================
// Firestore stubs
// ==================================
const loadFromFirestore = async () => {
  return Promise.resolve(null);
};

const saveTransaction = async (transaction: Transaction) => {
  return Promise.resolve(transaction);
};

const saveDebtPayment = async (payment: DebtPayment) => {
  return Promise.resolve(payment);
};

const saveRoadmapMonth = async (month: RoadmapMonth) => {
  return Promise.resolve(month);
};

const saveWeeklyReview = async (log: WeeklyReviewLog) => {
  return Promise.resolve(log);
};

// ==================================
// Helpers
// ==================================
const TIME_ZONE = "America/Denver";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

const toDateString = (date: Date) => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date); // YYYY-MM-DD
};

const parseDate = (value: string) => new Date(`${value}T00:00:00`);

const getRange = (range: string) => {
  const today = new Date();
  const todayStr = toDateString(today);
  const todayDate = parseDate(todayStr);

  switch (range) {
    case "month": {
      const start = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);
      return { start, end: todayDate };
    }
    case "30d": {
      const start = new Date(todayDate);
      start.setDate(start.getDate() - 29);
      return { start, end: todayDate };
    }
    case "90d": {
      const start = new Date(todayDate);
      start.setDate(start.getDate() - 89);
      return { start, end: todayDate };
    }
    case "year": {
      const start = new Date(todayDate.getFullYear(), 0, 1);
      return { start, end: todayDate };
    }
    default:
      return { start: new Date("2000-01-01"), end: todayDate };
  }
};

const withinRange = (date: string, range: { start: Date; end: Date }) => {
  const parsed = parseDate(date);
  return parsed >= range.start && parsed <= range.end;
};

const groupByPeriod = (transactions: Transaction[], range: string) => {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    month: "short",
    day: "2-digit",
  });

  const map = new Map<string, { label: string; income: number; expense: number }>();

  transactions.forEach((tx) => {
    const date = parseDate(tx.date);
    const label = range === "year" || range === "all"
      ? new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, month: "short" }).format(date)
      : formatter.format(date);

    const entry = map.get(label) ?? { label, income: 0, expense: 0 };
    if (tx.type === "income") {
      entry.income += tx.amount;
    } else {
      entry.expense += tx.amount;
    }
    map.set(label, entry);
  });

  return Array.from(map.values());
};

const calcDebtProgress = (debts: Debt[]) => {
  const total = debts.reduce((sum, debt) => sum + debt.total, 0);
  const balance = debts.reduce((sum, debt) => sum + debt.balance, 0);
  return total === 0 ? 0 : Math.round(((total - balance) / total) * 100);
};

const getWeekPlan = (freeMoney: number) => {
  return [
    `Mover ${formatCurrency(Math.max(freeMoney * 0.2, 50))} a deuda más urgente`,
    "Revisar gastos invisibles y reducir 10%",
    "Actualizar metas de ingresos semanales",
  ];
};

// ==================================
// Seed Data
// ==================================
const seedTransactions: Transaction[] = [
  {
    id: "t-1",
    type: "income",
    amount: 4100,
    category: "Salary",
    label: "Ingreso objetivo mensual",
    date: toDateString(new Date()),
  },
  {
    id: "t-2",
    type: "expense",
    amount: 3600,
    category: "Base Expenses",
    label: "Gastos base aproximados",
    date: toDateString(new Date()),
  },
  {
    id: "t-3",
    type: "expense",
    amount: 220,
    category: "Invisible",
    label: "Monsters",
    date: toDateString(new Date()),
    isInvisible: true,
  },
];

const seedFixedExpenses: FixedExpense[] = [
  { id: "fx-1", label: "Gasolina", amount: 525, cadence: "monthly" },
  { id: "fx-2", label: "Alquiler cuenta DD", amount: 600, cadence: "monthly" },
  { id: "fx-3", label: "Alquiler APK", amount: 400, cadence: "monthly" },
];

const seedDebts: Debt[] = [
  { id: "d-1", name: "Alquiler atraso", balance: 410, total: 410, dueDate: "2024-02-05", urgency: 9, emotionalPressure: 8, status: "at_risk" },
  { id: "d-2", name: "Alquiler feb", balance: 550, total: 550, dueDate: "2024-02-20", urgency: 8, emotionalPressure: 6, status: "active" },
  { id: "d-3", name: "Infinity", balance: 175, total: 175, dueDate: "2024-02-28", urgency: 6, emotionalPressure: 5, status: "active" },
  { id: "d-4", name: "Royal atraso", balance: 200, total: 1200, dueDate: "2024-03-10", urgency: 7, emotionalPressure: 7, status: "at_risk" },
  { id: "d-5", name: "Chase", balance: 358, total: 358, dueDate: "2024-03-15", urgency: 5, emotionalPressure: 6, status: "active" },
  { id: "d-6", name: "Martina", balance: 1400, total: 1400, dueDate: "2024-04-01", urgency: 6, emotionalPressure: 8, status: "active" },
  { id: "d-7", name: "Karielis", balance: 8210, total: 8210, dueDate: "2024-05-05", urgency: 4, emotionalPressure: 9, status: "active" },
  { id: "d-8", name: "Bryan", balance: 500, total: 500, dueDate: "2024-04-10", urgency: 5, emotionalPressure: 4, status: "active" },
  { id: "d-9", name: "Franco", balance: 500, total: 500, dueDate: "2024-06-10", urgency: 3, emotionalPressure: 3, status: "active" },
  { id: "d-10", name: "Placas", balance: 250, total: 250, dueDate: "2024-03-01", urgency: 4, emotionalPressure: 4, status: "active" },
];

const seedPayments: DebtPayment[] = [
  { id: "p-1", debtId: "d-1", amount: 50, date: toDateString(new Date()) },
  { id: "p-2", debtId: "d-4", amount: 100, date: toDateString(new Date()) },
];

const seedRoadmap: RoadmapMonth[] = [
  { id: "r-1", month: "Feb", aggressiveness: 8, incomeTarget: 4100, expenseTarget: 3600, debtPaymentTarget: 600, status: "on_track" },
  { id: "r-2", month: "Mar", aggressiveness: 7, incomeTarget: 4300, expenseTarget: 3500, debtPaymentTarget: 700, status: "planned" },
  { id: "r-3", month: "Apr", aggressiveness: 7, incomeTarget: 4400, expenseTarget: 3400, debtPaymentTarget: 800, status: "planned" },
  { id: "r-4", month: "May", aggressiveness: 6, incomeTarget: 4500, expenseTarget: 3400, debtPaymentTarget: 900, status: "planned" },
  { id: "r-5", month: "Jun", aggressiveness: 6, incomeTarget: 4600, expenseTarget: 3300, debtPaymentTarget: 900, status: "planned" },
  { id: "r-6", month: "Jul", aggressiveness: 5, incomeTarget: 4700, expenseTarget: 3300, debtPaymentTarget: 950, status: "planned" },
  { id: "r-7", month: "Aug", aggressiveness: 5, incomeTarget: 4800, expenseTarget: 3200, debtPaymentTarget: 1000, status: "planned" },
  { id: "r-8", month: "Sep", aggressiveness: 5, incomeTarget: 5000, expenseTarget: 3200, debtPaymentTarget: 1100, status: "planned" },
];

const seedChecklist: ChecklistItem[] = [
  { id: "c-1", title: "Revisar ingresos diarios", category: "Money", done: false },
  { id: "c-2", title: "Pagar deuda prioritaria", category: "Debt", done: false },
  { id: "c-3", title: "Revisar plan de trading", category: "Trading", done: false },
  { id: "c-4", title: "Tiempo personal", category: "Personal", done: false },
];

const seedHabits: Habit[] = [
  { id: "h-1", title: "Registro de gastos", cadence: "daily", streak: 3, completedToday: false },
  { id: "h-2", title: "Revisión de deudas", cadence: "weekly", streak: 2, completedToday: false },
];

// ==================================
// Component
// ==================================
const SKCodexDashboard = () => {
  const [range, setRange] = React.useState("month");
  const [transactions, setTransactions] = React.useState<Transaction[]>(seedTransactions);
  const [fixedExpenses, setFixedExpenses] = React.useState<FixedExpense[]>(seedFixedExpenses);
  const [debts, setDebts] = React.useState<Debt[]>(seedDebts);
  const [payments, setPayments] = React.useState<DebtPayment[]>(seedPayments);
  const [roadmap, setRoadmap] = React.useState<RoadmapMonth[]>(seedRoadmap);
  const [checklist, setChecklist] = React.useState<ChecklistItem[]>(seedChecklist);
  const [habits, setHabits] = React.useState<Habit[]>(seedHabits);
  const [weeklyLogs, setWeeklyLogs] = React.useState<WeeklyReviewLog[]>([]);
  const [invisibleThreshold, setInvisibleThreshold] = React.useState(200);
  const [incomeThreshold, setIncomeThreshold] = React.useState(800);

  const [quickAddOpen, setQuickAddOpen] = React.useState(false);
  const [paymentModal, setPaymentModal] = React.useState<{ open: boolean; debtId?: string }>({ open: false });
  const [roadmapModal, setRoadmapModal] = React.useState<{ open: boolean; month?: RoadmapMonth }>({ open: false });
  const [reviewModalOpen, setReviewModalOpen] = React.useState(false);

  const rangeDates = React.useMemo(() => getRange(range), [range]);
  const filteredTransactions = React.useMemo(
    () => transactions.filter((tx) => withinRange(tx.date, rangeDates)),
    [transactions, rangeDates]
  );

  const incomeTotal = filteredTransactions
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const expenseTotal = filteredTransactions
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const debtPaymentTotal = payments
    .filter((payment) => withinRange(payment.date, rangeDates))
    .reduce((sum, payment) => sum + payment.amount, 0);
  const invisibleTotal = filteredTransactions
    .filter((tx) => tx.type === "expense" && tx.isInvisible)
    .reduce((sum, tx) => sum + tx.amount, 0);
  const freeMoney = incomeTotal - expenseTotal - debtPaymentTotal;
  const debtProgress = calcDebtProgress(debts);

  const cashflowData = React.useMemo(() => groupByPeriod(filteredTransactions, range), [filteredTransactions, range]);
  const expenseByCategory = React.useMemo(() => {
    const map = new Map<string, number>();
    filteredTransactions
      .filter((tx) => tx.type === "expense")
      .forEach((tx) => {
        const key = tx.isInvisible ? "Invisible" : tx.category;
        map.set(key, (map.get(key) ?? 0) + tx.amount);
      });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filteredTransactions]);

  const debtTrendData = React.useMemo(() => {
    return payments
      .filter((payment) => withinRange(payment.date, rangeDates))
      .map((payment) => ({ date: payment.date, amount: payment.amount }))
      .sort((a, b) => (a.date > b.date ? 1 : -1));
  }, [payments, rangeDates]);

  const sortedDebts = [...debts].sort((a, b) => {
    const scoreA = a.urgency * 2 + a.emotionalPressure;
    const scoreB = b.urgency * 2 + b.emotionalPressure;
    return scoreB - scoreA;
  });

  const alerts = {
    activeOverdue: debts.filter(
      (debt) => debt.status === "at_risk" || (debt.dueDate && parseDate(debt.dueDate) < new Date())
    ),
    invisibleHigh: invisibleTotal > invisibleThreshold,
    incomeLow: incomeTotal < incomeThreshold,
    emotionalRisk: false,
  };

  alerts.emotionalRisk = alerts.activeOverdue.length > 0 && freeMoney < 0;

  const weekPlan = React.useMemo(() => getWeekPlan(freeMoney), [freeMoney]);

  const handleQuickAdd = (type: Transaction["type"] | "payment") => {
    if (type === "payment") {
      setPaymentModal({ open: true });
      return;
    }
    setQuickAddOpen(true);
  };

  const addTransaction = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const newTransaction: Transaction = {
      id: `t-${Date.now()}`,
      type: formData.get("type") as "income" | "expense",
      amount: Number(formData.get("amount")),
      category: String(formData.get("category")),
      label: String(formData.get("label")),
      date: String(formData.get("date")),
      isInvisible: formData.get("isInvisible") === "on",
    };
    setTransactions((prev) => [newTransaction, ...prev]);
    await saveTransaction(newTransaction);
    setQuickAddOpen(false);
  };

  const addDebtPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payment: DebtPayment = {
      id: `p-${Date.now()}`,
      debtId: String(formData.get("debtId")),
      amount: Number(formData.get("amount")),
      date: String(formData.get("date")),
    };
    setPayments((prev) => [payment, ...prev]);
    setDebts((prev) =>
      prev.map((debt) =>
        debt.id === payment.debtId
          ? { ...debt, balance: Math.max(0, debt.balance - payment.amount) }
          : debt
      )
    );
    await saveDebtPayment(payment);
    setPaymentModal({ open: false });
  };

  const updateRoadmap = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!roadmapModal.month) return;
    const formData = new FormData(event.currentTarget);
    const updated: RoadmapMonth = {
      ...roadmapModal.month,
      aggressiveness: Number(formData.get("aggressiveness")),
      incomeTarget: Number(formData.get("incomeTarget")),
      expenseTarget: Number(formData.get("expenseTarget")),
      debtPaymentTarget: Number(formData.get("debtPaymentTarget")),
      status: formData.get("status") as RoadmapMonth["status"],
    };
    setRoadmap((prev) => prev.map((month) => (month.id === updated.id ? updated : month)));
    await saveRoadmapMonth(updated);
    setRoadmapModal({ open: false });
  };

  const addWeeklyReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const log: WeeklyReviewLog = {
      id: `w-${Date.now()}`,
      date: toDateString(new Date()),
      answers: [
        String(formData.get("q1")),
        String(formData.get("q2")),
        String(formData.get("q3")),
      ],
    };
    setWeeklyLogs((prev) => [log, ...prev]);
    await saveWeeklyReview(log);
    setReviewModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8">
        <header className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold">Codex Dashboard</h1>
              <p className="text-sm text-slate-400">Zona financiera • {TIME_ZONE}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Select value={range} onValueChange={setRange}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Rango" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="month">Este mes</SelectItem>
                  <SelectItem value="30d">Últimos 30 días</SelectItem>
                  <SelectItem value="90d">Últimos 3 meses</SelectItem>
                  <SelectItem value="year">Este año</SelectItem>
                  <SelectItem value="all">Todo</SelectItem>
                </SelectContent>
              </Select>
              <Dialog open={quickAddOpen} onOpenChange={setQuickAddOpen}>
                <DialogTrigger asChild>
                  <Button className="rounded-full bg-emerald-500 text-slate-950 hover:bg-emerald-400">Quick Add</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Registrar movimiento</DialogTitle>
                  </DialogHeader>
                  <form className="space-y-4" onSubmit={addTransaction}>
                    <div className="grid gap-2">
                      <Label>Tipo</Label>
                      <Select name="type" defaultValue="income">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="income">Ingreso</SelectItem>
                          <SelectItem value="expense">Gasto</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>Monto</Label>
                      <Input name="amount" type="number" step="0.01" required />
                    </div>
                    <div className="grid gap-2">
                      <Label>Categoría</Label>
                      <Input name="category" required />
                    </div>
                    <div className="grid gap-2">
                      <Label>Etiqueta</Label>
                      <Input name="label" required />
                    </div>
                    <div className="grid gap-2">
                      <Label>Fecha</Label>
                      <Input name="date" type="date" defaultValue={toDateString(new Date())} required />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Invisible</Label>
                      <Switch name="isInvisible" />
                    </div>
                    <DialogFooter>
                      <Button type="submit">Guardar</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
              <Dialog open={paymentModal.open} onOpenChange={(open) => setPaymentModal({ open })}>
                <DialogTrigger asChild>
                  <Button variant="outline">Pago deuda</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Registrar pago</DialogTitle>
                  </DialogHeader>
                  <form className="space-y-4" onSubmit={addDebtPayment}>
                    <div className="grid gap-2">
                      <Label>Deuda</Label>
                      <Select name="debtId" defaultValue={paymentModal.debtId ?? debts[0]?.id}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {debts.map((debt) => (
                            <SelectItem key={debt.id} value={debt.id}>
                              {debt.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>Monto</Label>
                      <Input name="amount" type="number" step="0.01" required />
                    </div>
                    <div className="grid gap-2">
                      <Label>Fecha</Label>
                      <Input name="date" type="date" defaultValue={toDateString(new Date())} required />
                    </div>
                    <DialogFooter>
                      <Button type="submit">Guardar pago</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="secondary">Plan 7 días</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Checklist semanal automático</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-3 text-sm">
                    {weekPlan.map((item, index) => (
                      <div key={item} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="h-4 w-4"
                          checked={checklist[index]?.done ?? false}
                          onChange={() =>
                            setChecklist((prev) =>
                              prev.map((task, idx) =>
                                idx === index ? { ...task, done: !task.done } : task
                              )
                            )
                          }
                        />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="flex flex-wrap gap-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="debts">Deudas</TabsTrigger>
            <TabsTrigger value="roadmap">Roadmap</TabsTrigger>
            <TabsTrigger value="checklists">Checklists & Hábitos</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle>Ingreso total</CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-semibold">{formatCurrency(incomeTotal)}</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Gastos totales</CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-semibold">{formatCurrency(expenseTotal)}</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Pagos deuda</CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-semibold">{formatCurrency(debtPaymentTotal)}</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Dinero libre</CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-semibold">{formatCurrency(freeMoney)}</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Gasto invisible</CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-semibold">{formatCurrency(invisibleTotal)}</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Progreso deuda total</CardTitle>
                </CardHeader>
                <CardContent className="text-2xl font-semibold">{debtProgress}%</CardContent>
              </Card>
            </section>

            <section className="grid gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>CashFlow</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cashflowData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="label" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="income" fill="#22c55e" />
                      <Bar dataKey="expense" fill="#ef4444" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Gasto por categoría</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={expenseByCategory} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} fill="#38bdf8" />
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Mini-trend de deuda</CardTitle>
                </CardHeader>
                <CardContent className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={debtTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                      <XAxis dataKey="date" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip />
                      <Area type="monotone" dataKey="amount" stroke="#a855f7" fill="#7c3aed" fillOpacity={0.3} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Alerts Panel</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div className="rounded-lg border border-slate-800 p-3">
                    <p className="font-medium">Atrasos activos</p>
                    {alerts.activeOverdue.length === 0 ? (
                      <p className="text-slate-400">Sin atrasos críticos.</p>
                    ) : (
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-rose-200">
                        {alerts.activeOverdue.map((debt) => (
                          <li key={debt.id}>{debt.name}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="rounded-lg border border-slate-800 p-3">
                    <p className="font-medium">Gasto invisible alto</p>
                    <p className={alerts.invisibleHigh ? "text-rose-300" : "text-emerald-300"}>
                      {alerts.invisibleHigh ? "Supera el umbral" : "Dentro del umbral"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-800 p-3">
                    <p className="font-medium">Ingreso semanal bajo</p>
                    <p className={alerts.incomeLow ? "text-rose-300" : "text-emerald-300"}>
                      {alerts.incomeLow ? "Por debajo del umbral" : "Saludable"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-800 p-3">
                    <p className="font-medium">Riesgo trading emocional</p>
                    <p className={alerts.emotionalRisk ? "text-rose-300" : "text-emerald-300"}>
                      {alerts.emotionalRisk ? "Alto riesgo" : "Controlado"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </section>
          </TabsContent>

          <TabsContent value="debts" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Panel de Deudas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {sortedDebts.map((debt) => {
                  const progress = Math.round(((debt.total - debt.balance) / debt.total) * 100);
                  return (
                    <div key={debt.id} className="rounded-xl border border-slate-800 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-lg font-semibold">{debt.name}</p>
                          <p className="text-sm text-slate-400">Due {debt.dueDate ?? "--"}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-slate-400">Balance</p>
                          <p className="text-lg font-semibold">{formatCurrency(debt.balance)}</p>
                        </div>
                        <Button onClick={() => setPaymentModal({ open: true, debtId: debt.id })}>Registrar pago</Button>
                      </div>
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full bg-emerald-400" style={{ width: `${progress}%` }} />
                      </div>
                      <div className="mt-2 flex justify-between text-xs text-slate-400">
                        <span>Urgencia {debt.urgency}/10</span>
                        <span>Presión {debt.emotionalPressure}/10</span>
                        <span>{progress}% pagado</span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="roadmap" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Roadmap 8 meses</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 lg:grid-cols-4">
                {roadmap.map((month) => (
                  <div key={month.id} className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">{month.month}</h3>
                      <Button size="sm" variant="ghost" onClick={() => setRoadmapModal({ open: true, month })}>
                        Editar
                      </Button>
                    </div>
                    <div className="mt-3 space-y-2 text-sm text-slate-300">
                      <p>Agresividad: {month.aggressiveness}/10</p>
                      <p>Ingreso objetivo: {formatCurrency(month.incomeTarget)}</p>
                      <p>Gasto objetivo: {formatCurrency(month.expenseTarget)}</p>
                      <p>Pago deuda: {formatCurrency(month.debtPaymentTarget)}</p>
                      <p>Estado: {month.status}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Dialog open={roadmapModal.open} onOpenChange={(open) => setRoadmapModal({ open })}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Editar roadmap</DialogTitle>
                </DialogHeader>
                {roadmapModal.month && (
                  <form className="space-y-4" onSubmit={updateRoadmap}>
                    <div className="grid gap-2">
                      <Label>Agresividad</Label>
                      <Input name="aggressiveness" type="number" defaultValue={roadmapModal.month.aggressiveness} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Ingreso objetivo</Label>
                      <Input name="incomeTarget" type="number" defaultValue={roadmapModal.month.incomeTarget} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Gasto objetivo</Label>
                      <Input name="expenseTarget" type="number" defaultValue={roadmapModal.month.expenseTarget} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Pago deuda objetivo</Label>
                      <Input name="debtPaymentTarget" type="number" defaultValue={roadmapModal.month.debtPaymentTarget} />
                    </div>
                    <div className="grid gap-2">
                      <Label>Estado</Label>
                      <Select name="status" defaultValue={roadmapModal.month.status}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="planned">planned</SelectItem>
                          <SelectItem value="on_track">on_track</SelectItem>
                          <SelectItem value="at_risk">at_risk</SelectItem>
                          <SelectItem value="complete">complete</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <DialogFooter>
                      <Button type="submit">Guardar cambios</Button>
                    </DialogFooter>
                  </form>
                )}
              </DialogContent>
            </Dialog>
          </TabsContent>

          <TabsContent value="checklists" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Checklist semanal</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {checklist.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border border-slate-800 p-3">
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-xs text-slate-400">{item.category}</p>
                    </div>
                    <Switch
                      checked={item.done}
                      onCheckedChange={(checked) =>
                        setChecklist((prev) => prev.map((task) => (task.id === item.id ? { ...task, done: checked } : task)))
                      }
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Hábitos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {habits.map((habit) => (
                  <div key={habit.id} className="flex items-center justify-between rounded-lg border border-slate-800 p-3">
                    <div>
                      <p className="font-medium">{habit.title}</p>
                      <p className="text-xs text-slate-400">
                        {habit.cadence} • Racha {habit.streak}
                      </p>
                    </div>
                    <Switch
                      checked={habit.completedToday}
                      onCheckedChange={(checked) =>
                        setHabits((prev) =>
                          prev.map((entry) =>
                            entry.id === habit.id
                              ? {
                                  ...entry,
                                  completedToday: checked,
                                  streak: checked ? entry.streak + 1 : Math.max(0, entry.streak - 1),
                                }
                              : entry
                          )
                        )
                      }
                    />
                  </div>
                ))}
                <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline">Cierre semanal (15 min)</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Cierre semanal</DialogTitle>
                    </DialogHeader>
                    <form className="space-y-4" onSubmit={addWeeklyReview}>
                      <div className="grid gap-2">
                        <Label>¿Qué se logró esta semana?</Label>
                        <Textarea name="q1" required />
                      </div>
                      <div className="grid gap-2">
                        <Label>¿Qué ajustar para la próxima semana?</Label>
                        <Textarea name="q2" required />
                      </div>
                      <div className="grid gap-2">
                        <Label>¿Cómo estuvo tu energía y foco?</Label>
                        <Textarea name="q3" required />
                      </div>
                      <DialogFooter>
                        <Button type="submit">Guardar log</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
                {weeklyLogs.length > 0 && (
                  <div className="rounded-lg border border-slate-800 p-3 text-xs text-slate-400">
                    Último cierre: {weeklyLogs[0].date}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Reglas & Umbrales</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label>Umbral gasto invisible</Label>
                  <Input
                    type="number"
                    value={invisibleThreshold}
                    onChange={(event) => setInvisibleThreshold(Number(event.target.value))}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Umbral ingreso semanal</Label>
                  <Input
                    type="number"
                    value={incomeThreshold}
                    onChange={(event) => setIncomeThreshold(Number(event.target.value))}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Gastos fijos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {fixedExpenses.map((expense) => (
                  <div key={expense.id} className="flex items-center justify-between rounded-lg border border-slate-800 p-3">
                    <div>
                      <p className="font-medium">{expense.label}</p>
                      <p className="text-xs text-slate-400">{expense.cadence}</p>
                    </div>
                    <Input
                      className="w-28"
                      type="number"
                      value={expense.amount}
                      onChange={(event) =>
                        setFixedExpenses((prev) =>
                          prev.map((item) =>
                            item.id === expense.id ? { ...item, amount: Number(event.target.value) } : item
                          )
                        )
                      }
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <footer className="rounded-3xl border border-slate-800 bg-slate-900/40 p-4 text-xs text-slate-400">
          Conecta Firestore usando las funciones stub en la parte superior (loadFromFirestore, saveTransaction, etc.).
        </footer>
      </div>
    </div>
  );
};

export default SKCodexDashboard;
