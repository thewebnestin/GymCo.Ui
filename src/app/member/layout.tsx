'use client';

import React from 'react';
import { RoleGuard } from '@/components/RoleGuard';

export default function MemberLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard allowedRoles={['Member']}>{children}</RoleGuard>;
}
