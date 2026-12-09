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

export type StoreDomainType = 'subdomain' | 'custom';

export type StoreDomainVerificationStatus = 'pending' | 'verified' | 'failed' | 'disabled';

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
  created_by?: string | null;
  created_at: string;
  updated_at: string;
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

export type PublicStoreResolutionMethod = 'single_store' | 'route_slug' | 'verified_domain' | 'subdomain';

export interface PublicStoreResolutionResult {
  resolvedBy: PublicStoreResolutionMethod;
  hostname: string | null;
  identity: StoreVisualIdentity;
  publishedBuilderConfig?: import('./builder.ts').StoreBuilderDocument | null;
}

export type StoreResolutionSource =
  | 'single_store_env'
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

