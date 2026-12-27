"use client";
import { activeStaff } from "@/domain/staff";
import { create } from "zustand";
import { DemoState, Role, Session } from "@/domain/types";
import { Command, CommandResult } from "./contracts/commands";
import { currentActor, expireHolds } from "./mocks/session";
import { effectiveNow } from "@/domain/clock";
import { createCorrelationId, ApiError } from "./contracts/gateway";
import {
  HttpGatewayAdapter,
  isHttpApiEnabled,
  getApiBaseUrl,
} from "./adapters";
import { unitType, initialPrice } from "@/domain/inventory";
import { sound } from "@/lib/sound";
import { createSeed } from "./mocks/seed";
const DATA_KEY = "arvessa.demo.v1",
  SESSION_KEY = "arvessa.session.v1";
interface Store {
  data: DemoState;
  session: Session | null;
  ready: boolean;
  sample: boolean;
  switchDataset: (target: boolean) => Promise<boolean>;
  journey: string;
  chooseJourney: (journey: string) => void;
  notice: string;
  storageWarning: string;
  initialize: () => () => void;
  login: (role: Role, employeeId?: string) => boolean;
  logout: () => void;
  run: (command: Command) => Promise<CommandResult>;
  notify: (message: string) => void;
  expireSession: () => void;
}
const defaults = createSeed(1794700800000);
const SAMPLE_KEY = "arvessa.live.v2",
  MODE_KEY = "arvessa.mode";
let sample = false;
const snapshots = new Map<boolean, DemoState>();
let memoryOnly = false;
let storageMessage = "";
const read = (): DemoState | null => {
  if (memoryOnly) return null;
  try {
    const value = sample
      ? sessionStorage.getItem(SAMPLE_KEY)
      : localStorage.getItem(DATA_KEY);
    if (!value) return null;
    const data = JSON.parse(value);
    if (
      data?.version !== 1 ||
      !Array.isArray(data.properties) ||
      !Array.isArray(data.projects)
    ) {
      throw new Error("unknown-schema");
    }
    // Add fields introduced after the initial demo without reseeding a buyer's records.
    for (const [key, fallback] of Object.entries(defaults)) {
      if (Array.isArray(fallback)) {
        data[key] ??= [];
        if (!Array.isArray(data[key])) throw new Error("invalid-collection");
      }
    }
    for (const key of ["preferences", "cms", "processed"] as const) {
      const existing = data[key];
      if (
        existing != null &&
        (Array.isArray(existing) || typeof existing !== "object")
      ) {
        throw new Error("invalid-settings");
      }
      data[key] = { ...defaults[key], ...existing };
    }
    const restored = data as DemoState;
    for (const defEmp of defaults.employees) {
      const existing = restored.employees.find((e) => e.id === defEmp.id);
      if (!existing) {
        restored.employees.push(structuredClone(defEmp));
      } else {
        existing.personId ??= defEmp.personId;
        existing.title ??= defEmp.title;
        existing.branch ??= defEmp.branch;
        existing.agencyId ??= defEmp.agencyId;
        existing.approvalLimitVnd ??= defEmp.approvalLimitVnd;
        existing.secondaryRoles ??= defEmp.secondaryRoles;
      }
    }
    if ((restored.councilVersion ?? 1) < 2) {
      restored.councilVersion = 2;
      if (!restored.priceProposals?.length) restored.priceProposals = structuredClone(defaults.priceProposals);
      if (!restored.agencyAllocations?.length) restored.agencyAllocations = structuredClone(defaults.agencyAllocations);
      if (!restored.leadDuplicates?.length) restored.leadDuplicates = structuredClone(defaults.leadDuplicates);
      if (!restored.reconciliations?.length) restored.reconciliations = structuredClone(defaults.reconciliations);
      if (!restored.accessRequests?.length) restored.accessRequests = structuredClone(defaults.accessRequests);
    }
    for (const defProp of defaults.priceProposals ?? []) {
      const existingProp = restored.priceProposals?.find((p) => p.id === defProp.id);
      if (
        existingProp &&
        existingProp.status !== "PUBLISHED" &&
        existingProp.effectiveUntil < defProp.effectiveUntil
      ) {
        existingProp.effectiveUntil = defProp.effectiveUntil;
      }
    }
    for (const unit of restored.properties) {
      const project = restored.projects.find((p) => p.id === unit.projectId);
      if (!project) throw new Error("unknown-project");
      unit.type = unitType(unit.number, unit.floor, project.floors);
      const base = initialPrice(unit.number, unit.floor);
      if (Math.abs(unit.price - base) < 0.01) unit.price = base;
      if (unit.projectId === "cedar") {
        if (unit.price === base) unit.price = base + 1_670_000_000;
        if (
          unit.name === `Garden residence ${unit.id}` ||
          unit.name === `Sky residence ${unit.id}`
        ) {
          unit.name = `${unit.number === 4 ? "Canopy villa" : "Courtyard residence"} ${unit.id}`;
        }
        if (unit.view === "Sông" || unit.view === "Vườn") {
          unit.view = unit.number % 2 ? "Hồ Tây" : "Vườn thiền";
        }
      } else if (unit.projectId === "horizon") {
        if (unit.price === base) unit.price = base + 2_420_000_000;
        if (
          unit.name === `Garden residence ${unit.id}` ||
          unit.name === `Sky residence ${unit.id}`
        ) {
          unit.name = `${unit.number === 4 ? "Ocean penthouse" : "Bayfront residence"} ${unit.id}`;
        }
        if (unit.view === "Sông" || unit.view === "Vườn") {
          unit.view = unit.number % 2 ? "Biển Sơn Trà" : "Vịnh biển";
        }
      }
      if (!Number.isSafeInteger(unit.price) || unit.price < 0)
        throw new Error("invalid-price");
    }
    return restored;
  } catch {
    memoryOnly = true;
    storageMessage =
      "Chưa đọc được bản lưu trên thiết bị. Bản lưu được giữ nguyên. Thay đổi trong phiên này chỉ lưu trong bộ nhớ.";
    return null;
  }
};
const persist = (data: DemoState) => {
  if (memoryOnly) return storageMessage;
  try {
    if (sample) sessionStorage.setItem(SAMPLE_KEY, JSON.stringify(data));
    else localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return "";
  } catch {
    memoryOnly = true;
    storageMessage =
      "Trình duyệt không cho lưu dữ liệu. Phiên demo hiện chỉ được giữ trong bộ nhớ.";
    return storageMessage;
  }
};
const journeyKey=(session:Session)=>"arvessa.record."+Number(sample)+"."+session.id;
function restoredRecord(session:Session|null,data:DemoState) {
  if(session?.role!=="buyer") return "";
  try {
    const id=sessionStorage.getItem(journeyKey(session));
    return id && data.reservations.some(r=>r.id===id && r.buyerId===session.id)?id:"";
  } catch { return ""; }
}
let queue: Promise<unknown> = Promise.resolve();
export const useDemo = create<Store>((set, get) => ({
  data: structuredClone(defaults),
  session: null,
  ready: false,
  journey: "",
  chooseJourney: (journey) => {
    const {session}=get();
    if (session?.role!=="buyer") return;
    try {sessionStorage.setItem(journeyKey(session),journey)} catch { /* memory only */ }
    set({journey});
  },
  sample: false,
  switchDataset: async (target) => {
    if (target === sample) return true;
    const origin = get().session;
    try {
      const fixture = target
        ? (await import("./mocks/engine")).executeCommand(
            createSeed(),
            { type: "reset", confirmed: true, sample: "live-ops" },
            { role: "admin", id: "staff-admin" },
          ).state
        : undefined;
      if (target === sample || get().session !== origin) return false;
      snapshots.set(sample, get().data);
      sample = target;
      const data = read() ?? snapshots.get(target) ?? fixture ?? createSeed();
      try {
        sessionStorage.setItem(MODE_KEY, target ? "sample" : "main");
      } catch {}
      const previous = get().session;
      get().logout();
      expireHolds(data, effectiveNow(data.demoClock));
      set({
        sample,
        data,
        journey: "",
        storageWarning: persist(data),
        notice: target
          ? "Live Ops · Dữ liệu mẫu trong thẻ này."
          : "Đã trở về dữ liệu chính.",
      });
      if (previous && currentActor(data, previous))
        get().login(previous.role, previous.id);
      return true;
    } catch {
      get().notify("Không thể nạp dữ liệu. Vui lòng thử lại.");
      return false;
    }
  },
  notice: "",
  storageWarning: "",
  initialize: () => {
    try {
      sample = sessionStorage.getItem(MODE_KEY) === "sample";
    } catch {}
    const data = read() || createSeed();
    expireHolds(data, effectiveNow(data.demoClock));
    let session: Session | null = null;
    try {
      session = JSON.parse(
        sessionStorage.getItem(SESSION_KEY) || "null",
      ) as Session | null;
      if (
        session &&
        (session.expiresAt <= Date.now() || !currentActor(data, session))
      ) {
        session = null;
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {}
    set({ sample, data, session, journey:restoredRecord(session,data), ready: true, storageWarning: persist(data) });
    const onStorage = (e: StorageEvent) => {
      if (!sample && e.key === DATA_KEY) {
        const d = read();
        if (d) {
          const active = get().session;
          if (active && !currentActor(d, active)) get().expireSession();
          set({ data: d });
        }
      }
    };
    window.addEventListener("storage", onStorage);
    const timer = window.setInterval(() => {
      const current = get();
      if (current.session && current.session.expiresAt <= Date.now()) {
        get().logout();
        set({ notice: "Phiên demo đã hết hạn. Vui lòng đăng nhập lại." });
      }
      if (
        current.data.reservations.some(
          (r) =>
            [
              "TEMPORARILY_HELD",
              "EXTENSION_REQUESTED",
              "PAYMENT_PENDING",
              "PAYMENT_FAILED",
            ].includes(r.status) &&
            r.expiresAt <= effectiveNow(current.data.demoClock),
        )
      ) {
        const expire = () => {
          const next = read() || structuredClone(get().data);
          expireHolds(next, effectiveNow(next.demoClock));
          set({ data: next, storageWarning: persist(next) });
        };
        if (navigator.locks)
          void navigator.locks.request("arvessa-demo", expire);
        else expire();
      }
    }, 1000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", onStorage);
    };
  },
  login: (role, employeeId) => {
    const candidates = activeStaff(get().data.employees, role);
    const staffId = employeeId ?? candidates[0]?.id ?? "staff-" + role;
    const employee = candidates.find((e) => e.id === staffId);
    if (role !== "buyer" && !employee) {
      set({
        notice:
          "Chưa có nhân viên phù hợp. Vui lòng chọn lại nhân viên tại trang đăng nhập.",
      });
      return false;
    }
    const session: Session = {
      role,
      id: role === "buyer" ? "buyer-demo" : staffId,
      personId:
        role === "buyer"
          ? "person-minh-anh"
          : employee?.personId ?? `person-${staffId}`,
      agencyId: employee?.agencyId,
      title: employee?.title,
      department: employee?.team,
      name:
        role === "buyer"
          ? get().data.customers.find((c) => c.id === "buyer-demo")?.name ||
            "Minh Anh"
          : employee?.name || "ARVESSA Demo",
      accessRevision: employee?.accessRevision ?? 0,
      expiresAt: Date.now() + 3600000,
    };
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {}
    set({ session, journey: restoredRecord(session,get().data), notice: "" });
    return true;
  },
  logout: () => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {}
    set({ session: null });
  },
  expireSession: () => {
    get().logout();
    set({ notice: "Phiên demo đã hết hạn. Dữ liệu công việc vẫn được giữ." });
  },
  notify: (notice) => set({ notice }),
  run: async (command) => {
    const dataset = sample;
    const origin = get().session;
    const { executeCommand } = await import("./mocks/engine");
    const execute = async () => {
      if (["hold", "pay", "reconcile", "approve"].includes(command.type))
        await new Promise((resolve) => setTimeout(resolve, 160));
      const work = () => {
        const session = get().session;
        if (dataset !== sample || origin !== session)
          throw new Error(
            "Phiên thao tác đã thay đổi. Vui lòng thực hiện lại.",
          );
        if (session && session.expiresAt <= Date.now()) {
          get().logout();
          throw new Error("Phiên đã hết hạn. Đăng nhập lại để tiếp tục.");
        }
        const publicCommands = [
          "favorite",
          "compare",
          "view",
          "search",
          "preferences",
          "inquiry",
        ];
        if (!session && !publicCommands.includes(command.type))
          throw new Error("Vui lòng đăng nhập demo để tiếp tục.");
        const latest = read() || get().data;
        if (session && !currentActor(latest, session)) {
          get().expireSession();
          throw Error("403 · Quyền đã thay đổi. Vui lòng đăng nhập lại.");
        }
        const actor = session || { role: "buyer" as Role, id: "buyer-demo" };
        if (!sample && isHttpApiEnabled()) {
          const adapter = new HttpGatewayAdapter(getApiBaseUrl());
          const idempotencyKey =
            "key" in command && typeof command.key === "string"
              ? command.key
              : createCorrelationId("idem");
          return adapter.execute({
            organizationId: latest.organizationId || "arvessa-premier",
            correlationId: createCorrelationId("corr"),
            idempotencyKey,
            actor,
            command,
          });
        }
        let state: DemoState;
        let result: CommandResult;
        try {
          ({ state, result } = executeCommand(latest, command, actor));
        } catch (error) {
          sound("action.error");
          throw ApiError.fromMessage(
            error instanceof Error ? error.message : "Lỗi xử lý mô phỏng.",
          );
        }
        if (session && !currentActor(state, session)) get().logout();
        if (!["view", "preferences", "search"].includes(command.type)) {
          sound(
            [
              "hold",
              "pay",
              "reconcile",
              "approve",
              "contract",
              "deposit",
            ].includes(command.type)
              ? "success"
              : "selection",
          );
        }
        set({
          data: state,
          notice:
            command.type === "view" || command.type === "preferences"
              ? get().notice
              : result.message,
          storageWarning: persist(state),
        });
        return result;
      };
      return navigator.locks
        ? navigator.locks.request("arvessa-demo", work)
        : work();
    };
    const result = queue.then(execute, execute);
    queue = result.catch(() => undefined);
    return result;
  },
}));
