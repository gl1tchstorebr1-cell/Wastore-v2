import React, { createContext, useContext, useMemo } from 'react';
import type { TenantSummary } from '@shared';

interface TenantContextValue {
  tenant: TenantSummary;
  isMultiTenantResolved: boolean;
}

const DEFAULT_TENANT: TenantSummary = {
  id: '1',
  slug: 'minha-loja',
  name: 'Minha Loja',
  status: 'active',
  customDomain: null,
};

const TenantContext = createContext<TenantContextValue>({
  tenant: DEFAULT_TENANT,
  isMultiTenantResolved: false,
});

export const TenantProvider: React.FC<{
  tenant?: Partial<TenantSummary>;
  children: React.ReactNode;
}> = ({ tenant, children }) => {
  const value = useMemo<TenantContextValue>(
    () => ({
      tenant: {
        ...DEFAULT_TENANT,
        ...tenant,
      },
      isMultiTenantResolved: Boolean(tenant?.id && tenant?.slug),
    }),
    [tenant]
  );

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
};

export const useTenant = () => useContext(TenantContext);
