'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Divider, Empty, Flex, Spin, Tag, Typography } from 'antd';
import { EyeOutlined } from '@ant-design/icons';

import { useGetAllRequest } from '@/app/(auth)/(management)/request/useRequest';
import { statusColor } from '@/app/theme';
import { useGetAllUsers } from '@/app/(auth)/(management)/managementUser/usePage';

interface RecentActivityProps {
  title: string;
}

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleString('es-VE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : 'Fecha no disponible';

export const RecentActivity = ({ title }: RecentActivityProps) => {
  const router = useRouter();
  const { requestUser, loading } = useGetAllRequest();
  const recentRequests = React.useMemo(
    () => (requestUser ? requestUser.slice(0, 3) : []),
    [requestUser],
  );
  const { users } = useGetAllUsers();

  const requestRevisor = React.useMemo(() => {
    return recentRequests.map((request) => {
      const revisor = users.find((u) => u.id === request.revisor_id);

      return {
        ...request,
        assignedUser: revisor
          ? `${revisor.name} ${revisor.lastname}`
          : 'No asignado',
      };
    });
  }, [recentRequests, users]);

  return (
    <Card size="small" style={{ width: '100%', marginBottom: 16 }}>
      <Typography.Title level={5} style={{ marginTop: 0, marginBottom: 8, fontWeight: 600 }}>
        {title}
      </Typography.Title>
      <Divider style={{ margin: '8px 0 16px' }} />

      {loading ? (
        <Flex justify="center" align="center" style={{ padding: '24px 0' }}>
          <Spin size="small" />
        </Flex>
      ) : requestRevisor.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No hay actividad reciente"
        />
      ) : (
        <Flex vertical>
          {requestRevisor.map((activity, index) => (
            <div key={activity.id}>
              {index > 0 && <Divider style={{ margin: '8px 0' }} />}
              <Flex justify="space-between" align="flex-start" gap={12} wrap>
                <Flex vertical gap={6} style={{ minWidth: 180, flex: 1 }}>
                  <Typography.Text strong>
                    {activity.type_procedure?.name || 'Solicitud de Trámite'}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    Revisor asignado: {activity.assignedUser}
                  </Typography.Text>
                  <Tag
                    color={statusColor(activity.status)}
                    style={{ color: '#fff', marginInlineEnd: 0, alignSelf: 'flex-start' }}
                  >
                    {activity.status}
                  </Tag>
                </Flex>

                <Flex vertical gap={4} align="flex-end" style={{ minWidth: 150 }}>
                  <Typography.Text type="secondary" style={{ fontSize: 12, textAlign: 'right' }}>
                    {formatDate(activity.updated_at)}
                  </Typography.Text>
                  <Button
                    size="small"
                    type="link"
                    icon={<EyeOutlined />}
                    onClick={() => router.push(`/request/detail?id=${activity.id}`)}
                  >
                    Ver
                  </Button>
                </Flex>
              </Flex>
            </div>
          ))}
        </Flex>
      )}
    </Card>
  );
};
