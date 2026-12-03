'use client';

import * as React from 'react';
import {
  Alert,
  Button,
  Card,
  Divider,
  Flex,
  Select,
  Space,
  Tag,
  Typography,
  Upload,
} from 'antd';
import { DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import toast from 'react-hot-toast';

import {
  availableCourses,
  currentAcademicPeriod,
  evaluateEligibility,
  normalizeTreatment,
  parseStudyPlan,
  parseTranscript,
  previousRegularPeriod,
  passingGradeFor,
} from '@/app/lib/academicPdf';
import type {
  EligibilityResult,
  IdentityProfile,
  PensumParseResult,
  StudyPlanParseResult,
  TranscriptParseResult,
} from '@/app/lib/academicPdf';
import { readPdfText } from '@/app/lib/pdfText';

// Estructura compatible con el flujo de solicitudes existente.
export interface ExtractedStudentData {
  promedio?: number | null;
  uc?: number | null;
  cohorte?: string | null;
  isLiso?: boolean | null;
}

interface AcademicRequirements {
  promedio?: number | null;
  UC?: number | null;
  cohorte?: string | boolean | null;
  liso?: string | null;
  materia?: string | boolean | null;
  tratamiento?: string | string[] | null;
  [key: string]: unknown;
}

interface PromedioExtractorProps {
  /** Pensum institucional cargado desde el inicio del administrador. */
  initialPensum?: PensumParseResult | null;
  requirementsRules: AcademicRequirements;
  /** Texto de error de identidad que muestra el formulario (compatibilidad). */
  cedula: string;
  onDataExtraida: (data: ExtractedStudentData) => void;
  onDNIextraido: (dni: string) => void;
  profile?: IdentityProfile;
  onTranscriptParsed?: (transcript: TranscriptParseResult | null) => void;
  onPlanParsed?: (plan: StudyPlanParseResult | null) => void;
  /** Guarda el PDF ya parseado como documento de la solicitud. */
  onDocumentFile?: (name: string, file: File | null) => void;
  onEligibilityChange?: (result: EligibilityResult | null) => void;
  selectedSubjectCode?: string | null;
  onSubjectChange?: (code: string | null) => void;
  requestedTreatments?: string[];
  currentPeriod?: string;
  previousPeriod?: string;
  showStudyPlan?: boolean;
}

type DocumentKind = 'constancia' | 'plan';

export const PromedioExtractor = ({
  initialPensum,
  requirementsRules,
  cedula,
  onDataExtraida,
  onDNIextraido,
  profile,
  onTranscriptParsed,
  onPlanParsed,
  onDocumentFile,
  onEligibilityChange,
  selectedSubjectCode,
  onSubjectChange,
  requestedTreatments,
  currentPeriod,
  previousPeriod,
  showStudyPlan,
}: PromedioExtractorProps) => {
  const [loadingDoc, setLoadingDoc] = React.useState<DocumentKind | null>(null);
  const [errorExtractor, setErrorExtractor] = React.useState('');
  const [extractedData, setExtractedData] = React.useState<ExtractedStudentData | null>(null);
  const [transcript, setTranscript] = React.useState<TranscriptParseResult | null>(null);
  const [plan, setPlan] = React.useState<StudyPlanParseResult | null>(null);

  const activePensum = initialPensum;

  const { promedio: reqPromedio, UC: reqUC, cohorte: reqCohorte, liso: reqLiso } = requirementsRules;

  const treatments = React.useMemo(() => {
    const fromProp = (requestedTreatments ?? [])
      .map((value) => normalizeTreatment(value))
      .filter((value): value is string => Boolean(value));
    if (fromProp.length) return fromProp;

    const configured = requirementsRules.tratamiento;
    const values = Array.isArray(configured) ? configured : configured ? [configured] : [];
    return values
      .map((value) => normalizeTreatment(String(value)))
      .filter((value): value is string => Boolean(value));
  }, [requestedTreatments, requirementsRules.tratamiento]);

  const documentNames = Array.isArray(requirementsRules.documents)
    ? requirementsRules.documents.map(String)
    : [];
  const hasAcademicDocument = documentNames.some((name) =>
    /constancia|notas|pensum|plan de estudio/i.test(name),
  );

  const needsAcademicValidation = Boolean(
    (reqPromedio && reqPromedio > 0) ||
      reqUC ||
      reqCohorte ||
      (reqLiso && reqLiso !== 'No aplica') ||
      requirementsRules.materia ||
      treatments.length ||
      hasAcademicDocument ||
      showStudyPlan,
  );

  const planVisible = Boolean(
    showStudyPlan ??
      (requirementsRules.materia || treatments.length > 0 || documentNames.some((name) => /plan de estudio/i.test(name))),
  );

  const period = currentPeriod || currentAcademicPeriod();
  const previous = previousPeriod || previousRegularPeriod(period) || '';
  const catalog = React.useMemo(() => availableCourses(activePensum, transcript), [activePensum, transcript]);

  const eligibility = React.useMemo<EligibilityResult | null>(() => {
    if (!transcript) return null;

    return evaluateEligibility({
      transcript,
      pensum: activePensum,
      plan,
      profile: profile ?? {},
      requestedTreatments: treatments,
      selectedSubjects: selectedSubjectCode
        ? [{ code: selectedSubjectCode, credits: catalog.find((item) => item.code === selectedSubjectCode)?.credits }]
        : [],
      config: {
        minIA: Number(reqPromedio ?? 0) || 0,
        currentPeriod: period,
        previousPeriod: previous,
      },
    });
  }, [
    transcript,
    activePensum,
    plan,
    profile,
    treatments,
    selectedSubjectCode,
    catalog,
    reqPromedio,
    period,
    previous,
  ]);

  React.useEffect(() => {
    onEligibilityChange?.(eligibility);
  }, [eligibility, onEligibilityChange]);

  const handleFile = async (kind: DocumentKind, file: File | null | undefined) => {
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Por favor, selecciona un archivo PDF válido.');
      return;
    }

    setLoadingDoc(kind);
    setErrorExtractor('');
    try {
      const text = await readPdfText(file, { pageJoiner: '\n' });

      if (kind === 'plan') {
        const parsed = parseStudyPlan(text);
        setPlan(parsed);
        onPlanParsed?.(parsed);
        onDocumentFile?.('Plan de estudio', file);
        if (!parsed.courses.length) {
          setErrorExtractor('No se encontraron materias en el plan de estudio cargado.');
        }
        return;
      }

      const parsed = parseTranscript(text);
      setTranscript(parsed);
      onTranscriptParsed?.(parsed);
      onDocumentFile?.('Constancia de notas', file);
      onDNIextraido(parsed.idNumber ?? '');

      const approvedCredits = parsed.totals.uc ??
        parsed.records
          .filter((record) => !record.invalidGrade && record.grade >= passingGradeFor(parsed))
          .reduce((total, record) => total + record.credits, 0);
      const legacyData: ExtractedStudentData = {
        promedio: parsed.ia,
        uc: approvedCredits,
        cohorte: parsed.cohorte,
        isLiso: parsed.isLiso,
      };
      setExtractedData(legacyData);
      onDataExtraida(legacyData);

      if (reqPromedio && reqPromedio > 0 && parsed.ia === null) {
        setErrorExtractor('No se pudo leer el promedio general (I.A) en el documento.');
      }
    } catch (err) {
      console.error('Error al procesar el PDF académico:', err);
      toast.error('Error al procesar el archivo PDF.');
    } finally {
      setLoadingDoc(null);
    }
  };

  if (!needsAcademicValidation) return null;

  const uploadButton = (kind: DocumentKind, label: string) => (
    <Upload
      accept="application/pdf"
      showUploadList={false}
      disabled={loadingDoc !== null}
      beforeUpload={(file) => {
        void handleFile(kind, file);
        return false;
      }}
    >
      <Button
        size="small"
        icon={<UploadOutlined />}
        loading={loadingDoc === kind}
        disabled={loadingDoc !== null}
      >
        {loadingDoc === kind ? 'Analizando...' : label}
      </Button>
    </Upload>
  );

  return (
    <Card size="small" style={{ width: '100%' }}>
      <Flex vertical gap={16}>
        <Flex justify="space-between" align="center" gap={12} wrap>
          <Typography.Text strong>Validación académica de documentos</Typography.Text>
          <Space size={8} wrap>
            {uploadButton('constancia', transcript ? 'Constancia cargada' : 'Cargar constancia')}
            {planVisible && uploadButton('plan', plan ? 'Plan cargado' : 'Cargar plan de estudio')}
            {planVisible && (
              <Button
                size="small"
                icon={<DownloadOutlined />}
                href="/plantillas/plan-de-estudio.docx"
                download="plan-de-estudio.docx"
              >
                Plantilla Word
              </Button>
            )}
          </Space>
        </Flex>

        {cedula && <Alert type="error" showIcon title={cedula} />}
        {errorExtractor && <Alert type="warning" showIcon title={errorExtractor} />}

        {extractedData && (
          <Flex wrap gap={8}>
            {extractedData.promedio !== undefined && (
              <Tag
                color={
                  extractedData.promedio !== null && reqPromedio && extractedData.promedio >= reqPromedio
                    ? 'success'
                    : undefined
                }
              >
                {`I.A.: ${extractedData.promedio ?? 'N/D'}`}
              </Tag>
            )}
            {extractedData.uc !== undefined && (
              <Tag>{`U.C. aprobadas: ${extractedData.uc ?? 'N/D'}`}</Tag>
            )}
            {extractedData.cohorte !== undefined && (
              <Tag>{`Cohorte: ${extractedData.cohorte ?? 'N/D'}`}</Tag>
            )}
            {extractedData.isLiso !== undefined && (
              <Tag color={extractedData.isLiso ? 'success' : 'warning'}>
                {extractedData.isLiso
                  ? 'Último período regular aprobado'
                  : 'Notas raspadas en el último período regular'}
              </Tag>
            )}
            {transcript && (
              <Tag>{`Escala ${transcript.scale.min}-${transcript.scale.max} · aprobatoria ${transcript.scale.passing}`}</Tag>
            )}
          </Flex>
        )}

        {requirementsRules.materia && (
          <Flex vertical gap={6}>
            <Typography.Text strong>Materia a inscribir</Typography.Text>
            <Select
              value={selectedSubjectCode ?? ''}
              onChange={(value) => onSubjectChange?.(value || null)}
              disabled={!activePensum}
              style={{ width: '100%' }}
              options={[
                { value: '', label: 'Selecciona una materia' },
                ...catalog.map((course) => ({
                  value: course.code,
                  label: `${course.code} — ${course.name} (${course.credits} U.C.)`,
                })),
              ]}
            />
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {!activePensum
                ? 'El pensum institucional lo carga el administrador desde el inicio.'
                : `${catalog.length} materia(s) disponibles. Las ya aprobadas se ocultan.`}
            </Typography.Text>
          </Flex>
        )}

        {eligibility && (
          <>
            <Divider style={{ margin: 0 }} />
            <Flex vertical gap={8}>
              <Typography.Text strong>
                Resultado: {eligibility.isEligible ? 'elegible' : 'no elegible'}
              </Typography.Text>
              <Flex vertical gap={6}>
                {eligibility.checkedRules.filter((rule) => !rule.skipped).map((rule) => (
                  <Flex key={rule.ruleId} align="center" gap={8} wrap>
                    <Tag
                      color={rule.passed ? 'success' : 'error'}
                      style={{ marginInlineEnd: 0 }}
                    >
                      {`${rule.ruleId} · ${rule.passed ? 'cumple' : 'falla'}`}
                    </Tag>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {rule.detail}
                    </Typography.Text>
                  </Flex>
                ))}
              </Flex>
            </Flex>

            {!eligibility.isEligible && (
              <Alert
                type="error"
                showIcon
                title={(
                  <Flex vertical>
                    {eligibility.reasons.map((reason) => (
                      <Typography.Text key={reason}>{reason}</Typography.Text>
                    ))}
                  </Flex>
                )}
              />
            )}
            {eligibility.warnings.length > 0 && (
              <Alert
                type="warning"
                showIcon
                title={(
                  <Flex vertical>
                    {eligibility.warnings.map((warning) => (
                      <Typography.Text key={warning}>{warning}</Typography.Text>
                    ))}
                  </Flex>
                )}
              />
            )}
          </>
        )}
      </Flex>
    </Card>
  );
};
