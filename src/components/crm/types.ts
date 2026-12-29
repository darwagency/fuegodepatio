import type { QuoteDocumentV1 } from "@/lib/cotizador/types";
import type {
  ActivityType,
  ClientType,
  CrmQuoteStatus,
  DealPriority,
  DealStage,
  LeadSource,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from "@/lib/crm/constants";

export interface CrmUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface CrmClientRow {
  id: number;
  name: string;
  company: string;
  rut: string;
  phone: string;
  email: string;
  comuna: string;
  clientType: ClientType;
  source: LeadSource;
  notes: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  dealsCount: number;
  quotesCount: number;
  totalValueClp: number;
  collectedClp: number;
}

export interface CrmDealRow {
  id: number;
  clientId: number;
  clientName: string;
  clientCompany: string;
  clientPhone: string;
  clientEmail: string;
  title: string;
  stage: DealStage;
  priority: DealPriority;
  eventType: string;
  eventTypeCustom: string;
  eventDate: string | null;
  timeRange: string;
  comuna: string;
  venueName: string;
  workSpace: string;
  pax: number;
  channel: string;
  interestedGastronomy: string[];
  interestedExtras: string[];
  estimatedValueClp: number;
  nextFollowUpAt: string | null;
  lostReason: string;
  notes: string;
  isDemo: boolean;
  quotesCount: number;
  latestQuoteId: number | null;
  latestQuoteNumber: string | null;
  latestQuoteStatus: CrmQuoteStatus | null;
  latestQuoteTotalClp: number;
  meatTotalKg: number;
  totalBocados: number;
  totalStaff: number;
  paidClp: number;
  scheduledPaymentsClp: number;
  createdAt: string;
  updatedAt: string;
}

export interface CrmQuoteRow {
  id: number;
  quoteNumber: string;
  version: number;
  clientId: number | null;
  dealId: number | null;
  dealTitle: string | null;
  dealStage: DealStage | null;
  status: CrmQuoteStatus;
  format: string;
  eventTitle: string;
  clientName: string;
  eventDate: string | null;
  pax: number;
  location: string;
  netoClp: number;
  ivaClp: number;
  totalClp: number;
  pricePerPaxClp: number;
  includeIva: boolean;
  meatTotalKg: number;
  totalBocados: number;
  totalStaff: number;
  isDemo: boolean;
  sentAt: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  documentJson?: QuoteDocumentV1;
}

export interface CrmPaymentRow {
  id: number;
  dealId: number;
  dealTitle: string;
  eventDate: string | null;
  clientId: number;
  clientName: string;
  clientPhone: string;
  quoteId: number | null;
  quoteNumber: string | null;
  label: string;
  percentage: number | null;
  amountClp: number;
  dueDate: string | null;
  paidAt: string | null;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  reference: string;
  notes: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CrmActivityRow {
  id: number;
  dealId: number;
  dealTitle?: string;
  clientId: number;
  clientName?: string;
  quoteId: number | null;
  type: ActivityType;
  title: string;
  body: string;
  dueAt: string | null;
  completedAt: string | null;
  isDemo: boolean;
  createdByName: string | null;
  createdAt: string;
}

export interface DashboardData {
  kpis: {
    activePipelineClp: number;
    activeDealsCount: number;
    confirmedDealsCount: number;
    confirmedPaxTotal: number;
    conversionRate: number;
    averageTicketClp: number;
    collectedClp: number;
    pendingClp: number;
    overdueClp: number;
    totalClients: number;
    totalQuotes: number;
    openLeadsCount: number;
  };
  stageCounts: Array<{
    stage: DealStage;
    count: number;
    totalValueClp: number;
  }>;
  upcomingEvents: CrmDealRow[];
  recentLeads: CrmDealRow[];
  openTasks: CrmActivityRow[];
  hasDemoData: boolean;
  demoDealId: number | null;
}

export interface HealthSnapshot {
  ok: boolean;
  provider?: string;
  database?: string;
  pgVersion?: string;
  serverTime?: string;
  latencyMs?: number;
  counts?: {
    clients: number;
    deals: number;
    quotes: number;
    payments: number;
    activities: number;
    users: number;
    demoRecords: number;
  };
  error?: string;
}
