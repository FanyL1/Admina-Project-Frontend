'use client';

import type { ReactNode } from 'react';
import { ConfigProvider } from 'antd';
import type { ThemeConfig } from 'antd';
import esES from 'antd/locale/es_ES';

const antdTheme: ThemeConfig = {
  token: {
    colorPrimary: '#32539A',
    colorInfo: '#32539A',
    colorSuccess: '#4caf50',
    colorError: '#f44336',
    colorWarning: '#ff9800',
    colorText: '#0c1527',
    colorBgBase: '#FFFFFF',
    borderRadius: 8,
    fontFamily: 'Arial, Helvetica, sans-serif',
    fontSize: 14,
  },
  components: {
    Card: {
      borderRadiusLG: 16,
    },
    Table: {
      headerBg: '#32539A',
      headerColor: '#FFFFFF',
      headerSortActiveBg: '#253E74',
      headerSortHoverBg: '#253E74',
    },
  },
};

export default function AntdProvider({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider locale={esES} theme={antdTheme}>
      {children}
    </ConfigProvider>
  );
}
