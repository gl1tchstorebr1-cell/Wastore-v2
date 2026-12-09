export type PlatformRole = 'platform_owner' | 'platform_support';

export type PlatformRoleStatus = 'active' | 'revoked';

export type StoreMemberRole =
  | 'store_owner'
  | 'store_admin'
  | 'manager'
  | 'attendant'
  | 'cashier';

export type StoreMemberStatus = 'invited' | 'active' | 'suspended' | 'removed';

export type StoreRole = PlatformRole | StoreMemberRole;

export type AppPermission =
  | 'store:read'
  | 'store:write'
  | 'store:domains:manage'
  | 'catalog:read'
  | 'catalog:write'
  | 'orders:read'
  | 'orders:manage'
  | 'orders:payment'
  | 'finance:read'
  | 'finance:manage'
  | 'team:read'
  | 'team:manage'
  | 'settings:read'
  | 'settings:write'
  | 'platform:read'
  | 'platform:manage';

export type TenantStatus = 'pending_setup' | 'trial' | 'active' | 'suspended' | 'canceled';

export type StoreSegment =
  | 'alimentacao'
  | 'moda'
  | 'servicos'
  | 'varejo'
  | 'saude'
  | 'beleza'
  | 'outros';

export type StoreOnboardingSource = 'manual' | 'self_service';

export type PlanCode = 'free' | 'starter' | 'pro' | 'enterprise';

export type PlanActivationStatus = 'free' | 'pending_payment' | 'trial_limited' | 'active_paid';

export type OwnerActivationStatus = 'pending_invite' | 'active';

export type OwnerInvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

export type StoreDomainType = 'subdomain' | 'custom';

export type StoreDomainVerificationStatus = 'pending' | 'verified' | 'failed' | 'disabled';

export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
}

export interface UserStoreMembership {
  membershipId: string;
  storeId: string;
  storeName: string;
  storeSlug: string;
  storeStatus: TenantStatus;
  role: StoreMemberRole;
  status: StoreMemberStatus;
  permissions: AppPermission[];
}

export interface AuthAccessContext {
  user: AuthUserSummary;
  platformRole: PlatformRole | null;
  platformPermissions: AppPermission[];
  memberships: UserStoreMembership[];
}

export interface StoreMemberWithProfile {
  id: string;
  store_id: string;
  user_id: string;
  role: StoreMemberRole;
  status: StoreMemberStatus;
  full_name: string;
  phone: string | null;
  email: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileRecord {
  id: string;
  full_name: string;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlatformRoleRecord {
  user_id: string;
  role: PlatformRole;
  status: PlatformRoleStatus;
  granted_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoreRecord {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  owner_id: string | null;
  commercial_name?: string | null;
  responsible_name?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  business_document?: string | null;
  segment?: StoreSegment;
  onboarding_source?: StoreOnboardingSource;
  selected_plan_code?: PlanCode;
  plan_activation_status?: PlanActivationStatus;
  paid_features_enabled?: boolean;
  trial_ends_at?: string | null;
  owner_activation_status?: OwnerActivationStatus;
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoreOnboardingInput {
  commercialName: string;
  responsibleName: string;
  email: string;
  phone: string;
  businessDocument?: string | null;
  segment: StoreSegment;
  storeName: string;
  slug: string;
  selectedPlanCode?: PlanCode;
  initialStatus?: 'pending_setup' | 'trial';
}

export interface ManualStoreOnboardingInput extends StoreOnboardingInput {
  generateInviteIfUnregistered?: boolean;
}

export interface SlugAvailabilityResult {
  slug: string;
  normalizedSlug: string;
  available: boolean;
  reason?: 'invalid_format' | 'reserved' | 'already_taken';
  suggestions: string[];
}

export interface StoreOwnerInvitationSummary {
  id: string;
  storeId: string;
  invitedEmail: string;
  responsibleName: string;
  status: OwnerInvitationStatus;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
}

export interface StoreOwnerInvitationPreview {
  invitationId: string;
  storeId: string;
  storeName: string;
  commercialName: string | null;
  storeSlug: string;
  storeStatus: TenantStatus;
  responsibleName: string;
  maskedEmail: string;
  status: OwnerInvitationStatus;
  expiresAt: string;
  isExpired: boolean;
}

export interface StoreOnboardingResult {
  store: StoreRecord;
  settings: StoreSettingsRecord;
  ownerLinked: boolean;
  ownerRole: StoreMemberRole | null;
  invitation: {
    id: string;
    invitedEmail: string;
    expiresAt: string;
    activationToken: string;
    activationPath: string;
  } | null;
  planNotice: string;
}

export interface OnboardingPlanCatalogItem {
  code: PlanCode;
  name: string;
  description: string;
  monthlyPriceCents: number;
  isPaid: boolean;
  trialDays: number;
  highlights: string[];
}

export interface StoreMemberRecord {
  id: string;
  store_id: string;
  user_id: string;
  role: StoreMemberRole;
  status: StoreMemberStatus;
  created_at: string;
  updated_at: string;
}

export type AllowedStoreFont =
  | 'DM Sans'
  | 'Inter'
  | 'Poppins'
  | 'Roboto'
  | 'Montserrat'
  | 'Open Sans'
  | 'Plus Jakarta Sans'
  | 'Lato'
  | 'Outfit'
  | 'Manrope'
  | 'Playfair Display'
  | 'Lora'
  | 'Space Grotesk'
  | 'Cormorant Garamond'
  | 'Jost';

export type StoreAssetKind = 'logo' | 'favicon' | 'builder_asset';

export interface StoreAppearanceConfig {
  headerStyle?: 'solid' | 'minimal' | 'banner';
  cardRadius?: 'sm' | 'md' | 'lg' | 'xl';
  buttonRadius?: 'sm' | 'md' | 'lg' | 'full';
  layoutType?: 'grid' | 'list';
  showCategoryIcons?: boolean;
  showStoreDescription?: boolean;
  tagline?: string;
  bannerUrl?: string | null;
  [key: string]: unknown;
}

export interface StoreGeneralConfig {
  whatsapp?: string;
  address?: string;
  description?: string;
  minOrderValue?: number;
  estimatedDeliveryTime?: string;
  currency?: string;
  timezone?: string;
  [key: string]: unknown;
}

export interface StoreSettingsRecord {
  id: string;
  store_id: string;
  logo_url: string | null;
  favicon_url?: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  background_color?: string;
  text_color?: string;
  font_family: string;
  appearance_config: StoreAppearanceConfig;
  general_config: StoreGeneralConfig;
  created_at: string;
  updated_at: string;
}

export interface StoreDomainRecord {
  id: string;
  store_id: string;
  hostname: string;
  domain_type: StoreDomainType;
  verification_status: StoreDomainVerificationStatus;
  verification_token?: string | null;
  is_primary: boolean;
  verified_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface StoreVisualIdentity {
  storeId: string;
  slug: string;
  storeName: string;
  commercialName: string;
  status: TenantStatus;
  segment: StoreSegment;
  logoUrl: string | null;
  faviconUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: AllowedStoreFont;
  appearance: {
    headerStyle: 'solid' | 'minimal' | 'banner';
    cardRadius: 'sm' | 'md' | 'lg' | 'xl';
    buttonRadius: 'sm' | 'md' | 'lg' | 'full';
    layoutType: 'grid' | 'list';
    showCategoryIcons: boolean;
    showStoreDescription: boolean;
    tagline: string;
  };
  publicContact: {
    whatsapp: string | null;
    description: string | null;
  };
  updatedAt: string;
}

export interface UpdateStoreBrandingInput {
  commercialName?: string;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  fontFamily?: AllowedStoreFont;
  appearance?: Partial<StoreVisualIdentity['appearance']>;
}

export interface UploadedBrandingAssetResult {
  kind: StoreAssetKind;
  bucket: string;
  storagePath: string;
  publicUrl: string;
  mimeType: string;
  sizeBytes: number;
  storageProvider: 'supabase_storage';
}

export type PublicStoreResolutionMethod = 'route_slug' | 'verified_domain' | 'subdomain';

export interface PublicStoreResolutionResult {
  resolvedBy: PublicStoreResolutionMethod;
  hostname: string | null;
  identity: StoreVisualIdentity;
  publishedBuilderConfig?: import('./builder.ts').StoreBuilderDocument | null;
}

export type StoreResolutionSource =
  | 'route_param'
  | 'header_id'
  | 'header_slug'
  | 'hostname'
  | 'default_membership';

export interface AuthorizedStoreContext {
  store: StoreRecord;
  settings: StoreSettingsRecord | null;
  domains: StoreDomainRecord[];
  role: StoreMemberRole | null;
  platformRole: PlatformRole | null;
  permissions: AppPermission[];
  resolvedBy: StoreResolutionSource;
  rlsEnforced: boolean;
}

export interface TenantSummary {
  id: string;
  slug: string;
  name: string;
  status: TenantStatus;
  customDomain?: string | null;
}

export interface StoreMember {
  id: string;
  store_id: string;
  user_id: string;
  role: StoreMemberRole;
  active: boolean;
  createdAt: string;
}

export interface PlanLimits {
  maxProducts: number;
  maxCategories: number;
  maxBanners: number;
  maxTeamMembers: number;
  customDomainEnabled: boolean;
  loyaltyEnabled: boolean;
  couponsEnabled: boolean;
}

export interface Plan {
  id: string;
  code: string;
  name: string;
  description?: string;
  monthlyPriceCents: number;
  limits: PlanLimits;
  active: boolean;
}

export interface Subscription {
  id: string;
  store_id: string;
  plan_id: string;
  status: SubscriptionStatus;
  trialEndsAt?: string | null;
  currentPeriodEnd?: string | null;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
  requestId?: string;
}

export interface ApiErrorResponse {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  requestId?: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

// =============================================================================
// FASE 4 — SUPER ADMIN (exclusivo platform_owner)
// =============================================================================

export type PlatformBillingMode = 'manual' | 'hybrid' | 'automated';

export type PlatformAuditTargetType =
  | 'store'
  | 'user'
  | 'store_member'
  | 'platform_role'
  | 'platform_settings'
  | 'invitation';

export type SuperAdminStoreStatusAction = 'activate' | 'suspend' | 'reactivate' | 'cancel';

export interface PlatformSettingsRecord {
  id: string;
  singleton_key: 'global';
  platform_name: string;
  support_email: string | null;
  support_whatsapp: string | null;
  root_domain: string;
  default_trial_days: number;
  allow_self_service_signup: boolean;
  default_plan_code: PlanCode;
  billing_mode: PlatformBillingMode;
  maintenance_mode: boolean;
  terms_url: string | null;
  privacy_url: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface UpdatePlatformSettingsInput {
  platformName?: string;
  supportEmail?: string | null;
  supportWhatsapp?: string | null;
  rootDomain?: string;
  defaultTrialDays?: number;
  allowSelfServiceSignup?: boolean;
  defaultPlanCode?: PlanCode;
  billingMode?: PlatformBillingMode;
  maintenanceMode?: boolean;
  termsUrl?: string | null;
  privacyUrl?: string | null;
}

export interface PlatformAuditLogRecord {
  id: string;
  actor_user_id: string;
  actor_email: string | null;
  action: string;
  target_type: PlatformAuditTargetType;
  target_id: string | null;
  target_label: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface SuperAdminStoreListItem {
  id: string;
  name: string;
  commercial_name: string | null;
  slug: string;
  status: TenantStatus;
  owner_id: string;
  owner_email: string | null;
  responsible_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  business_document: string | null;
  segment: StoreSegment;
  onboarding_source: StoreOnboardingSource;
  selected_plan_code: PlanCode;
  plan_activation_status: PlanActivationStatus;
  paid_features_enabled: boolean;
  trial_ends_at: string | null;
  owner_activation_status: OwnerActivationStatus;
  members_count: number;
  domains_count: number;
  created_at: string;
  updated_at: string;
}

export interface SuperAdminStoreDetail {
  store: SuperAdminStoreListItem;
  settings: StoreSettingsRecord | null;
  domains: StoreDomainRecord[];
  members: StoreMemberWithProfile[];
  pendingInvitations: Array<{
    id: string;
    invited_email: string;
    invited_name: string;
    status: 'pending' | 'accepted' | 'expired' | 'revoked';
    expires_at: string;
    created_at: string;
  }>;
}

export interface UpdateSuperAdminStoreInput {
  name?: string;
  commercialName?: string;
  responsibleName?: string;
  contactEmail?: string;
  contactPhone?: string;
  businessDocument?: string | null;
  segment?: StoreSegment;
  selectedPlanCode?: PlanCode;
  planActivationStatus?: PlanActivationStatus;
  paidFeaturesEnabled?: boolean;
  trialEndsAt?: string | null;
}

export interface SuperAdminUserRecord {
  id: string;
  email: string | null;
  fullName: string;
  phone: string | null;
  createdAt: string;
  platformRole: PlatformRole | null;
  platformRoleStatus: 'active' | 'revoked' | null;
  memberships: Array<{
    membershipId: string;
    storeId: string;
    storeName: string;
    storeSlug: string;
    storeStatus: TenantStatus;
    role: StoreMemberRole;
    status: StoreMemberStatus;
  }>;
}

export interface SuperAdminPlanBreakdown {
  planCode: PlanCode;
  planName: string;
  monthlyPriceCents: number;
  totalStores: number;
  activePaidStores: number;
  trialStores: number;
  pendingPaymentStores: number;
  freeStores: number;
}

export interface SuperAdminDashboardSummary {
  metrics: {
    totalStores: number;
    activeStores: number;
    trialStores: number;
    pendingSetupStores: number;
    suspendedStores: number;
    canceledStores: number;
    totalUsers: number;
    activeMemberships: number;
    verifiedDomains: number;
  };
  planBreakdown: SuperAdminPlanBreakdown[];
  recentStores: SuperAdminStoreListItem[];
  recentAuditLogs: PlatformAuditLogRecord[];
}

export interface SuperAdminPlansOverview {
  billingMode: PlatformBillingMode;
  plans: OnboardingPlanCatalogItem[];
  breakdown: SuperAdminPlanBreakdown[];
  stores: SuperAdminStoreListItem[];
}

