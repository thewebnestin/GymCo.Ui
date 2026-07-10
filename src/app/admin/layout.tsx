'use client';

import React from 'react';
import { RoleGuard } from '@/components/RoleGuard';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard allowedRoles={['TenantAdmin', 'Trainer']}>{children}</RoleGuard>;
}
