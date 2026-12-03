'use client';
import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Card, Collapse, Empty, Flex, Tag, Typography } from 'antd';
import {
  BankOutlined,
  BookOutlined,
  DownOutlined,
  FileTextOutlined,
  HomeOutlined,
  MedicineBoxOutlined,
  ToolOutlined,
  UpOutlined,
} from '@ant-design/icons';

import { useGetAllCategory } from '@/app/(auth)/(management)/managementCategory/useCategory';
import { useGetAlltype } from '@/app/(auth)/(management)/managementType/useGetType';

// Definición de tipos
interface Category {
  id: string;
  name: string;
}

// Mapa de iconos por categoría (puedes personalizarlo)
const categoryIcons: Record<string, ReactNode> = {
  'Educación': <BookOutlined />,
  'Laboral': <ToolOutlined />,
  'Bancario': <BankOutlined />,
  'Salud': <MedicineBoxOutlined />,
  'Vivienda': <HomeOutlined />,
  'Documentación': <FileTextOutlined />,
  // Agrega más según tus categorías
};

const getAllRequirements = (requirements: unknown): string[] => {
  if (!requirements) return [];

  const allRequirements: string[] = [];

  if (Array.isArray(requirements)) {
    return requirements;
  }

  if (typeof requirements === 'object') {
    Object.entries(requirements as Record<string, unknown>).forEach(([key, value]) => {
      // 1. Manejo exclusivo de la lista de documentos
      if (key === 'documents' && Array.isArray(value)) {
        allRequirements.push(...value);
        return; // Salta a la siguiente iteración
      }

      // 2. Controlar valores vacíos, nulos o "No aplica" (0, false, null)
      if (value === null || value === undefined || value === false || value === 0) {
        return;
      }

      // Diccionario para traducir las llaves técnicas a nombres limpios en español
      const labelMap: Record<string, string> = {
        promedio: 'Promedio mínimo',
        UC: 'Unidades de Crédito Aprobadas (UA)',
        cohorte: 'Filtro de cohorte',
        liso: 'Condición de alumno',
        materia: 'Requiere materia',
      };

      const label = labelMap[key] || key;

      // 3. Evaluar los tipos de datos primitivos (string, number, boolean)
      if (typeof value === 'string' || typeof value === 'number') {
        allRequirements.push(`${label}: ${value}`);
      } else if (typeof value === 'boolean') {
        // Si cohorte o materia son true, mostramos un mensaje amigable
        if (value === true) {
          allRequirements.push(`${label}: Sí`);
        }
      } else if (Array.isArray(value)) {
        // Por si tienes algún otro array que no sea documentos
        value.forEach((item) => {
          if (item) allRequirements.push(`${label}: ${item}`);
        });
      } else if (typeof value === 'object') {
        // Por si hay objetos anidados complejos
        const nested = getAllRequirements(value);
        nested.forEach((item) => {
          allRequirements.push(`${label}: ${item}`);
        });
      }
    });
  }

  return allRequirements;
};

export const CardRequest = () => {
  const router = useRouter();
  const { categories } = useGetAllCategory();
  const { types } = useGetAlltype();
  const activeCategories = categories?.filter(
    (category) => category.status === 'active'
  ) ?? [];

  const activeTypes = types?.filter(
    (type) => type.status === 'active'
  ) ?? [];

  // Si no hay categorías, muestra un mensaje
  if (!activeCategories || activeCategories.length === 0) {
    return (
      <Flex justify="center" style={{ width: '100%', padding: 24 }}>
        <Alert type="error" showIcon title="No hay categorías disponibles" />
      </Flex>
    );
  }

  const items = activeCategories.map((category: Category) => {
    // Filtramos los trámites para esta categoría una sola vez
    const categoryTypes = activeTypes.filter((t) => t.category_id === category.id);

    return {
      key: category.id,
      label: (
        <Flex align="center" gap={16}>
          <span style={{ color: '#32539A', display: 'inline-flex', fontSize: 20 }}>
            {categoryIcons[category.name] || <FileTextOutlined />}
          </span>
          <div>
            <Typography.Title level={5} style={{ margin: 0, fontWeight: 'bold' }}>
              {category.name}
            </Typography.Title>
            <Typography.Text type="secondary">
              {categoryTypes.length > 0
                ? `Trámites disponibles: ${categoryTypes.length}`
                : 'Sin trámites disponibles'}
            </Typography.Text>
          </div>
        </Flex>
      ),
      children: (
        <div style={{ padding: 8 }}>
          {categoryTypes.length > 0 ? (
            <Flex vertical gap={16}>
              {categoryTypes.map((type) => (
                <Card
                  key={type.id}
                  size="small"
                  hoverable
                  styles={{ body: { padding: 16 } }}
                >
                  <Flex justify="space-between" align="flex-start" gap={16} wrap>
                    <div>
                      <Typography.Title level={5} style={{ margin: 0, fontWeight: 'bold' }}>
                        {type.name}
                      </Typography.Title>
                      <Typography.Text type="secondary">
                        Trámite de {category.name}
                      </Typography.Text>
                    </div>
                    <Button
                      type="primary"
                      size="small"
                      onClick={() => router.push(`/request/formRequest?id=${type.id}`)}
                    >
                      Solicitar
                    </Button>
                  </Flex>

                  <Flex gap={8} wrap style={{ marginTop: 8 }}>
                    {type.requirements && getAllRequirements(type.requirements).map((requeriment, index) => (
                      <Tag key={index}>
                        📄 {requeriment}
                      </Tag>
                    ))}
                  </Flex>
                </Card>
              ))}
            </Flex>
          ) : (
            <Flex justify="center" style={{ padding: '32px 0' }}>
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No hay trámites disponibles en esta categoría actualmente."
              />
            </Flex>
          )}
        </div>
      ),
    };
  });

  return (
    <Collapse
      accordion
      items={items}
      expandIcon={({ isActive }) => (isActive ? <UpOutlined /> : <DownOutlined />)}
      style={{ width: '100%', background: '#FFFFFF' }}
    />
  );
};
