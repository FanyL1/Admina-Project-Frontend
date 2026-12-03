'use client';
import { Flex } from 'antd';
import { RecentActivity } from '@/components/UX/Dashboard/RecentActivity';

export default function StudentDashboard() {
  return (
    <Flex vertical style={{ width: '100%' }}>
      <RecentActivity title="Solicitudes Recientes" />
    </Flex>
  );
}
