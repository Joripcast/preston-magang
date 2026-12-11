import { buildBridgeHeaders, getDerbyBaseUrl } from "@/lib/bridge";

export interface DerbyKnowledgeItem {
  id: string;
  title: string;
  kind: string;
  url: string;
  summary?: string;
  tags?: string[];
}

export interface DerbyMaintenanceItem {
  id: string;
  appName: string;
  status: "NEEDS_MAINTAINER" | "HANDOVER_PENDING" | string;
  division?: string;
  techStack?: string[];
  urgency?: string;
  maintainerEmail?: string;
  url?: string;
}

export interface DerbyReadinessSummary {
  available: boolean;
  playbookProgressPercent: number;
  completedModules: number;
  totalModules: number;
  handoverStatus: string;
  handoverCode: string | null;
  checksumSha256: string | null;
  updatedAt: string | null;
}

async function fetchFromDerby<T>(pathWithQuery: string): Promise<{
  available: boolean;
  data: T | null;
}> {
  const baseUrl = getDerbyBaseUrl();
  const targetUrl = `${baseUrl}${pathWithQuery}`;
  const headers = buildBridgeHeaders("", { source: "PRESTON" });

  try {
    const res = await fetch(targetUrl, {
      method: "GET",
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) {
      return { available: false, data: null };
    }
    const json = (await res.json()) as { success?: boolean; data?: T } & T;
    const payload = (json && typeof json === "object" && "data" in json && json.data !== undefined
      ? json.data
      : json) as T;
    return { available: true, data: payload };
  } catch {
    return { available: false, data: null };
  }
}

export async function searchDerbyKnowledge(
  query: string,
  tag?: string
): Promise<{ available: boolean; items: DerbyKnowledgeItem[] }> {
  const q = query.trim();
  if (!q) return { available: true, items: [] };

  const params = new URLSearchParams({ q });
  if (tag && tag.trim()) params.set("tag", tag.trim());

  const resp = await fetchFromDerby<{ items?: DerbyKnowledgeItem[] } | DerbyKnowledgeItem[]>(
    `/api/v1/bridge/search?${params.toString()}`
  );

  if (!resp.available || !resp.data) {
    return { available: false, items: [] };
  }

  const rawItems = Array.isArray(resp.data)
    ? resp.data
    : Array.isArray(resp.data.items)
      ? resp.data.items
      : [];

  const baseUrl = getDerbyBaseUrl();
  const items = rawItems.slice(0, 6).map((item, idx) => ({
    id: String(item.id ?? idx),
    title: String(item.title ?? "Panduan DERBY"),
    kind: String(item.kind ?? "PLAYBOOK"),
    url: item.url?.startsWith("http")
      ? item.url
      : `${baseUrl}${item.url?.startsWith("/") ? item.url : `/${item.url ?? ""}`}`,
    summary: item.summary ? String(item.summary) : undefined,
    tags: Array.isArray(item.tags) ? item.tags.map(String) : undefined,
  }));

  return { available: true, items };
}

export async function fetchDerbyMaintenanceDemand(): Promise<{
  available: boolean;
  items: DerbyMaintenanceItem[];
}> {
  const resp = await fetchFromDerby<{ items?: DerbyMaintenanceItem[] } | DerbyMaintenanceItem[]>(
    `/api/v1/bridge/applications?status=NEEDS_MAINTAINER,HANDOVER_PENDING`
  );

  if (!resp.available || !resp.data) {
    return { available: false, items: [] };
  }

  const rawItems = Array.isArray(resp.data)
    ? resp.data
    : Array.isArray(resp.data.items)
      ? resp.data.items
      : [];

  const baseUrl = getDerbyBaseUrl();
  const items: DerbyMaintenanceItem[] = rawItems.map((item, idx) => ({
    id: String(item.id ?? idx),
    appName: String(item.appName ?? "Aplikasi Internal"),
    status: String(item.status ?? "NEEDS_MAINTAINER"),
    division: item.division ? String(item.division) : undefined,
    techStack: Array.isArray(item.techStack)
      ? item.techStack.map(String)
      : undefined,
    urgency: item.urgency ? String(item.urgency) : undefined,
    maintainerEmail: item.maintainerEmail ? String(item.maintainerEmail) : undefined,
    url: item.url
      ? item.url.startsWith("http")
        ? item.url
        : `${baseUrl}${item.url.startsWith("/") ? item.url : `/${item.url}`}`
      : undefined,
  }));

  return { available: true, items };
}

export async function fetchDerbyInternReadiness(params: {
  email?: string;
  internId?: string;
}): Promise<DerbyReadinessSummary> {
  const sp = new URLSearchParams();
  if (params.email) sp.set("email", params.email);
  if (params.internId) sp.set("internId", params.internId);

  const resp = await fetchFromDerby<Partial<DerbyReadinessSummary>>(
    `/api/v1/bridge/readiness?${sp.toString()}`
  );

  if (!resp.available || !resp.data) {
    return {
      available: false,
      playbookProgressPercent: 0,
      completedModules: 0,
      totalModules: 0,
      handoverStatus: "UNKNOWN",
      handoverCode: null,
      checksumSha256: null,
      updatedAt: null,
    };
  }

  return {
    available: true,
    playbookProgressPercent: Number(resp.data.playbookProgressPercent ?? 0),
    completedModules: Number(resp.data.completedModules ?? 0),
    totalModules: Number(resp.data.totalModules ?? 0),
    handoverStatus: String(resp.data.handoverStatus ?? "DRAFT"),
    handoverCode: resp.data.handoverCode ? String(resp.data.handoverCode) : null,
    checksumSha256: resp.data.checksumSha256
      ? String(resp.data.checksumSha256)
      : null,
    updatedAt: resp.data.updatedAt ? String(resp.data.updatedAt) : null,
  };
}

export interface DerbyKnowledgeTransferCitation {
  id: string;
  title: string;
  summary: string;
  contentMd: string;
  docType: string;
  status: string;
  cohortTrack: string | null;
  cohortBatch: string | null;
  divisionCode: string | null;
  tags: string[];
  externalUrl: string | null;
  upvotes: number;
  createdAt: string;
  updatedAt: string;
  author: { name: string; email: string } | null;
  verifiedBy: { name: string } | null;
}

export async function listDerbyKnowledgeTransfers(params?: {
  q?: string;
  docType?: string;
  status?: string;
}): Promise<{ available: boolean; items: DerbyKnowledgeTransferCitation[] }> {
  const sp = new URLSearchParams();
  if (params?.q) sp.set("q", params.q);
  if (params?.docType) sp.set("docType", params.docType);
  if (params?.status) sp.set("status", params.status);

  const queryStr = sp.toString();
  const resp = await fetchFromDerby<{ items?: DerbyKnowledgeTransferCitation[] }>(
    `/api/v1/bridge/knowledge-transfers${queryStr ? `?${queryStr}` : ""}`
  );

  if (!resp.available || !resp.data) {
    return { available: false, items: [] };
  }

  const rawItems = Array.isArray(resp.data.items) ? resp.data.items : [];
  return {
    available: true,
    items: rawItems,
  };
}
