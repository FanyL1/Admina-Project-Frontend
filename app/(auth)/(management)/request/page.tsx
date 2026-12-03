'use client';
import { Flex, Typography } from 'antd';
import { CardRequest } from '@/components/UX/Card/cardRequest';
import AppToaster from '@/components/UX/Toaster/AppToaster';

export default function TramitesPage() {
  return (
    <Flex
      vertical
      gap={16}
      style={{ padding: 'clamp(16px, 4vw, 32px)' }}
    >
      <AppToaster />

      <div>
        <Typography.Title level={2} style={{ margin: 0, fontWeight: 'bold' }}>
          Solicitudes Disponibles
        </Typography.Title>
        <Typography.Text type="secondary">
          Selecciona una categoría y solicita el trámite que necesitas
        </Typography.Text>
      </div>

      <CardRequest />
    </Flex>
  );
}
