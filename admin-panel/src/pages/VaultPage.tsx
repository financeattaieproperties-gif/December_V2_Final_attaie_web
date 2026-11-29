import React, { useSyncExternalStore } from 'react';
import { DigitalVault } from '../../../shared/DigitalVault';
import { adminVaultHeaders, adminVaultTransport, getAdminVaultSessionGeneration, getApiBase, subscribeAdminVaultSession } from '../api';
import { useAuth } from '../context/AuthContext';

export default function VaultPage() {
  const { firebaseUser } = useAuth();
  const generation = useSyncExternalStore(subscribeAdminVaultSession, getAdminVaultSessionGeneration);
  return (
    <div className="admin-vault" style={{ maxWidth: '1400px', marginInline: 'auto' }}>
      <DigitalVault
        apiBaseUrl={getApiBase()}
        sessionKey={`${generation}:${firebaseUser?.uid ?? ''}`}
        requestHeaders={adminVaultHeaders}
        transport={adminVaultTransport}
      />
    </div>
  );
}
