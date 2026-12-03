'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Card, Empty, Flex, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import { EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { useLogin } from '@/app/login/useLogin';
import { StudentRequestData } from '@/app/type';
import { getRequestsByUser } from '@/app/services/requestService';
import { statusColor } from '@/app/theme';

const formatDate = (value: string) => new Date(value).toLocaleString('es-VE', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

export default function MyRequestPage() {
  const router = useRouter();
  const { sessionUser } = useLogin();
  const [requests, setRequests] = React.useState<StudentRequestData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const loadRequests = async () => {
      if (!sessionUser?.id) return;
      try {
        setLoading(true);
        const data = await getRequestsByUser(sessionUser.id);
        setRequests(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudieron cargar las solicitudes');
      } finally {
        setLoading(false);
      }
    };

    void Promise.resolve().then(loadRequests);
  }, [sessionUser?.id]);

  const columns: TableColumnsType<StudentRequestData> = [
    {
      title: 'Tramite',
      dataIndex: 'type_id',
      key: 'type_id',
      render: (_, request) => request.type_procedure?.name || request.type_id,
    },
    {
      title: 'Carrera',
      dataIndex: 'carrera_id',
      key: 'carrera_id',
      render: (_, request) => request.carrera?.name || request.carrera_id,
    },
    {
      title: 'Fecha',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (value: string) => formatDate(value),
    },
    {
      title: 'Estado',
      dataIndex: 'status',
      key: 'status',
      render: (status: StudentRequestData['status']) => (
        <Tag color={statusColor(status)} style={{ color: '#fff', marginInlineEnd: 0 }}>
          {status}
        </Tag>
      ),
    },
    {
      title: 'Acciones',
      key: 'actions',
      align: 'center',
      render: (_, request) => (
        <Button
          type="link"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => router.push(`/request/detail?id=${request.id}`)}
        >
          Ver
        </Button>
      ),
    },
  ];

  return (
    <Flex
      vertical
      style={{
        minHeight: '100vh',
        background: '#FFFFFF',
        padding: 'clamp(16px, 4vw, 32px)',
      }}
    >
      <Flex vertical gap={24} style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}>
        <Flex justify="space-between" align="flex-start" gap={16} wrap>
          <div>
            <Typography.Title level={2} style={{ margin: 0, fontWeight: 800 }}>
              Mis solicitudes
            </Typography.Title>
            <Typography.Text type="secondary">
              Consulta el estado de los tramites enviados.
            </Typography.Text>
          </div>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/request')}>
            Nueva solicitud
          </Button>
        </Flex>

        {error && <Alert type="error" showIcon title={error} />}

        <Card styles={{ body: { padding: 0 } }}>
          <Table<StudentRequestData>
            rowKey="id"
            columns={columns}
            dataSource={requests}
            loading={loading}
            pagination={false}
            scroll={{ x: 760 }}
            locale={{ emptyText: <Empty description="No has enviado solicitudes." /> }}
          />
        </Card>
      </Flex>
    </Flex>
  );
}
