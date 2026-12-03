'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert, Button, Card, Col, Divider, Flex, Input, Row, Select, Spin, Tag, Typography } from 'antd';
import { ArrowLeftOutlined, DownloadOutlined, FileTextOutlined, SaveOutlined } from '@ant-design/icons';
import toast from 'react-hot-toast';
import { PDFDownloadLink } from '@react-pdf/renderer';

import { useLogin } from '@/app/login/useLogin';
import { RequestDocumentData, RequestStatus, StudentRequestData } from '@/app/type';
import { getRequestById, getRequestDocuments, requestStatusOptions, updateRequestReview,} from '@/app/services/requestService';
import AppToaster from '@/components/UX/Toaster/AppToaster';
import { DownloadRequest } from '@/components/UX/Buttons/download';
import { useGetAllUsers } from '../../managementUser/usePage';
import { statusColor } from '@/app/theme';

const formatDate = (value?: string) => value
  ? new Date(value).toLocaleString('es-VE', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  : 'No disponible';

function RequestDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') ?? '';
  const router = useRouter();
  const { sessionUser } = useLogin();
  const revisorId = sessionUser?.id;
  const [request, setRequest] = React.useState<StudentRequestData | null>(null);
  const [documents, setDocuments] = React.useState<RequestDocumentData[]>([]);
  const [status, setStatus] = React.useState<RequestStatus>('Enviado');
  const {users} = useGetAllUsers();
  const [observation, setObservation] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const canReview = sessionUser?.role?.name === 'Administrativo' || sessionUser?.role?.name === 'Superusuario';

    const searchRevisor = users.filter(
      (u) => u.id === request?.revisor_id
    )??[];

    const nameRevisor = searchRevisor && searchRevisor.length > 0
  ? `${searchRevisor[0].name} ${searchRevisor[0].lastname}`
  : 'No asignado';
  
  React.useEffect(() => {
    const loadRequest = async () => {
      if (!id) {
        setError('No se indico la solicitud');
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await getRequestById(id);
        if (!data) throw new Error('Solicitud no encontrada');
        setRequest(data);
        setStatus(data.status);
        setObservation(data.observation || '');
        setDocuments(await getRequestDocuments(id));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo cargar la solicitud');
      } finally {
        setLoading(false);
      }
    };

    void Promise.resolve().then(loadRequest);
  }, [id]);

  const handleSave = async () => {
    if (!request) return;
    const previousObservation = (request.observation || '').trim();
    const nextObservation = observation.trim();

    if (status === 'Observado' && nextObservation.length < 5) {
      toast.error('La observacion debe tener al menos 5 caracteres');
      return;
    }

    if ((status === 'Aprobado' || status === 'Rechazado') && nextObservation === previousObservation) {
      toast.error('Añadir observacion');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateRequestReview(request.id, revisorId, {
        status,
        observation: nextObservation || null,
      });
      if (updated) setRequest({ ...request, ...updated });
      toast.success('Solicitud actualizada');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la solicitud');
    } finally {
      setSaving(false);
    }
  };

  const isExternal = Boolean(request?.createByname && request.createByname !== 'No Aplica');
  
  if (loading) {
    return (
      <Flex justify="center" align="center" gap={12} style={{ padding: 24 }}>
        <Spin />
        <Typography.Text>Cargando detalles de la solicitud...</Typography.Text>
      </Flex>
    );
  }

    if (error || !request) {
      return (
        <Flex style={{ padding: 16 }}>
          <Alert
            type="error"
            showIcon
            title={error || 'No se pudo encontrar la información de esta solicitud.'}
          />
        </Flex>
      );
    }

  return (
    <Flex
      vertical
      style={{
        minHeight: '100vh',
        background: '#FFFFFF',
        padding: 'clamp(16px, 4vw, 32px)',
      }}
    >
      <AppToaster />
      <div style={{ width: '100%', maxWidth: 1200, margin: '0 auto' }}>
        <Flex vertical gap={24}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => router.back()}
            style={{ alignSelf: 'flex-start' }}
          >
            Volver
          </Button>

          {!loading && request && (
            <>
              <Card>
                <Flex vertical gap={16}>
                  <Flex justify="space-between" align="flex-start" gap={16} wrap>
                    <div>
                      <Typography.Title level={3} style={{ margin: 0, fontWeight: 800 }}>
                        {request.type_procedure?.name || 'Solicitud'}
                      </Typography.Title>
                      <Typography.Text type="secondary">
                        Creada el {formatDate(request.created_at)}
                      </Typography.Text>
                      <div>
                        <Typography.Text>
                          N. Soliditud: <Typography.Text strong copyable={{ text: request.id }}>{request.id}</Typography.Text>
                        </Typography.Text>
                      </div>
                      <div>
                        <Typography.Text>
                          Revisor Asignado: <Typography.Text strong>{nameRevisor}</Typography.Text>
                        </Typography.Text>
                      </div>
                    </div>
                    <Flex align="center" gap={12} wrap>
                      <Tag color={statusColor(request.status)} style={{ color: '#fff', marginInlineEnd: 0, padding: '4px 10px' }}>
                        {request.status}
                      </Tag>
                      <PDFDownloadLink
                        document={<DownloadRequest data={request} nameRevisor={nameRevisor} />}
                        fileName={`Solicitud_${request.id}.pdf`}
                        style={{ textDecoration: 'none' }}
                      >
                        <Button icon={<DownloadOutlined />}>Descargar Solicitud</Button>
                      </PDFDownloadLink>
                    </Flex>
                  </Flex>

                  <Divider style={{ margin: 0 }} />

                  <Row gutter={[16, 16]}>
                    <Col xs={24} md={8}>
                      <Typography.Text type="secondary">Solicitante</Typography.Text>
                      {isExternal ? (
                        <div>
                          <Typography.Text strong style={{ display: 'block' }}>
                            {request.createByname}
                          </Typography.Text>
                          <Typography.Text style={{ display: 'block' }}>
                            Cedula: {request.createByDNI || 'No disponible'}
                          </Typography.Text>
                          <Typography.Text type="secondary">
                            Usuario de la cuenta: {request.user?.name} {request.user?.lastname}
                          </Typography.Text>
                        </div>
                      ) : (
                        <div>
                          <Typography.Text strong style={{ display: 'block' }}>
                            {request.user?.name} {request.user?.lastname}
                          </Typography.Text>
                          <Typography.Text>
                            Cedula: {request.user?.dni || 'No disponible'}
                          </Typography.Text>
                        </div>
                      )}
                    </Col>
                    <Col xs={24} md={8}>
                      <Typography.Text type="secondary">Carrera</Typography.Text>
                      <Typography.Text strong style={{ display: 'block' }}>
                        {request.carrera?.name || request.carrera_id}
                      </Typography.Text>
                    </Col>
                    <Col xs={24} md={8}>
                      <Typography.Text type="secondary">Ultima actualizacion</Typography.Text>
                      <Typography.Text strong style={{ display: 'block' }}>
                        {formatDate(request.updated_at)}
                      </Typography.Text>
                    </Col>
                  </Row>
                  
                  {request.additionalData !== null && (<div>
                    <Divider style={{ margin: '16px 0' }} />
                    <Row gutter={[24, 16]}>
                      <Col xs={24} md={12}>
                        {request.additionalData?.cohorte && request.additionalData?.cohorte !== null &&
                          <div>
                            <Typography.Text>
                              Cohorte: <Typography.Text strong>{request.additionalData?.cohorte} </Typography.Text>
                            </Typography.Text>
                          </div>
                        }
                        {request.additionalData?.conditionLiso && request.additionalData?.conditionLiso !== null &&
                          <div>
                            <Typography.Text>
                              Rendimiento: <Typography.Text strong>{request.additionalData?.conditionLiso == true ? 'Semestre anterior invicto (Liso)' : 'Posee materias reprobadas'}</Typography.Text>
                            </Typography.Text>
                          </div>
                        }
                        
                        {request.additionalData?.promedio && request.additionalData?.promedio !== 0 &&
                          <div>
                            <Typography.Text>
                              Promedio:  <Typography.Text strong>{request.additionalData?.promedio}</Typography.Text>
                            </Typography.Text>
                          </div>
                        }
                        
                      </Col>
                      <Col xs={24} md={12}>
                        {request.additionalData?.UC && request.additionalData?.UC > 0 &&
                          <div>
                            <Typography.Text>
                              Unidades de Credito Aprobadas (UA): <Typography.Text strong>{request.additionalData?.UC}</Typography.Text>
                            </Typography.Text>
                          </div>
                        }
                        {request.additionalData?.materia && request.additionalData?.materia !== '' &&
                          <div>
                            <Typography.Text>
                              Materia:  <Typography.Text strong>{request.additionalData?.materia}</Typography.Text>
                            </Typography.Text>
                          </div>
                        }
                      </Col>
                    </Row>

                    {request.additionalData?.academicValidation && (
                      <div style={{ marginTop: 16 }}>
                        <Divider style={{ margin: '16px 0' }} />
                        <Typography.Text strong style={{ display: 'block', marginTop: 8 }}>
                          Validación académica: {request.additionalData.academicValidation.isEligible ? 'elegible' : 'no elegible'}
                        </Typography.Text>
                        <Flex vertical gap={4} style={{ marginTop: 8 }}>
                          {request.additionalData.academicValidation.checkedRules.map((rule) => (
                            <div key={rule.ruleId}>
                              <Tag color={rule.passed ? 'success' : 'error'} style={{ marginRight: 8 }}>
                                {`${rule.ruleId} · ${rule.passed ? 'cumple' : 'falla'}`}
                              </Tag>
                              <Typography.Text type="secondary">
                                {rule.detail}
                              </Typography.Text>
                            </div>
                          ))}
                        </Flex>
                        {request.additionalData.academicValidation.reasons.length > 0 && (
                          <Alert
                            type="error"
                            showIcon
                            style={{ marginTop: 8 }}
                            title="Motivos"
                            description={(
                              <Flex vertical>
                                {request.additionalData.academicValidation.reasons.map((reason) => (
                                  <Typography.Text key={reason}>{reason}</Typography.Text>
                                ))}
                              </Flex>
                            )}
                          />
                        )}
                      </div>
                    )}
                  </div>)}

                </Flex>
              </Card>

              <Row gutter={[24, 24]}>
                <Col xs={24} md={14}>
                  <Card style={{ height: '100%' }}>
                    <Flex vertical gap={16}>
                      <Typography.Title level={5} style={{ margin: 0, fontWeight: 800 }}>
                        Requisitos y documentos
                      </Typography.Title>
                      {documents.length === 0 ? (
                        <Typography.Text type="secondary">
                          No hay documentos cargados para esta solicitud.
                        </Typography.Text>
                      ) : documents.map((document) => (
                        <Card key={document.id} size="small">
                          <Flex justify="space-between" align="center" gap={16} wrap>
                            <Flex align="center" gap={8}>
                              <FileTextOutlined style={{ color: '#32539A', fontSize: 20 }} />
                              <div>
                                <Typography.Text strong style={{ display: 'block' }}>
                                  {document.name_requeriments}
                                </Typography.Text>
                                <Typography.Text type="secondary">
                                  {document.name_file || 'Documento PDF'}
                                </Typography.Text>
                              </div>
                            </Flex>
                            {document.router_file && (
                              <Typography.Link
                                href={`${process.env.NEXT_PUBLIC_API_URL}${document.router_file}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Ver documento
                              </Typography.Link>
                            )}
                          </Flex>
                        </Card>
                      ))}
                    </Flex>
                  </Card>
                </Col>

                <Col xs={24} md={10}>
                  {canReview ? (<Card style={{ width: '100%' }}>
                    <Flex vertical gap={16}>
                      <Typography.Title level={5} style={{ margin: 0, fontWeight: 800 }}>
                        Control de estado
                      </Typography.Title>
                      <Flex vertical gap={8}>
                        <Typography.Text strong>Estado</Typography.Text>
                        <Select
                          value={status}
                          onChange={(value) => setStatus(value as RequestStatus)}
                          options={requestStatusOptions.map((option) => ({
                            value: option,
                            label: option,
                          }))}
                          style={{ width: '100%' }}
                        />
                      </Flex>
                      <Flex vertical gap={8}>
                        <Typography.Text strong>Observacion</Typography.Text>
                        <Input.TextArea
                          rows={5}
                          value={observation}
                          onChange={(event) => setObservation(event.target.value)}
                          placeholder="Escribe una observacion"
                        />
                        <Typography.Text type="secondary">
                          {status === 'Observado' ? 'Minimo 5 caracteres' : 'Añadir observacion para poder cambiar el estado'}
                        </Typography.Text>
                      </Flex>
                      {canReview ? (
                        <Button type="primary" icon={<SaveOutlined />} onClick={handleSave} disabled={saving}>
                          {saving ? 'Guardando...' : 'Guardar'}
                        </Button>
                      ) : (
                        <Alert type="info" showIcon title="Solo administradores y superusuarios pueden cambiar el estado." />
                      )}
                    </Flex>
                  </Card>):(
                  <Card>
                    <Typography.Title level={5} style={{ margin: 0, fontWeight: 800 }}>
                      Observaciones
                    </Typography.Title>
                    {request.observation == 'Sin observaciones' && (
                      <Alert type="info" showIcon title={request.observation} style={{ marginTop: 16 }} />
                    )}
                    {request.observation !== 'Sin observaciones' && (
                      <Typography.Text style={{ display: 'block', marginTop: 16 }}>
                        {request.observation}
                      </Typography.Text>
                    )}
                    
                  </Card>
                )}
                </Col>
              </Row>
            </>
          )}
        </Flex>
      </div>
    </Flex>
  );
}

export default function RequestDetailPage() {
  return (
    <React.Suspense
      fallback={
        <Flex justify="center" align="center" gap={12} style={{ padding: 24 }}>
          <Spin />
          <Typography.Text>Cargando detalles de la solicitud...</Typography.Text>
        </Flex>
      }
    >
      <RequestDetailContent />
    </React.Suspense>
  );
}
